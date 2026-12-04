import { createFileRoute, Outlet, Link, useMatchRoute, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowLeft, Clock, Gift, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LanguageSwitcher } from "@/components/app/language-switcher";
import { formatDate, useI18n } from "@/i18n";
import { safeSignOut, type Merchant } from "@/lib/auth";
import { getMyMerchant } from "@/lib/db/merchants";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { cn } from "@/lib/utils";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isExpired: boolean;
}

function calculateTimeLeft(targetDate: string | null): TimeLeft {
  if (!targetDate) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, isExpired: true };
  }
  const diff = new Date(targetDate).getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, isExpired: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, totalMs: diff, isExpired: false };
}

export const Route = createFileRoute("/business")({
  component: BusinessLayout,
});

function BusinessLayout() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const isRoot = matchRoute({ to: "/business" as const });
  const { profile, loading } = useAuthGuard("merchant");
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, isExpired: false });

  useEffect(() => {
    getMyMerchant().then(setMerchant);
  }, []);

  // Ticker pour le compte à rebours en direct (seconde par seconde)
  useEffect(() => {
    if (!merchant?.subscription_expires_at) return;

    setTimeLeft(calculateTimeLeft(merchant.subscription_expires_at));
    const timer = setInterval(() => {
      const left = calculateTimeLeft(merchant.subscription_expires_at);
      setTimeLeft(left);
      if (left.isExpired) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [merchant?.subscription_expires_at]);

  async function handleSignOut() {
    await safeSignOut();
    toast.success(t("nav.signedOut"));
    navigate({ to: "/" });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const name = profile?.full_name ?? t("business.businessNamePh");
  const initials = profile?.initials ?? "M";

  const isTrial = merchant?.is_trial !== false;
  const now = Date.now();
  const isExpired = merchant?.subscription_expires_at
    ? new Date(merchant.subscription_expires_at).getTime() <= now
    : false;
  const isSuspended = merchant?.status === "suspended" || isExpired;
  const daysRemaining = merchant?.subscription_expires_at
    ? Math.max(0, Math.ceil((new Date(merchant.subscription_expires_at).getTime() - now) / (1000 * 60 * 60 * 24)))
    : null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface/90 px-3.5 py-2.5 sm:px-6 sm:py-3 backdrop-blur">
        <div className="flex items-center gap-2.5 sm:gap-3">
          {!isRoot ? (
            <Link to="/business" className="flex size-9 items-center justify-center rounded-lg hover:bg-accent text-muted-foreground transition-colors">
              <ArrowLeft className="size-5 rtl:rotate-180" />
            </Link>
          ) : (
            <button
              onClick={handleSignOut}
              className="flex size-9 items-center justify-center rounded-lg hover:bg-accent text-muted-foreground transition-colors"
              aria-label={t("common.signOut")}
            >
              <LogOut className="size-5 rtl:rotate-180" />
            </button>
          )}
          <span className="font-display text-sm font-semibold truncate max-w-[160px] sm:max-w-none">{name}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher variant="pill" />
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground shrink-0">
            {initials}
          </span>
        </div>
      </header>

      {/* Bandeau d'information Mode Gratuit */}
      {merchant && merchant.subscription_expires_at && isTrial && (
        <div
          className={cn(
            "px-3.5 py-1.5 sm:px-6 text-xs font-medium flex items-center justify-between border-b transition-colors",
            isSuspended
              ? "bg-destructive/10 text-destructive border-destructive/20"
              : (daysRemaining ?? 0) <= 2
              ? "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30"
              : "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30"
          )}
        >
          <div className="flex items-center gap-1.5 truncate">
            {isSuspended ? (
              <AlertCircle className="size-3.5 shrink-0" />
            ) : (
              <Gift className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            )}
            <span className="truncate">
              {isSuspended ? (
                t("nav.freeModeEnded")
              ) : (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span>{t("nav.freeModeLabel")}</span>
                  <span className="font-mono font-bold tracking-tight" dir="ltr">
                    {timeLeft.days}{t("nav.daysShort")} {String(timeLeft.hours).padStart(2, "0")}{t("nav.hoursShort")} {String(timeLeft.minutes).padStart(2, "0")}{t("nav.minutesShort")} {String(timeLeft.seconds).padStart(2, "0")}{t("nav.secondsShort")}
                  </span>
                  <span>{t("nav.remaining")}</span>
                </span>
              )}
            </span>
          </div>
          <span className="text-[11px] opacity-80 shrink-0 ms-2 hidden sm:inline">
            {isSuspended
              ? t("nav.restrictedAccess")
              : t("nav.expiresOn", { date: formatDate(merchant.subscription_expires_at, { day: "2-digit", month: "short", year: "numeric" }) })}
          </span>
        </div>
      )}

      <main className="flex-1 w-full max-w-[800px] mx-auto p-3.5 sm:p-6 pb-8">
        <Outlet />
      </main>
    </div>
  );
}
