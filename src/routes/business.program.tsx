import { createFileRoute } from "@tanstack/react-router";
import { Award, Check, Crown, Flame, QrCode as QrIcon, Save, Sparkles, Star } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/page-header";
import { SocialLinksBar, type SocialLinksData } from "@/components/app/social-links";
import { Button } from "@/components/ui/button";
import { formatNumber, translateSupabaseError, useI18n } from "@/i18n";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { saveTheme, getLoyaltyProgram, ensureLoyaltyProgram } from "@/lib/db/program";
import { getMyMerchant } from "@/lib/db/merchants";
import type { Merchant } from "@/lib/auth";

export const Route = createFileRoute("/business/program")({
  head: () => ({
    meta: [
      { title: "Modifier ma carte — M3ak Loyalty" },
      { name: "description", content: "Personnalisez l'apparence de votre carte de fidélité virtuelle." },
      { property: "og:title", content: "Modifier ma carte — M3ak Loyalty" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MaCartePage,
});

// 8 thèmes Mesh Gradient
export const themes: { id: string; label: string; mesh: string; textColor: string }[] = [
  {
    id: "aurora", label: "Aurora",
    mesh: `radial-gradient(ellipse at 20% 20%, #a78bfa 0%, transparent 55%),radial-gradient(ellipse at 80% 10%, #38bdf8 0%, transparent 50%),radial-gradient(ellipse at 60% 80%, #34d399 0%, transparent 55%),radial-gradient(ellipse at 10% 80%, #818cf8 0%, transparent 50%),#0f172a`,
    textColor: "#fff",
  },
  {
    id: "sunset", label: "Sunset",
    mesh: `radial-gradient(ellipse at 10% 30%, #f97316 0%, transparent 55%),radial-gradient(ellipse at 80% 10%, #fbbf24 0%, transparent 50%),radial-gradient(ellipse at 70% 80%, #ec4899 0%, transparent 55%),radial-gradient(ellipse at 20% 90%, #f43f5e 0%, transparent 50%),#1c0a00`,
    textColor: "#fff",
  },
  {
    id: "ocean", label: "Ocean",
    mesh: `radial-gradient(ellipse at 15% 20%, #06b6d4 0%, transparent 55%),radial-gradient(ellipse at 85% 15%, #3b82f6 0%, transparent 50%),radial-gradient(ellipse at 50% 85%, #0ea5e9 0%, transparent 55%),radial-gradient(ellipse at 5% 75%, #6366f1 0%, transparent 50%),#020617`,
    textColor: "#fff",
  },
  {
    id: "rose", label: "Rose Gold",
    mesh: `radial-gradient(ellipse at 20% 25%, #fda4af 0%, transparent 55%),radial-gradient(ellipse at 80% 15%, #fb923c 0%, transparent 50%),radial-gradient(ellipse at 65% 75%, #f472b6 0%, transparent 55%),radial-gradient(ellipse at 10% 80%, #e879f9 0%, transparent 50%),#1a0010`,
    textColor: "#fff",
  },
  {
    id: "forest", label: "Forest",
    mesh: `radial-gradient(ellipse at 25% 20%, #4ade80 0%, transparent 55%),radial-gradient(ellipse at 75% 10%, #a3e635 0%, transparent 50%),radial-gradient(ellipse at 55% 80%, #2dd4bf 0%, transparent 55%),radial-gradient(ellipse at 10% 70%, #34d399 0%, transparent 50%),#021a0a`,
    textColor: "#fff",
  },
  {
    id: "candy", label: "Candy",
    mesh: `radial-gradient(ellipse at 15% 15%, #f9a8d4 0%, transparent 55%),radial-gradient(ellipse at 80% 20%, #c4b5fd 0%, transparent 50%),radial-gradient(ellipse at 50% 85%, #93c5fd 0%, transparent 55%),radial-gradient(ellipse at 10% 80%, #fbcfe8 0%, transparent 50%),#0d0620`,
    textColor: "#1a1d21",
  },
  {
    id: "fire", label: "Fire",
    mesh: `radial-gradient(ellipse at 20% 10%, #fef08a 0%, transparent 50%),radial-gradient(ellipse at 75% 20%, #f97316 0%, transparent 55%),radial-gradient(ellipse at 60% 80%, #dc2626 0%, transparent 55%),radial-gradient(ellipse at 10% 75%, #b45309 0%, transparent 50%),#1a0500`,
    textColor: "#fff",
  },
  {
    id: "midnight", label: "Midnight",
    mesh: `radial-gradient(ellipse at 20% 20%, #312e81 0%, transparent 55%),radial-gradient(ellipse at 80% 10%, #1e1b4b 0%, transparent 50%),radial-gradient(ellipse at 65% 80%, #4c1d95 0%, transparent 55%),radial-gradient(ellipse at 5% 80%, #1e40af 0%, transparent 50%),#020010`,
    textColor: "#fff",
  },
];

function getInitials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

function CardQrCode({ token, compact }: { token?: string; compact?: boolean }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const targetValue = token
      ? (typeof window !== "undefined" && window.location?.origin
          ? `${window.location.origin}/card/${token}`
          : `https://m3ak.vercel.app/card/${token}`)
      : "https://m3ak.vercel.app/";

    QRCode.toDataURL(targetValue, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: compact ? 128 : 220,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch((err) => {
        console.error("QR Code generation error:", err);
      });

    return () => {
      active = false;
    };
  }, [token, compact]);

  const sizeClass = compact ? "size-14 sm:size-16" : "size-20 sm:size-24";

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl bg-white shadow-lg ring-1 ring-black/10 transition-transform",
        compact ? "p-1.5" : "p-2 sm:p-2.5",
      )}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt="QR Code Carte Fidélité"
          className={cn("rounded-md object-contain", sizeClass)}
          style={{ imageRendering: "pixelated" }}
        />
      ) : (
        <div className={cn("animate-pulse rounded-md bg-slate-100", sizeClass)} />
      )}
    </div>
  );
}

export function VirtualCard({
  theme,
  businessName,
  category,
  points = 120,
  customerName,
  qrToken,
  selected,
  onClick,
  compact = false,
  cardType = "points",
  cardName,
  stampsCount = 0,
  stampsTarget = 10,
  stampReward,
  vipTier = "bronze",
  vipSpent = 0,
  socialLinks,
}: {
  theme: (typeof themes)[number];
  businessName: string;
  category?: string;
  points?: number;
  customerName?: string;
  qrToken?: string;
  selected?: boolean;
  onClick?: () => void;
  compact?: boolean;
  cardType?: "points" | "vip" | "stamps";
  cardName?: string | null | undefined;
  stampsCount?: number;
  stampsTarget?: number;
  stampReward?: string | null | undefined;
  vipTier?: "bronze" | "silver" | "gold";
  vipSpent?: number;
  socialLinks?: SocialLinksData;
}) {
  const { t } = useI18n();
  const initials = getInitials(businessName);
  const isLight = theme.textColor === "#1a1d21";

  const tierColors: Record<string, { label: string; badgeBg: string; text: string; border: string }> = {
    bronze: { label: "BRONZE", badgeBg: "rgba(180, 83, 9, 0.4)", text: "#fed7aa", border: "rgba(251, 146, 60, 0.5)" },
    silver: { label: "SILVER", badgeBg: "rgba(148, 163, 184, 0.4)", text: "#f1f5f9", border: "rgba(203, 213, 225, 0.6)" },
    gold: { label: "GOLD", badgeBg: "rgba(234, 179, 8, 0.4)", text: "#fef08a", border: "rgba(250, 204, 21, 0.7)" },
  };
  const currentTier = tierColors[vipTier] || tierColors.bronze;

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        "relative box-border flex flex-col justify-between w-full overflow-hidden rounded-2xl text-left transition-all duration-300",
        onClick ? "cursor-pointer" : "",
        compact ? "min-h-[195px] sm:min-h-[215px] p-3 sm:p-4" : "min-h-[285px] sm:min-h-[320px] p-4 sm:p-6",
        "shadow-[0_4px_20px_rgb(0_0_0/30%),0_12px_40px_rgb(0_0_0/20%)]",
        selected
          ? "ring-4 ring-white/70 ring-offset-2 ring-offset-transparent scale-[1.03]"
          : "hover:scale-[1.02] hover:shadow-[0_8px_32px_rgb(0_0_0/40%)]",
      )}
      style={{ background: theme.mesh, color: theme.textColor }}
    >
      <div className="pointer-events-none absolute inset-0 rounded-2xl"
        style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(0,0,0,0.15)" }}
      />

      {selected && (
        <span className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3 z-10 flex size-5 sm:size-6 items-center justify-center rounded-full bg-white/90 shadow">
          <Check className="size-3 sm:size-3.5 text-primary" />
        </span>
      )}

      {/* Header section */}
      <div className="relative z-10 flex items-start justify-between gap-1.5 sm:gap-2">
        <div className="min-w-0 pr-1 flex-1">
          <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
            <span
              className="text-[8px] sm:text-[9px] font-bold uppercase tracking-[1px] sm:tracking-[1.5px] px-1.5 py-0.5 rounded-md leading-tight"
              style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(4px)" }}
            >
              {cardType === "vip"
                ? t("business.cardTypeVip")
                : cardType === "stamps"
                ? t("business.cardTypeStamps")
                : t("business.cardTypePoints")}
            </span>
            {cardName && (
              <span className="text-[9px] sm:text-[10px] opacity-80 truncate max-w-[100px] sm:max-w-[140px]">
                · {cardName}
              </span>
            )}
          </div>

          <p className={cn("mt-1 max-w-full overflow-hidden text-ellipsis whitespace-nowrap font-bold tracking-wide", compact ? "text-xs sm:text-sm" : "text-sm sm:text-base")}
            style={{ color: theme.textColor, textShadow: "0 1px 8px rgba(0,0,0,0.2)" }}>
            {businessName}
          </p>
          {category && !compact && (
            <p className="text-[10px] truncate max-w-full" style={{ color: theme.textColor, opacity: 0.55 }}>{category}</p>
          )}
        </div>

        <div className="flex flex-col items-end gap-1 sm:gap-1.5 shrink-0">
          <span
            className={cn("flex items-center justify-center rounded-xl font-bold", isLight ? "text-white" : "text-white", compact ? "size-7 sm:size-8 text-xs" : "size-8 sm:size-10 text-xs sm:text-sm")}
            style={{ background: "rgba(255,255,255,0.2)", backdropFilter: "blur(8px)", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}
          >
            {initials}
          </span>
          {cardType === "vip" && (
            <span
              className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[8px] sm:text-[10px] font-black tracking-wider uppercase shadow-sm"
              style={{
                background: currentTier.badgeBg,
                color: currentTier.text,
                border: `1px solid ${currentTier.border}`,
                backdropFilter: "blur(6px)",
              }}
            >
              <Crown className="size-2 sm:size-2.5" />
              {currentTier.label}
            </span>
          )}
        </div>
      </div>

      {/* Center QR Code section */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center gap-2.5 py-1 sm:py-2">
        <CardQrCode token={qrToken} compact={compact} />
        {socialLinks && (
          <SocialLinksBar
            links={socialLinks}
            variant="card"
          />
        )}
      </div>

      {/* Bottom section depending on cardType */}
      <div className="relative z-10 flex items-end justify-between pt-1.5 sm:pt-2 gap-2">
        <div className="min-w-0 flex-1">
          {customerName && (
            <p className={cn("font-medium truncate max-w-[130px] sm:max-w-[220px]", compact ? "text-[11px] sm:text-xs mb-0.5" : "text-xs sm:text-sm mb-1")}
              style={{ color: theme.textColor, opacity: 0.9 }}>
              {customerName}
            </p>
          )}

          {cardType === "vip" ? (
            <div>
              <p className="text-[8px] sm:text-[9px] font-semibold uppercase tracking-[1px] sm:tracking-[1.5px]" style={{ color: theme.textColor, opacity: 0.7 }}>
                {t("business.cumulatedPurchases")}
              </p>
              <p dir="ltr" className={cn("font-bold leading-tight flex items-baseline gap-1", compact ? "text-sm sm:text-lg" : "text-lg sm:text-2xl")}
                style={{ color: theme.textColor, textShadow: "0 1px 8px rgba(0,0,0,0.2)" }}>
                <span>{formatNumber(vipSpent)}</span>
                <span className="text-[10px] sm:text-xs font-normal opacity-80">{t("common.currencyDa")}</span>
              </p>
            </div>
          ) : cardType === "stamps" ? (
            <div>
              <p className="text-[8px] sm:text-[9px] font-semibold uppercase tracking-[1px] sm:tracking-[1.5px]" style={{ color: theme.textColor, opacity: 0.7 }}>
                {t("business.validatedStamps")}
              </p>
              <p dir="ltr" className={cn("font-bold leading-tight", compact ? "text-sm sm:text-lg" : "text-xl sm:text-2xl")}
                style={{ color: theme.textColor, textShadow: "0 1px 8px rgba(0,0,0,0.2)" }}>
                {stampsCount} <span className="text-[10px] sm:text-xs font-normal opacity-80">/ {stampsTarget}</span>
              </p>
            </div>
          ) : (
            <div>
              <p className="text-[8px] sm:text-[9px] font-semibold uppercase tracking-[1.5px] sm:tracking-[2px]" style={{ color: theme.textColor, opacity: 0.6 }}>{t("business.pointsLabel")}</p>
              <p dir="ltr" className={cn("font-bold leading-tight", compact ? "text-base sm:text-lg" : "text-xl sm:text-2xl")}
                style={{ color: theme.textColor, textShadow: "0 1px 8px rgba(0,0,0,0.2)" }}>
                {points}
              </p>
            </div>
          )}
        </div>

        <div className="text-right shrink-0 flex flex-col items-end justify-end gap-1.5">
          {cardType === "stamps" && stampReward && (
            <div className="max-w-[100px] sm:max-w-[140px] text-right mb-0.5">
              <span
                className="inline-block text-[8px] sm:text-[9px] px-1.5 sm:px-2 py-0.5 rounded-md truncate max-w-full font-medium"
                style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(4px)" }}
                title={stampReward}
              >
                🎁 {stampReward}
              </span>
            </div>
          )}
          <p className="text-[8px] sm:text-[9px] font-bold uppercase tracking-widest" style={{ color: theme.textColor, opacity: 0.6 }}>
            M3AK
          </p>
        </div>
      </div>
    </div>
  );
}

function MaCartePage() {
  const { t } = useI18n();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [selectedId, setSelectedId] = useState<string>("aurora");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMyMerchant().then(async (m) => {
      if (m) {
        setMerchant(m);
        // Charger le thème depuis Supabase
        const prog = await getLoyaltyProgram(m.id);
        if (prog?.theme_id) setSelectedId(prog.theme_id);
      }
    });
  }, []);

  const selected = themes.find((t) => t.id === selectedId) ?? themes[0]!;

  async function handleSave() {
    if (!merchant) return;
    setSaving(true);
    try {
      await ensureLoyaltyProgram(merchant.id);
      await saveTheme(merchant.id, selected.id);
      toast.success(t("business.cardSaved"), {
        description: t("business.cardSavedDesc", { theme: selected.label }),
      });
    } catch (err) {
      toast.error(err instanceof Error ? translateSupabaseError(err.message) : t("errors.unexpectedError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("business.cardTitle")}
        subtitle={t("business.cardSubtitle")}
        actions={
          <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
            <Save className="size-4" />
            {saving ? t("common.saving") : t("business.saveCard")}
          </Button>
        }
      />

      <div className="space-y-6">
        <section className="flex flex-col items-center gap-3">
          <p className="text-sm font-medium text-muted-foreground">{t("business.cardPreview")}</p>
          <div className="w-full max-w-[360px]">
            <VirtualCard
              theme={selected}
              businessName={merchant?.name ?? t("business.businessNamePh")}
              {...(merchant?.category ? { category: merchant.category } : {})}
              points={120}
              qrToken="sample-card"
              socialLinks={
                merchant
                  ? {
                      tiktok_url: merchant.tiktok_url,
                      facebook_url: merchant.facebook_url,
                      instagram_url: merchant.instagram_url,
                      website_url: merchant.website_url,
                    }
                  : undefined
              }
            />
          </div>
        </section>

        <section className="card-surface space-y-4 p-3.5 sm:p-5">
          <h2 className="font-semibold text-sm sm:text-base">{t("business.chooseTheme")}</h2>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {themes.map((theme) => (
              <div key={theme.id} className="flex flex-col gap-1.5">
                <VirtualCard
                  theme={theme}
                  businessName={merchant?.name ?? t("business.businessNamePh")}
                  selected={selectedId === theme.id}
                  onClick={() => setSelectedId(theme.id)}
                  qrToken="sample-card"
                  compact
                />
                <p className="text-center text-xs font-medium text-muted-foreground">
                  {theme.label}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
