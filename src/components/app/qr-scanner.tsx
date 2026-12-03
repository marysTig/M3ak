/**
 * qr-scanner.tsx
 *
 * Composant de scan QR réel compatible iPhone (iOS Safari), Android et Desktop.
 * Utilise le flux caméra natif + BarcodeDetector (si dispo) ou jsQR.
 * Déclenche onScan(token) quand un QR valide est détecté.
 */
import { Camera, CameraOff, Keyboard, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { extractToken } from "@/components/app/scan-card-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { startCameraQrScanner, type CameraQrController } from "@/lib/qr-decode-loop";

interface QrScannerProps {
  onScan: (token: string) => void;
  onError?: (err: string) => void;
}

export function QrScanner({ onScan, onError }: QrScannerProps) {
  const [mode, setMode] = useState<"camera" | "manual">("camera");
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [manualToken, setManualToken] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controllerRef = useRef<CameraQrController | null>(null);
  const hasScanned = useRef(false);
  const onScanRef = useRef(onScan);
  const onErrorRef = useRef(onError);
  onScanRef.current = onScan;
  onErrorRef.current = onError;

  useEffect(() => {
    if (mode !== "camera") {
      controllerRef.current?.stop();
      controllerRef.current = null;
      setCameraReady(false);
      return;
    }

    let isMounted = true;
    hasScanned.current = false;
    setCameraReady(false);

    const timer = setTimeout(async () => {
      const videoEl = videoRef.current;
      if (!videoEl || !isMounted) return;

      const controller = await startCameraQrScanner({
        videoEl,
        onReady: () => {
          if (isMounted) {
            setCameraReady(true);
            setCameraError(false);
          }
        },
        onDecode: (decodedText) => {
          if (hasScanned.current || !isMounted) return;
          hasScanned.current = true;
          controllerRef.current?.stop();
          controllerRef.current = null;
          onScanRef.current(extractToken(decodedText));
        },
        onError: (err: any) => {
          if (!isMounted) return;
          const msg = String(err?.name || err?.message || err || "");
          setCameraError(true);
          if (msg.includes("NotAllowed") || msg.includes("Permission")) {
            onErrorRef.current?.("Accès caméra refusé. Utilisez la saisie manuelle.");
          }
        },
      });

      if (!isMounted) {
        controller.stop();
      } else {
        controllerRef.current = controller;
      }
    }, 150);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      controllerRef.current?.stop();
      controllerRef.current = null;
    };
  }, [mode]);

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = extractToken(manualToken);
    if (!token) return;
    onScan(token);
  }

  if (mode === "manual" || cameraError) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-surface-muted p-5 text-center">
          <span className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Keyboard className="size-5" />
          </span>
          <p className="text-sm font-medium">Saisie manuelle du token QR</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Saisissez le token figurant sous le QR code du client.
          </p>
        </div>
        <form onSubmit={handleManualSubmit} className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="manual-token">Token QR</Label>
            <Input
              id="manual-token"
              placeholder="ex: a3f8b2c1d4e5..."
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              autoComplete="off"
            />
          </div>
          <Button type="submit" className="w-full" disabled={!manualToken.trim()}>
            Valider le token
          </Button>
        </form>
        {!cameraError && (
          <Button variant="ghost" className="w-full" onClick={() => setMode("camera")}>
            <Camera className="size-4" />
            Utiliser la caméra
          </Button>
        )}
        {cameraError && (
          <p className="text-center text-xs text-muted-foreground">
            <CameraOff className="mr-1 inline size-3" />
            Caméra non disponible — veuillez saisir le token manuellement.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border border-border bg-black aspect-square max-h-[320px] w-full mx-auto flex items-center justify-center">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="size-full object-cover"
        />
        {!cameraReady && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/90 text-xs text-muted-foreground">
            <Loader2 className="size-6 animate-spin text-primary" />
            Activation de la caméra...
          </div>
        )}
      </div>
      <Button variant="ghost" className="w-full" onClick={() => setMode("manual")}>
        <Keyboard className="size-4" />
        Saisir le token manuellement
      </Button>
    </div>
  );
}
