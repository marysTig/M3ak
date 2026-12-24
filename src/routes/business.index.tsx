import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Clock, Gift, IdCard, Phone, Settings, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { NewCardDialog } from "@/components/app/new-card-dialog";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/lib/supabase";
import { getMyMerchant } from "@/lib/db/merchants";
import type { Merchant } from "@/lib/auth";

export const Route = createFileRoute("/business/")({
  component: Overview,
});

const menuItems = [
  {
    to: "/business/program",
    label: "Modifier ma carte",
    sub: "Personnaliser le thème de votre carte",
    icon: IdCard,
    color: "bg-blue-500/10 text-blue-500",
    featured: true,
  },
  {
    to: "/business/customers",
    label: "Mes clients",
    icon: Users,
    color: "bg-green-500/10 text-green-500",
    featured: false,
  },
  {
    to: "/business/settings",
    label: "Paramètres",
    icon: Settings,
    color: "bg-orange-500/10 text-orange-500",
    featured: false,
  },
];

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

function Overview() {
  const [newCardOpen, setNewCardOpen] = useState(false);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);
  const [totalDays, setTotalDays] = useState<number>(30);
  const [expiryFormatted, setExpiryFormatted] = useState<string>("");
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, isExpired: false });

  // Ticker pour le compte à rebours en temps réel (seconde par seconde)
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

  useEffect(() => {
    getMyMerchant().then(async (m) => {
      if (m) {
        const now = Date.now();
        const isExpiredByDate = m.subscription_expires_at
          ? new Date(m.subscription_expires_at).getTime() <= now
          : false;

        const effectiveStatus = (isExpiredByDate || m.status === "suspended") ? "suspended" : m.status;
        setMerchant({ ...m, status: effectiveStatus });

        if (m.subscription_expires_at) {
          const expDate = new Date(m.subscription_expires_at);
          const diffMs = expDate.getTime() - now;
          const remaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
          setDaysRemaining(remaining);
          setExpiryFormatted(expDate.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }));

          const isTrial = m.is_trial !== false;
          if (isTrial) {
            // Mode gratuit : calculer la durée totale allouée (à partir de la création ou des jours cumulés)
            const baseDate = new Date(m.created_at).getTime();
            const trialDays = Math.max(30, Math.round((expDate.getTime() - baseDate) / (1000 * 60 * 60 * 24)));
            setTotalDays(trialDays);
          } else {
            // Estimer la durée totale de l'activation payante (30 jours ou 365 jours)
            const baseDate = new Date(m.updated_at || m.created_at).getTime();
            const approxDays = Math.round((expDate.getTime() - baseDate) / (1000 * 60 * 60 * 24));
            setTotalDays(approxDays > 60 ? 365 : 30);
          }

          // Si expiré mais statut encore actif en DB, désactiver automatiquement
          if (isExpiredByDate && m.status === "active") {
            supabase
              .from("merchants")
              .update({ status: "suspended", updated_at: new Date().toISOString() })
              .eq("id", m.id)
              .then();
          }
        } else {
          setDaysRemaining(null);
        }
      }
    });
  }, []);

  const name = merchant?.name ?? "Mon commerce";
  const isTrial = merchant?.is_trial !== false;
  const isSuspended = merchant?.status === "suspended" || (daysRemaining !== null && daysRemaining <= 0);

  function handleNewCardClick() {
    if (isSuspended) {
      toast.error("Compte désactivé ou expiré", {
        description: isTrial
          ? "Votre période de mode gratuit a pris fin. Veuillez contacter l'administrateur pour renouveler votre accès."
          : "Votre période d'activation a expiré ou votre compte est désactivé. Veuillez contacter l'administrateur pour renouveler.",
      });
      return;
    }
    setNewCardOpen(true);
  }

  return (
    <div className="flex flex-col items-center justify-center py-3 sm:py-8">
      <div className="mb-6 sm:mb-8 text-center">
        <h1 className="text-xl sm:text-2xl font-bold">Bonjour, {name}</h1>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">Gérez votre commerce en toute simplicité.</p>
      </div>

      {isSuspended && (
        <div className="mb-5 flex w-full max-w-md items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/10 p-3.5 sm:p-4 text-destructive">
          <AlertCircle className="size-5 shrink-0" />
          <div className="text-xs">
            <p className="font-semibold">
              {isTrial ? "Mode gratuit expiré — Compte désactivé" : (daysRemaining !== null && daysRemaining <= 0 ? "Abonnement expiré" : "Compte désactivé")}
            </p>
            <p className="mt-0.5 opacity-90">
              {isTrial
                ? "Votre semaine de mode gratuit est terminée. Le compte est actuellement désactivé. Contactez l'administrateur pour activer votre abonnement ou prolonger votre durée gratuite."
                : (daysRemaining !== null && daysRemaining <= 0
                  ? "Votre période d'activation a pris fin. Le compte a été désactivé automatiquement. Contactez l'administrateur pour renouveler."
                  : "Votre compte est désactivé par l'administrateur. Certaines fonctionnalités sont temporairement restreintes.")}
            </p>
          </div>
        </div>
      )}

      {/* Boutons d'action principaux */}
      <div className="mb-4 flex w-full max-w-md gap-2.5 sm:gap-3">
        <button
          id="btn-nouvelle-carte"
          onClick={handleNewCardClick}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-3 py-3.5 sm:py-4 text-center text-xs font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition-all hover:opacity-90 active:scale-95 sm:px-4 sm:text-sm"
        >
          <UserPlus className="size-4" />
          Créer une carte
        </button>
        <Link
          to="/business/customers"
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-3 py-3.5 sm:py-4 text-center text-xs font-semibold text-foreground shadow-[var(--shadow-soft)] transition-all hover:bg-accent active:scale-95 sm:px-4 sm:text-sm"
        >
          <Users className="size-4" />
          Mes clients
        </Link>
      </div>

      <div className="grid w-full max-w-md grid-cols-2 gap-3 sm:gap-4">
        {menuItems.map((item) =>
          item.featured ? (
            <Link
              key={item.to}
              to={item.to}
              className="col-span-2 flex items-center gap-3.5 sm:gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5 text-left transition-all hover:bg-accent hover:shadow-[var(--shadow-soft)] active:scale-95"
            >
              <span className={`flex size-12 sm:size-14 items-center justify-center rounded-full shrink-0 ${item.color}`}>
                <item.icon className="size-6" />
              </span>
              <div className="min-w-0">
                <span className="block text-sm sm:text-base font-semibold text-foreground">{item.label}</span>
                <span className="block text-xs text-muted-foreground">{item.sub}</span>
              </div>
            </Link>
          ) : (
            <Link
              key={item.to}
              to={item.to}
              className="flex flex-col items-center justify-center gap-2.5 sm:gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-6 text-center transition-all hover:bg-accent hover:shadow-[var(--shadow-soft)] active:scale-95"
            >
              <span className={`flex size-12 sm:size-14 items-center justify-center rounded-full ${item.color}`}>
                <item.icon className="size-5 sm:size-6" />
              </span>
              <span className="text-xs sm:text-sm font-medium">{item.label}</span>
            </Link>
          )
        )}
      </div>

      {/* Statut du compte */}
      <div className="mt-6 sm:mt-8 w-full max-w-md rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-soft)]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className={`flex size-9 sm:size-10 items-center justify-center rounded-full ${isSuspended ? "bg-destructive/15 text-destructive" : isTrial ? "bg-amber-500/15 text-amber-600 dark:text-amber-400" : "bg-success/15 text-success"}`}>
              {isSuspended ? <AlertCircle className="size-4 sm:size-5" /> : isTrial ? <Gift className="size-4 sm:size-5" /> : <CheckCircle2 className="size-4 sm:size-5" />}
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-semibold">
                {isSuspended
                  ? (isTrial ? "Mode Gratuit Expiré" : "Compte Expiré / Désactivé")
                  : isTrial
                  ? "Mode Gratuit Actif"
                  : merchant?.status === "active" ? "Compte Activé" : "En attente de validation"}
              </h3>
              <p className="text-[11px] sm:text-xs text-muted-foreground">
                {isSuspended
                  ? "Compte désactivé"
                  : isTrial
                  ? "Période d'essai offerte (1 mois)"
                  : merchant?.plan ? `Plan ${merchant.plan}` : "Compte actif"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs sm:text-sm font-bold text-primary">
              {isTrial ? "0 DA" : totalDays >= 365 ? "15 000 DA" : "2 500 DA"}
            </p>
            <p className="text-[10px] sm:text-xs text-muted-foreground">
              {isTrial ? "Gratuit" : totalDays >= 365 ? "/ an" : "/ mois"}
            </p>
          </div>
        </div>

        {merchant?.subscription_expires_at && (
          <div className="space-y-2.5 pt-2 border-t border-border/50">
            {/* Compte à rebours en temps réel */}
            {isTrial && !isSuspended && !timeLeft.isExpired && (
              <div className="py-2.5 my-1 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-amber-800 dark:text-amber-300 mb-2">
                  <span className="flex items-center gap-1.5">
                    <Clock className="size-3.5 text-amber-500 animate-pulse" />
                    Compte à rebours Mode Gratuit
                  </span>
                  <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 bg-amber-500/20 px-1.5 py-0.5 rounded">
                    Temps réel
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center">
                  <div className="rounded-lg border border-border/60 bg-surface/80 p-1.5 shadow-xs">
                    <span className="block font-mono text-lg sm:text-2xl font-black text-amber-700 dark:text-amber-300 leading-tight">
                      {String(timeLeft.days).padStart(2, "0")}
                    </span>
                    <span className="block text-[9px] sm:text-[10px] font-medium text-muted-foreground uppercase">
                      Jours
                    </span>
                  </div>
                  <div className="rounded-lg border border-border/60 bg-surface/80 p-1.5 shadow-xs">
                    <span className="block font-mono text-lg sm:text-2xl font-black text-amber-700 dark:text-amber-300 leading-tight">
                      {String(timeLeft.hours).padStart(2, "0")}
                    </span>
                    <span className="block text-[9px] sm:text-[10px] font-medium text-muted-foreground uppercase">
                      Heures
                    </span>
                  </div>
                  <div className="rounded-lg border border-border/60 bg-surface/80 p-1.5 shadow-xs">
                    <span className="block font-mono text-lg sm:text-2xl font-black text-amber-700 dark:text-amber-300 leading-tight">
                      {String(timeLeft.minutes).padStart(2, "0")}
                    </span>
                    <span className="block text-[9px] sm:text-[10px] font-medium text-muted-foreground uppercase">
                      Min
                    </span>
                  </div>
                  <div className="rounded-lg border border-border/60 bg-surface/80 p-1.5 shadow-xs">
                    <span className="block font-mono text-lg sm:text-2xl font-black text-amber-700 dark:text-amber-300 leading-tight">
                      {String(timeLeft.seconds).padStart(2, "0")}
                    </span>
                    <span className="block text-[9px] sm:text-[10px] font-medium text-muted-foreground uppercase">
                      Sec
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs">
              <span className={`font-semibold ${isSuspended ? "text-destructive" : (daysRemaining ?? 0) <= 2 ? "text-destructive font-bold" : (daysRemaining ?? 0) <= 7 ? "text-amber-600 dark:text-amber-400 font-semibold" : "text-primary"}`}>
                {isSuspended
                  ? (isTrial ? "Période gratuite expirée" : "Période d'activation expirée")
                  : isTrial
                  ? `🎁 Mode Gratuit : ${daysRemaining} jour${(daysRemaining ?? 0) > 1 ? "s" : ""} restant${(daysRemaining ?? 0) > 1 ? "s" : ""}`
                  : `${daysRemaining} jour${(daysRemaining ?? 0) > 1 ? "s" : ""} restant${(daysRemaining ?? 0) > 1 ? "s" : ""}`}
              </span>
              <span className="text-muted-foreground text-[11px]">
                {isTrial ? `Durée : ${totalDays} jours` : (totalDays >= 365 ? "Durée : 1 an" : "Durée : 1 mois (30j)")}
              </span>
            </div>
            {!isSuspended && daysRemaining !== null && daysRemaining > 0 && (
              <Progress value={Math.min(100, Math.max(0, (daysRemaining / totalDays) * 100))} className="h-2 bg-secondary" />
            )}
            <p className="mt-1 text-center text-[10px] text-muted-foreground">
              {isSuspended
                ? `Expiré le ${expiryFormatted || "—"} (désactivation automatique)`
                : isTrial
                ? `Date de fin du mode gratuit : ${expiryFormatted} (désactivation automatique)`
                : `Date d'expiration de l'abonnement : ${expiryFormatted}`}
            </p>
          </div>
        )}

        <div className="mt-3 pt-2.5 border-t border-border/50 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Phone className="size-3.5 text-primary shrink-0" />
          <span>Service client :</span>
          <a
            href="tel:0549771303"
            dir="ltr"
            className="font-mono font-semibold text-primary hover:underline"
          >
            0549771303
          </a>
        </div>
      </div>

      {/* Dialogs */}
      <NewCardDialog
        open={newCardOpen}
        onOpenChange={setNewCardOpen}
        merchantId={merchant?.id}
        merchantName={merchant?.name}
        onCreated={() => {}}
      />
    </div>
  );
}
