import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Gift,
  HelpCircle,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { HierarchicalProspectsTable } from "@/components/prospection/hierarchical-prospects-table";
import { Button } from "@/components/ui/button";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { useI18n } from "@/i18n";
import { getProspects, updateProspectNotes, updateProspectStatus } from "@/lib/db/prospects";
import type { Prospect, ProspectStatus } from "@/lib/types/prospection";

export const Route = createFileRoute("/prospector/")({
  head: () => ({
    meta: [
      { title: "Mes Listes Commerciales — Prospecteur M3ak" },
      { name: "description", content: "Gestion de mes commerces prospects, suivi des statuts et essais 7 jours." },
    ],
  }),
  component: ProspectorDashboardPage,
});

function ProspectorDashboardPage() {
  const { t } = useI18n();
  const { profile } = useAuthGuard("prospector");
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadMyProspects() {
    if (!profile?.id) return;
    setLoading(true);
    try {
      // Charger uniquement les prospects attribués au prospecteur connecté
      const list = await getProspects({
        prospectorId: profile.id,
      });
      setProspects(list);
    } catch (err) {
      console.error("Erreur chargement listes prospecteur :", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (profile?.id) {
      loadMyProspects();
    }
  }, [profile?.id]);

  // Modification du Statut (autorisé pour le prospecteur)
  const handleStatusChange = async (prospectId: string, newStatus: ProspectStatus) => {
    try {
      setProspects((prev) =>
        prev.map((p) => (p.id === prospectId ? { ...p, status: newStatus } : p))
      );
      await updateProspectStatus(prospectId, newStatus, profile?.id);
    } catch (err: any) {
      console.error("Erreur modification statut :", err);
      alert(t("prospector.statusError", { msg: err?.message || t("prospector.statusUpdateFailed") }));
      loadMyProspects();
    }
  };

  // Modification de la note commerciale
  const handleNotesChange = async (prospectId: string, notes: string | null) => {
    try {
      setProspects((prev) =>
        prev.map((p) => (p.id === prospectId ? { ...p, notes } : p))
      );
      await updateProspectNotes(prospectId, notes, profile?.id);
    } catch (err: any) {
      console.error("Erreur modification note :", err);
      alert(t("prospector.statusError", { msg: err?.message || t("prospector.notesUpdateFailed") }));
      loadMyProspects();
    }
  };

  // Métriques de la vue d'ensemble demandées
  const totalAttributed = prospects.length;
  const toCallbackCount = prospects.filter((p) => p.status === "callback").length;
  const freeTrialCount = prospects.filter((p) => p.status === "trial").length;
  const rejectedCount = prospects.filter((p) => p.status === "rejected").length;
  const paidCount = prospects.filter((p) => p.finale === "paid" || p.status === "converted").length;
  const unpaidCount = prospects.filter((p) => p.finale === "unpaid").length;

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("prospector.welcomeTitle", { name: profile?.full_name || t("prospector.defaultName") })}
        subtitle={t("prospector.subtitle")}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={loadMyProspects}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            {t("common.refresh")}
          </Button>
        }
      />

      {/* KPI Mobile : Compact 3 colonnes pour tenir dans 1 seul écran */}
      <div className="grid grid-cols-3 gap-1.5 sm:hidden">
        <div className="rounded-xl border border-border/70 bg-surface/80 p-2 text-center">
          <div className="text-[10px] text-muted-foreground truncate">{t("prospector.totalShort")}</div>
          <div className="text-base font-extrabold text-foreground" dir="ltr">{totalAttributed}</div>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-2 text-center">
          <div className="text-[10px] text-amber-700 dark:text-amber-300 font-medium truncate">{t("prospector.toCallback")}</div>
          <div className="text-base font-extrabold text-amber-600" dir="ltr">{toCallbackCount}</div>
        </div>
        <div className="rounded-xl border border-purple-500/20 bg-purple-500/10 p-2 text-center">
          <div className="text-[10px] text-purple-700 dark:text-purple-300 font-medium truncate">{t("prospector.trials7d")}</div>
          <div className="text-base font-extrabold text-purple-600" dir="ltr">{freeTrialCount}</div>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-2 text-center ring-1 ring-emerald-500/30 shadow-xs">
          <div className="text-[10px] text-emerald-800 dark:text-emerald-200 font-bold truncate">{t("prospector.paidClients")}</div>
          <div className="text-base font-black text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1" dir="ltr">
            <CheckCircle2 className="size-3.5 text-emerald-600" />
            {paidCount}
          </div>
        </div>
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-2 text-center">
          <div className="text-[10px] text-rose-700 dark:text-rose-300 font-medium truncate">{t("prospector.rejected")}</div>
          <div className="text-base font-extrabold text-rose-600" dir="ltr">{rejectedCount}</div>
        </div>
        <div className="rounded-xl border border-slate-500/20 bg-slate-500/10 p-2 text-center">
          <div className="text-[10px] text-muted-foreground truncate">{t("prospector.unpaid")}</div>
          <div className="text-base font-extrabold text-slate-700 dark:text-slate-300" dir="ltr">{unpaidCount}</div>
        </div>
      </div>

      {/* Cartes KPI pour grand écran */}
      <div className="hidden sm:grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label={t("prospector.totalAssigned")}
          value={totalAttributed.toString()}
          icon={Building2}
        />
        <StatCard
          label={t("prospector.toCallback")}
          value={toCallbackCount.toString()}
          icon={Clock}
        />
        <StatCard
          label={t("prospector.freeTrials")}
          value={freeTrialCount.toString()}
          icon={Gift}
        />
        <StatCard
          label={t("prospector.rejected")}
          value={rejectedCount.toString()}
          icon={XCircle}
        />
        <StatCard
          label={t("prospector.paidClients")}
          value={paidCount.toString()}
          icon={CheckCircle2}
        />
        <StatCard
          label={t("prospector.unpaid")}
          value={unpaidCount.toString()}
          icon={AlertCircle}
        />
      </div>

      {/* SECTION MES LISTES AVEC TABLEAU HIÉRARCHIQUE */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100">
              {t("prospector.myListsTitle")}
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5">
              {t("prospector.myListsDescPrefix")}{" "}
              <strong className="text-slate-900 dark:text-slate-100 font-bold">{t("prospector.statusCol")}</strong>.{" "}
              {t("prospector.myListsDescMiddle")}{" "}
              <strong className="text-slate-900 dark:text-slate-100 font-bold">{t("prospector.finaleCol")}</strong>{" "}
              {t("prospector.myListsDescSuffix")}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center rounded-2xl border border-border bg-surface/50">
            <div className="flex items-center gap-2 text-muted text-sm">
              <RefreshCw className="size-5 animate-spin" />
              {t("prospector.loadingLists")}
            </div>
          </div>
        ) : (
          <HierarchicalProspectsTable
            prospects={prospects}
            canEditStatus={true} // Le prospecteur peut modifier son Statut
            canEditFinale={false} // Finale est strictement en LECTURE SEULE pour le prospecteur
            canEditNotes={true} // Le prospecteur peut enregistrer ses notes personnelles
            onStatusChange={handleStatusChange}
            onNotesChange={handleNotesChange}
            enableSelection={false}
            showProspectorColumn={false}
            defaultHierarchical={false}
          />
        )}
      </div>
    </div>
  );
}

