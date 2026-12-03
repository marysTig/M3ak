import jsQR from "jsqr";

export interface CameraQrController {
  stop: () => void;
  pause: () => void;
  resume: () => void;
}

/**
 * Démarre le flux caméra natif (compatible iPhone / iOS Safari, Android et Desktop)
 * et décode les QR codes via BarcodeDetector (si supporté) ou jsQR.
 */
export async function startCameraQrScanner(options: {
  videoEl: HTMLVideoElement;
  onDecode: (text: string) => void;
  onError: (err: unknown) => void;
  onReady?: () => void;
}): Promise<CameraQrController> {
  const { videoEl, onDecode, onError, onReady } = options;

  let stopped = false;
  let paused = false;
  let stream: MediaStream | null = null;
  let intervalId: ReturnType<typeof setInterval> | null = null;
  let scanningFrame = false;

  const stop = () => {
    stopped = true;
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      stream = null;
    }
    try {
      videoEl.srcObject = null;
    } catch {}
  };

  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Accès caméra non supporté sur ce navigateur (HTTPS requis).");
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
    } catch (primaryErr: any) {
      const msg = String(primaryErr?.name || primaryErr?.message || "");
      if (msg.includes("NotAllowed") || msg.includes("Permission")) {
        throw primaryErr;
      }
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    }

    if (stopped) {
      stream.getTracks().forEach((t) => t.stop());
      return { stop, pause: () => {}, resume: () => {} };
    }

    // Attributs indispensables sur iPhone / iOS Safari pour lecture inline sans plein écran
    videoEl.setAttribute("playsinline", "true");
    videoEl.setAttribute("webkit-playsinline", "true");
    videoEl.playsInline = true;
    videoEl.muted = true;
    videoEl.autoplay = true;
    videoEl.srcObject = stream;

    await videoEl.play();

    if (stopped) {
      stop();
      return { stop, pause: () => {}, resume: () => {} };
    }

    onReady?.();

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    let barcodeDetector: any = null;
    if (typeof window !== "undefined" && "BarcodeDetector" in window) {
      try {
        const BD = (window as any).BarcodeDetector;
        barcodeDetector = new BD({ formats: ["qr_code"] });
      } catch {
        barcodeDetector = null;
      }
    }

    intervalId = setInterval(async () => {
      if (stopped || paused || scanningFrame || !ctx) return;
      if (videoEl.readyState < 2 || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) return;

      scanningFrame = true;
      try {
        const vw = videoEl.videoWidth;
        const vh = videoEl.videoHeight;
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(vw, vh));
        const cw = Math.max(1, Math.round(vw * scale));
        const ch = Math.max(1, Math.round(vh * scale));

        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }

        ctx.drawImage(videoEl, 0, 0, cw, ch);

        if (barcodeDetector) {
          try {
            const barcodes = await barcodeDetector.detect(canvas);
            if (!stopped && !paused && barcodes && barcodes.length > 0 && barcodes[0]?.rawValue) {
              onDecode(String(barcodes[0].rawValue));
              return;
            }
          } catch {
            // Fallback silencieux vers jsQR si BarcodeDetector échoue sur cet appareil
            barcodeDetector = null;
          }
        }

        const imageData = ctx.getImageData(0, 0, cw, ch);
        const code = jsQR(imageData.data, cw, ch, {
          inversionAttempts: "attemptBoth",
        });

        if (!stopped && !paused && code?.data) {
          onDecode(code.data);
        }
      } finally {
        scanningFrame = false;
      }
    }, 90);

    return {
      stop,
      pause: () => {
        paused = true;
      },
      resume: () => {
        paused = false;
      },
    };
  } catch (err) {
    stop();
    onError(err);
    return { stop, pause: () => {}, resume: () => {} };
  }
}

