import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Building2,
  CircleDollarSign,
  LayoutDashboard,
  Settings,
  SlidersHorizontal,
  Store,
  Target,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { DashboardShell, type NavSection } from "@/components/app/dashboard-shell";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { useI18n } from "@/i18n";
import { safeSignOut } from "@/lib/auth";

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>) => search,
  component: AdminLayout,
});

function AdminLayout() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { profile, loading } = useAuthGuard("admin");

  const sections: NavSection[] = [
    {
      title: t("nav.platformSection"),
      items: [
        { to: "/admin", label: t("nav.overview"), icon: LayoutDashboard, exact: true },
        { to: "/admin/businesses", label: t("nav.businesses"), icon: Store },
        { to: "/admin/settings", label: t("nav.settings"), icon: Settings },
      ],
    },
    {
      title: t("nav.prospectionSection"),
      items: [
        {
          id: "prospection",
          label: t("nav.prospection"),
          icon: Target,
          children: [
            {
              id: "prospection-overview",
              label: t("nav.overview"),
              to: "/admin/prospection",
            },
          ],
        },
        {
          id: "responsables",
          label: t("nav.responsables"),
          icon: UserCheck,
          children: [
            {
              id: "responsables-all",
              label: t("nav.allResponsables"),
              to: "/admin/responsables",
              search: { tab: "all" },
            },
            {
              id: "responsables-add",
              label: t("nav.addResponsable"),
              to: "/admin/responsables",
              search: { tab: "new" },
            },
            {
              id: "responsables-teams",
              label: t("nav.commercialTeams"),
              to: "/admin/responsables",
              search: { tab: "teams" },
            },
            {
              id: "responsables-tracking",
              label: t("nav.teamsTracking"),
              to: "/admin/responsables",
              search: { tab: "tracking" },
            },
          ],
        },
        {
          id: "team",
          label: t("nav.commercialTeamGroup"),
          icon: Users,
          children: [
            {
              id: "team-all",
              label: t("nav.allProspectors"),
              to: "/admin/prospection/team",
              search: { tab: "all" },
            },
            {
              id: "team-add",
              label: t("nav.addProspector"),
              to: "/admin/prospection/team",
              search: { tab: "new" },
            },
            {
              id: "team-perf",
              label: t("nav.performance"),
              to: "/admin/prospection/team",
              search: { tab: "perf" },
            },
          ],
        },
        {
          id: "prospects",
          label: t("nav.prospectsManagement"),
          icon: Building2,
          children: [
            {
              id: "prospects-all",
              label: t("nav.allBusinesses"),
              to: "/admin/prospection/prospects",
              search: { tab: "all" },
            },
            {
              id: "prospects-import",
              label: t("nav.importProspects"),
              to: "/admin/prospection/prospects",
              search: { tab: "import" },
            },
            {
              id: "prospects-assign",
              label: t("nav.assignLists"),
              to: "/admin/prospection/prospects",
              search: { tab: "assign" },
            },
          ],
        },
        {
          id: "pipeline",
          label: t("nav.commercialTracking"),
          icon: TrendingUp,
          children: [
            {
              id: "pipeline-board",
              label: t("nav.pipelineBoard"),
              to: "/admin/prospection/pipeline",
              search: { tab: "kanban" },
            },
            {
              id: "pipeline-trials",
              label: t("nav.freeTrials"),
              to: "/admin/prospection/pipeline",
              search: { tab: "trials" },
            },
            {
              id: "pipeline-followups",
              label: t("nav.followups"),
              to: "/admin/prospection/pipeline",
              search: { tab: "followups" },
            },
            {
              id: "pipeline-converted",
              label: t("nav.convertedClients"),
              to: "/admin/prospection/pipeline",
              search: { tab: "converted" },
            },
          ],
        },
        {
          id: "commissions",
          label: t("nav.commissions"),
          icon: CircleDollarSign,
          children: [
            {
              id: "commissions-overview",
              label: t("nav.commissionsOverview"),
              to: "/admin/prospection/commissions",
              search: { tab: "overview" },
            },
            {
              id: "commissions-pending",
              label: t("nav.commissionsPending"),
              to: "/admin/prospection/commissions",
              search: { tab: "pending" },
            },
            {
              id: "commissions-history",
              label: t("nav.commissionsHistory"),
              to: "/admin/prospection/commissions",
              search: { tab: "payouts" },
            },
          ],
        },
        {
          id: "reports",
          label: t("nav.reportsStats"),
          icon: BarChart3,
          to: "/admin/prospection/reports",
        },
        {
          id: "prospection-settings",
          label: t("nav.prospectionSettings"),
          icon: SlidersHorizontal,
          to: "/admin/prospection/settings",
        },
      ],
    },
  ];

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

  return (
    <DashboardShell
      brand={t("nav.adminBrand")}
      brandSub={t("nav.adminBrandSub")}
      sections={sections}
      profile={{
        name: profile?.full_name ?? "Admin",
        sub: `@${profile?.username ?? "admin"} · ${t("nav.adminRoleLabel")}`,
        initials: profile?.initials ?? "A",
      }}
      onSignOut={handleSignOut}
    >
      <Outlet />
    </DashboardShell>
  );
}
