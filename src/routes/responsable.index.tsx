import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Copy,
  Edit,
  Eye,
  KeyRound,
  Lock,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { useI18n } from "@/i18n";
import { ALGERIA_WILAYAS } from "@/lib/constants/algeria-wilayas";
import {
  assignManagerProspectsToProspector,
  getResponsableTeam,
} from "@/lib/db/responsables";
import {
  createProspector,
  resetProspectorPassword,
  updateProspectorStatus,
} from "@/lib/db/prospectors";
import { getProspects } from "@/lib/db/prospects";
import { supabase } from "@/lib/supabase";
import {
  PROSPECT_STATUS_COLORS,
  PROSPECT_STATUS_LABELS,
  type Prospect,
  type Prospector,
} from "@/lib/types/prospection";

export const Route = createFileRoute("/responsable/")({
  head: () => ({
    meta: [
      { title: "Tableau de Bord — Responsable Commercial — M3ak" },
      { name: "description", content: "Gestion de votre équipe et répartition de vos listes de prospects." },
    ],
  }),
  component: ResponsableDashboardPage,
});

function generateSecurePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
  let pass = "";
  for (let i = 0; i < 10; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass;
}

function cleanUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_.-]/g, "");
}

function ResponsableDashboardPage() {
  const { t } = useI18n();
  const { profile } = useAuthGuard("responsable");
  const [activeTab, setActiveTab] = useState("prospects");

  // Données
  const [teamMembers, setTeamMembers] = useState<Prospector[]>([]);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtres Prospects
  const [prospectSearch, setProspectSearch] = useState("");
  const [prospectorFilter, setProspectorFilter] = useState("all"); // 'all', 'unassigned', or member.id
  const [statusFilter, setStatusFilter] = useState("all");

  // Sélection pour attribution
  const [selectedProspectIds, setSelectedProspectIds] = useState<string[]>([]);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [targetProspectorForAssign, setTargetProspectorForAssign] = useState<string>("");
  const [isAssigning, setIsAssigning] = useState(false);

  // Sélection par quantité
  const [quantityInput, setQuantityInput] = useState<string>("");

  // Formulaire nouveau prospecteur
  const [newName, setNewName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState(generateSecurePassword());
  const [newPhone, setNewPhone] = useState("");
  const [newWilaya, setNewWilaya] = useState("16 - Alger");
  const [newCommune, setNewCommune] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdSuccess, setCreatedSuccess] = useState<{
    name: string;
    username: string;
    password: string;
  } | null>(null);

  // Modale réinitialisation mot de passe
  const [resetModalUser, setResetModalUser] = useState<Prospector | null>(null);
  const [resetNewPass, setResetNewPass] = useState(generateSecurePassword());
  const [isResetting, setIsResetting] = useState(false);

  // Modale édition informations prospecteur
  const [editModalUser, setEditModalUser] = useState<Prospector | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editWilaya, setEditWilaya] = useState("");
  const [editCommune, setEditCommune] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const loadAllData = async () => {
    if (!profile?.id) return;
    setLoading(true);
    try {
      const [members, managedProspects] = await Promise.all([
        getResponsableTeam(profile.id),
        getProspects({ managerId: profile.id }),
      ]);
      setTeamMembers(members);
      setProspects(managedProspects);
    } catch (err) {
      console.error(err);
      toast.error(t("responsable.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile?.id) {
      loadAllData();
    }
  }, [profile?.id]);

  // Filtrage des prospects confiés au responsable
  const filteredProspects = useMemo(() => {
    return prospects.filter((p) => {
      const q = prospectSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.business_name?.toLowerCase().includes(q) ||
        p.phone?.toLowerCase().includes(q) ||
        p.wilaya?.toLowerCase().includes(q) ||
        p.commune?.toLowerCase().includes(q);

      const matchProspector =
        prospectorFilter === "all"
          ? true
          : prospectorFilter === "unassigned"
          ? !p.assigned_to
          : p.assigned_to === prospectorFilter;

      const matchStatus = statusFilter === "all" || p.status === statusFilter;

      return matchSearch && matchProspector && matchStatus;
    });
  }, [prospects, prospectSearch, prospectorFilter, statusFilter]);

  // Statistiques globales
  const unassignedCount = useMemo(
    () => prospects.filter((p) => !p.assigned_to).length,
    [prospects]
  );
  const activeTrialsCount = useMemo(
    () => prospects.filter((p) => p.status === "trial").length,
    [prospects]
  );
  const convertedCount = useMemo(
    () => prospects.filter((p) => p.status === "converted" || p.finale === "paid").length,
    [prospects]
  );

  // Gestion de la sélection multiple
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProspectIds(filteredProspects.map((p) => p.id));
    } else {
      setSelectedProspectIds([]);
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedProspectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Sélection automatique par quantité (depuis les non-répartis en priorité, puis tous)
  const handleSelectByQuantity = () => {
    const qty = parseInt(quantityInput, 10);
    if (isNaN(qty) || qty <= 0) {
      toast.error(t("responsable.invalidQty"));
      return;
    }

    // Prioriser les prospects non répartis (sans assigned_to)
    const unassigned = filteredProspects.filter((p) => !p.assigned_to);
    const assigned   = filteredProspects.filter((p) => !!p.assigned_to);
    const pool       = [...unassigned, ...assigned]; // non-répartis d'abord

    if (qty > pool.length) {
      toast.error(t("responsable.qtyExceedsPool", { count: pool.length }));
      return;
    }

    const selected = pool.slice(0, qty).map((p) => p.id);
    setSelectedProspectIds(selected);
    toast.success(t("responsable.qtySelected", { count: selected.length }));
    setQuantityInput("");
  };

  // Répartition / Attribution des prospects sélectionnés
  const handleExecuteAssign = async () => {
    if (!profile?.id || selectedProspectIds.length === 0) return;
    setIsAssigning(true);
    try {
      const targetId = targetProspectorForAssign === "unassigned" ? null : targetProspectorForAssign;
      const res = await assignManagerProspectsToProspector(selectedProspectIds, targetId, profile.id);

      if (!res.success) {
        toast.error(res.error || t("responsable.assignError"));
        return;
      }

      toast.success(
        targetId
          ? t("responsable.assignedSuccess", { count: res.count || selectedProspectIds.length })
          : t("responsable.unassignedSuccess", { count: res.count || selectedProspectIds.length })
      );

      setSelectedProspectIds([]);
      setAssignModalOpen(false);
      setTargetProspectorForAssign("");
      await loadAllData();
    } catch (err: any) {
      toast.error(t("responsable.assignError") + " " + err.message);
    } finally {
      setIsAssigning(false);
    }
  };

  // Création d'un nouveau prospecteur rattaché à son équipe
  const handleCreateProspectorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;

    if (!newName.trim() || !newUsername.trim() || !newPassword || !newPhone.trim()) {
      toast.error(t("responsable.fillRequired"));
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createProspector({
        full_name: newName.trim(),
        username: newUsername.trim(),
        password: newPassword,
        phone: newPhone.trim(),
        wilaya: newWilaya,
        commune: newCommune.trim() || undefined,
        notes: newNotes.trim() || undefined,
        manager_id: profile.id, // Automatiquement rattaché au responsable
      });

      if (!res.success) {
        toast.error(res.error || t("responsable.createFailed"));
        return;
      }

      setCreatedSuccess({
        name: newName.trim(),
        username: cleanUsername(newUsername),
        password: newPassword,
      });

      toast.success(t("responsable.prospectorCreatedToast"));
      loadAllData();

      // Reset
      setNewName("");
      setNewUsername("");
      setNewPhone("");
      setNewCommune("");
      setNewNotes("");
      setNewPassword(generateSecurePassword());
    } catch (err: any) {
      toast.error(t("prospector.statusError", { msg: err.message }));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle statut actif / suspendu
  const handleToggleMemberStatus = async (member: Prospector) => {
    const nextStatus = member.status === "active" ? "suspended" : "active";
    try {
      await updateProspectorStatus(member.id, nextStatus);
      toast.success(
        nextStatus === "active"
          ? t("responsable.memberReactivated", { name: member.full_name })
          : t("responsable.memberSuspended", { name: member.full_name })
      );
      setTeamMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: nextStatus } : m))
      );
    } catch (err: any) {
      toast.error(t("prospector.statusError", { msg: err.message }));
    }
  };

  // Réinitialiser le mot de passe d'un membre de son équipe
  const handleExecuteResetPass = async () => {
    if (!resetModalUser || !resetNewPass) return;
    setIsResetting(true);
    try {
      const res = await resetProspectorPassword(resetModalUser.username, resetNewPass);
      if (res.success) {
        toast.success(t("responsable.passwordResetSuccess", { username: resetModalUser.username }));
        setResetModalUser(null);
      } else {
        toast.error(t("prospector.statusError", { msg: res.error || t("errors.unexpectedError") }));
      }
    } catch (err: any) {
      toast.error(t("prospector.statusError", { msg: err.message }));
    } finally {
      setIsResetting(false);
    }
  };

  // Sauvegarder les modifications d'un membre
  const handleSaveEditMember = async () => {
    if (!editModalUser) return;
    setIsEditing(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: editName.trim(),
          phone: editPhone.trim(),
          wilaya: editWilaya,
          commune: editCommune.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editModalUser.id)
        .eq("manager_id", profile?.id); // Sécurité

      if (error) throw new Error(error.message);

      toast.success(t("responsable.memberUpdated"));
      setEditModalUser(null);
      loadAllData();
    } catch (err: any) {
      toast.error(t("prospector.statusError", { msg: err.message }));
    } finally {
      setIsEditing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Briefcase className="size-6 text-primary" />
            {t("responsable.title")}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("responsable.subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadAllData}
            disabled={loading}
            className="gap-2 text-xs h-9"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            {t("common.refresh")}
          </Button>
          <Button
            size="sm"
            onClick={() => setActiveTab("new")}
            className="gap-2 text-xs h-9"
          >
            <UserPlus className="size-4" />
            {t("responsable.recruitBtn")}
          </Button>
        </div>
      </div>

      {/* Cartes KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard
          label={t("responsable.kpiTeamMembers")}
          value={teamMembers.length.toString()}
          helperText={t("responsable.kpiActiveMembers", { count: teamMembers.filter((m) => m.status === "active").length })}
          icon={Users}
        />
        <StatCard
          label={t("responsable.kpiAssignedProspects")}
          value={prospects.length.toString()}
          helperText={t("responsable.kpiAssignedByAdmin")}
          icon={Briefcase}
        />
        <StatCard
          label={t("responsable.kpiUnassigned")}
          value={unassignedCount.toString()}
          helperText={t("responsable.kpiToDistribute")}
          icon={UserCheck}
        />
        <StatCard
          label={t("responsable.kpiTrials")}
          value={activeTrialsCount.toString()}
          helperText={t("responsable.kpiInTest")}
          icon={TrendingUp}
        />
        <StatCard
          label={t("responsable.kpiConverted")}
          value={convertedCount.toString()}
          helperText={t("responsable.kpiValidatedPaid")}
          icon={Trophy}
        />
      </div>

      {/* Navigation par Onglets */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-surface border border-border/80 p-1 flex-wrap h-auto">
          <TabsTrigger value="prospects" className="gap-2 text-xs">
            <Briefcase className="size-3.5" />
            {t("responsable.tabProspects", { count: prospects.length })}
          </TabsTrigger>
          <TabsTrigger value="team" className="gap-2 text-xs">
            <Users className="size-3.5" />
            {t("responsable.tabTeam", { count: teamMembers.length })}
          </TabsTrigger>
          <TabsTrigger value="new" className="gap-2 text-xs">
            <UserPlus className="size-3.5" />
            {t("responsable.tabNew")}
          </TabsTrigger>
          <TabsTrigger value="perf" className="gap-2 text-xs">
            <Trophy className="size-3.5" />
            {t("responsable.tabPerf")}
          </TabsTrigger>
        </TabsList>

        {/* ─── TAB 1 : MES PROSPECTS & ATTRIBUTION ────────────────────────── */}
        <TabsContent value="prospects" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="absolute start-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder={t("responsable.searchPh")}
                value={prospectSearch}
                onChange={(e) => setProspectSearch(e.target.value)}
                className="ps-9 h-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {/* Filtre par prospecteur de l'équipe */}
              <Select value={prospectorFilter} onValueChange={setProspectorFilter}>
                <SelectTrigger className="h-9 text-xs w-48 bg-surface">
                  <SelectValue placeholder={t("responsable.filterByCommercial")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("responsable.allBusinessesCount", { count: prospects.length })}</SelectItem>
                  <SelectItem value="unassigned" className="font-semibold text-amber-600">
                    {t("responsable.unassignedCountLabel", { count: unassignedCount })}
                  </SelectItem>
                  <div className="my-1 border-t border-border/60" />
                  {teamMembers.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.full_name} (@{m.username})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Filtre par statut */}
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 text-xs w-36 bg-surface">
                  <SelectValue placeholder={t("responsable.allStatuses")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("responsable.allStatuses")}</SelectItem>
                  <SelectItem value="callback">{t("prospectionStatus.callback")}</SelectItem>
                  <SelectItem value="trial">{t("prospectionStatus.trial")}</SelectItem>
                  <SelectItem value="rejected">{t("prospectionStatus.rejected")}</SelectItem>
                  <SelectItem value="converted">{t("prospectionStatus.converted")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ── Sélection par quantité ─────────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 rounded-xl border border-border/80 bg-surface/60 px-4 py-3">
            {/* Compteur disponibles */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
              <Briefcase className="size-3.5 text-primary" />
              <span>
                <strong className="text-foreground" dir="ltr">{filteredProspects.length}</strong> {t("responsable.availableInView")}
                {filteredProspects.filter((p) => !p.assigned_to).length > 0 && (
                  <span className="ms-1 text-amber-600 dark:text-amber-400">
                    {t("responsable.ofWhichUnassigned", { count: filteredProspects.filter((p) => !p.assigned_to).length })}
                  </span>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:ms-auto">
              <span className="text-xs text-muted-foreground shrink-0">{t("responsable.selectLabel")}</span>
              <Input
                type="number"
                dir="ltr"
                min={1}
                max={filteredProspects.length}
                placeholder={`max ${filteredProspects.length}`}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSelectByQuantity()}
                className="h-8 w-24 text-xs text-center font-mono"
              />
              <span className="text-xs text-muted-foreground shrink-0">{t("responsable.merchantsLabel")}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={handleSelectByQuantity}
                disabled={!quantityInput || filteredProspects.length === 0}
                className="h-8 text-xs gap-1.5 shrink-0"
              >
                <CheckCircle2 className="size-3.5" />
                {t("responsable.selectBtn")}
              </Button>
              {selectedProspectIds.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedProspectIds([])}
                  className="h-8 text-xs text-muted-foreground shrink-0"
                >
                  {t("responsable.deselectAll")}
                </Button>
              )}
            </div>
          </div>

          {/* Action groupée si sélection */}
          {selectedProspectIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 font-medium text-primary">
                <CheckCircle2 className="size-4" />
                {t("responsable.selectedCountLabel", { count: selectedProspectIds.length })}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setAssignModalOpen(true)}
                  className="gap-1.5 text-xs h-8"
                >
                  <UserCheck className="size-3.5" />
                  {t("responsable.distributeToTeam")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedProspectIds([])}
                  className="text-xs h-8"
                >
                  {t("responsable.deselect")}
                </Button>
              </div>
            </div>
          )}

          {/* Tableau des prospects du responsable */}
          <div className="rounded-2xl border border-border/80 bg-surface shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-surface-muted/50">
                  <TableHead className="w-10">
                    <Checkbox
                      checked={
                        filteredProspects.length > 0 &&
                        selectedProspectIds.length === filteredProspects.length
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-start">{t("responsable.colBusiness")}</TableHead>
                  <TableHead className="text-xs font-semibold text-start">{t("responsable.colPhoneWilaya")}</TableHead>
                  <TableHead className="text-xs font-semibold text-start">{t("responsable.colStatus")}</TableHead>
                  <TableHead className="text-xs font-semibold text-start">{t("responsable.colAssignedMember")}</TableHead>
                  <TableHead className="text-xs font-semibold text-end">{t("responsable.colActions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-xs text-muted-foreground">
                      {t("responsable.loadingProspects")}
                    </TableCell>
                  </TableRow>
                ) : filteredProspects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
                      {t("responsable.noProspectsFound")}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProspects.map((p) => {
                    const isSelected = selectedProspectIds.includes(p.id);
                    const assignedMember = teamMembers.find((m) => m.id === p.assigned_to);

                    return (
                      <TableRow key={p.id} className={`hover:bg-surface-muted/30 ${isSelected ? "bg-primary/5" : ""}`}>
                        <TableCell>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => handleToggleSelectOne(p.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-xs text-foreground">
                            {p.business_name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {p.category || t("responsable.defaultCategory")}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-mono" dir="ltr">{p.phone}</div>
                          <div className="text-muted-foreground text-[11px]">
                            {p.wilaya} {p.commune ? `(${p.commune})` : ""}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              PROSPECT_STATUS_COLORS[p.status] || "bg-slate-100 text-slate-800"
                            }`}
                          >
                            {t(`prospectionStatus.${p.status}`) || PROSPECT_STATUS_LABELS[p.status] || p.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          {assignedMember ? (
                            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                              <UserCheck className="size-3 text-primary shrink-0" />
                              <span>{assignedMember.full_name}</span>
                              <span className="text-[11px] text-muted-foreground font-mono" dir="ltr">
                                (@{assignedMember.username})
                              </span>
                            </div>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-amber-700 border-amber-300 bg-amber-50">
                              {t("responsable.unassignedBadge")}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-primary gap-1"
                            onClick={() => {
                              setSelectedProspectIds([p.id]);
                              setAssignModalOpen(true);
                            }}
                          >
                            <UserCheck className="size-3.5" />
                            {t("responsable.assignBtn")}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* ─── TAB 2 : MON ÉQUIPE COMMERCIALE ─────────────────────────────── */}
        <TabsContent value="team" className="space-y-4">
          <div className="flex justify-between items-center gap-2">
            <div>
              <h3 className="font-bold text-sm text-foreground">{t("responsable.teamTitle")}</h3>
              <p className="text-xs text-muted-foreground">
                {t("responsable.teamSubtitle")}
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setActiveTab("new")}
              className="gap-2 text-xs h-9 shrink-0"
            >
              <UserPlus className="size-4" />
              {t("responsable.newProspectorBtn")}
            </Button>
          </div>

          <div className="rounded-2xl border border-border/80 bg-surface shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-surface-muted/50">
                  <TableHead className="text-xs font-semibold text-start">{t("responsable.colProspector")}</TableHead>
                  <TableHead className="text-xs font-semibold text-start">{t("responsable.colContactWilaya")}</TableHead>
                  <TableHead className="text-xs font-semibold text-center">{t("responsable.colAssignedCount")}</TableHead>
                  <TableHead className="text-xs font-semibold text-center">{t("responsable.colTrials7d")}</TableHead>
                  <TableHead className="text-xs font-semibold text-center">{t("responsable.colConvertedCount")}</TableHead>
                  <TableHead className="text-xs font-semibold text-start">{t("common.status")}</TableHead>
                  <TableHead className="text-xs font-semibold text-end">{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                      {t("responsable.loadingTeam")}
                    </TableCell>
                  </TableRow>
                ) : teamMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                      {t("responsable.noTeamMembers")}
                    </TableCell>
                  </TableRow>
                ) : (
                  teamMembers.map((member) => (
                    <TableRow key={member.id} className="hover:bg-surface-muted/30">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="size-8 border border-border">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                              {member.full_name.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-semibold text-xs text-foreground">{member.full_name}</div>
                            <div className="text-[11px] text-muted-foreground font-mono" dir="ltr">@{member.username}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-mono" dir="ltr">{member.phone || "—"}</div>
                        <div className="text-muted-foreground text-[11px]">
                          {member.wilaya || t("responsable.algeriaDefault")} {member.commune ? `(${member.commune})` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-bold text-xs" dir="ltr">
                        {member.assigned_count || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200" dir="ltr">
                          {member.active_trials_count || 0}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200" dir="ltr">
                          {member.conversions_count || 0}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={member.status} />
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="flex items-center justify-end gap-1">
                          {/* Modifier */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-slate-700 hover:text-slate-900 gap-1"
                            onClick={() => {
                              setEditModalUser(member);
                              setEditName(member.full_name);
                              setEditPhone(member.phone || "");
                              setEditWilaya(member.wilaya || "16 - Alger");
                              setEditCommune(member.commune || "");
                            }}
                            title={t("responsable.editInfoTitle")}
                          >
                            <Edit className="size-3.5" />
                          </Button>
                          {/* Mot de passe */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-amber-600 hover:text-amber-700 gap-1"
                            onClick={() => {
                              setResetModalUser(member);
                              setResetNewPass(generateSecurePassword());
                            }}
                            title={t("responsable.resetPassTitle")}
                          >
                            <KeyRound className="size-3.5" />
                          </Button>
                          {/* Activer / Suspendre */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-8 text-xs gap-1 ${
                              member.status === "active"
                                ? "text-rose-600 hover:text-rose-700"
                                : "text-emerald-600 hover:text-emerald-700"
                            }`}
                            onClick={() => handleToggleMemberStatus(member)}
                            title={member.status === "active" ? t("responsable.suspendTitle") : t("responsable.reactivateTitle")}
                          >
                            {member.status === "active" ? <UserX className="size-3.5" /> : <UserCheck className="size-3.5" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* ─── TAB 3 : AJOUTER UN PROSPECTEUR ─────────────────────────────── */}
        <TabsContent value="new" className="space-y-4">
          <div className="max-w-2xl mx-auto">
            {createdSuccess ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-4">
                <div className="flex items-center gap-3 text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="size-6 shrink-0" />
                  <div>
                    <h3 className="font-bold text-sm">{t("responsable.createdTitle")}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {t("responsable.createdDesc")}
                    </p>
                  </div>
                </div>

                <div className="bg-surface rounded-xl p-4 border border-border/80 space-y-2.5 font-mono text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-border/60">
                    <span className="text-muted-foreground">{t("common.fullName")} :</span>
                    <span className="font-bold text-foreground">{createdSuccess.name}</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-border/60">
                    <span className="text-muted-foreground">{t("common.username")} :</span>
                    <span className="font-bold text-primary" dir="ltr">@{createdSuccess.username}</span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-muted-foreground">{t("common.password")} :</span>
                    <span className="font-bold text-foreground bg-surface-muted px-2 py-0.5 rounded" dir="ltr">
                      {createdSuccess.password}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="gap-2 text-xs flex-1"
                    onClick={() => {
                      const text = `Identifiants M3AK CRM :\nLien : https://m3ak.vercel.app/\nNom d'utilisateur : ${createdSuccess.username}\nMot de passe : ${createdSuccess.password}`;
                      navigator.clipboard.writeText(text);
                      toast.success(t("responsable.credsCopied"));
                    }}
                  >
                    <Copy className="size-3.5" />
                    {t("responsable.copyCreds")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => setCreatedSuccess(null)}
                  >
                    {t("responsable.createAnother")}
                  </Button>
                </div>
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <UserPlus className="size-5 text-primary" />
                    {t("responsable.recruitCardTitle")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t("responsable.recruitCardDesc")}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateProspectorSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">{t("responsable.fullNameReq")}</Label>
                        <Input
                          placeholder="Ex: Bilal Madani"
                          value={newName}
                          onChange={(e) => {
                            setNewName(e.target.value);
                            if (!newUsername) {
                              setNewUsername(cleanUsername(e.target.value));
                            }
                          }}
                          className="h-9 text-xs"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">{t("responsable.usernameReq")}</Label>
                        <div className="relative">
                          <span className="absolute start-3 top-2.5 text-xs text-muted-foreground">@</span>
                          <Input
                            dir="ltr"
                            placeholder="bilal_madani"
                            value={newUsername}
                            onChange={(e) => setNewUsername(cleanUsername(e.target.value))}
                            className="h-9 text-xs ps-7 font-mono"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs font-semibold">{t("responsable.passwordReq")}</Label>
                          <button
                            type="button"
                            onClick={() => setNewPassword(generateSecurePassword())}
                            className="text-[11px] text-primary hover:underline font-medium"
                          >
                            {t("responsable.generateBtn")}
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="absolute start-3 top-2.5 size-4 text-muted-foreground" />
                          <Input
                            dir="ltr"
                            type="text"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="h-9 text-xs ps-9 font-mono"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">{t("responsable.phoneReq")}</Label>
                        <div className="relative">
                          <Phone className="absolute start-3 top-2.5 size-4 text-muted-foreground" />
                          <Input
                            dir="ltr"
                            placeholder="0550 12 34 56"
                            value={newPhone}
                            onChange={(e) => setNewPhone(e.target.value)}
                            className="h-9 text-xs ps-9 font-mono"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">{t("responsable.wilayaReq")}</Label>
                        <Select value={newWilaya} onValueChange={setNewWilaya}>
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue placeholder={t("responsable.selectWilaya")} />
                          </SelectTrigger>
                          <SelectContent className="max-h-60">
                            {ALGERIA_WILAYAS.map((w) => (
                              <SelectItem key={w.code} value={w.label} className="text-xs">
                                {w.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">{t("responsable.communeOpt")}</Label>
                        <Input
                          placeholder="Ex: Kouba"
                          value={newCommune}
                          onChange={(e) => setNewCommune(e.target.value)}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">{t("responsable.notesOpt")}</Label>
                      <Textarea
                        placeholder={t("responsable.notesPh")}
                        value={newNotes}
                        onChange={(e) => setNewNotes(e.target.value)}
                        className="text-xs resize-none"
                        rows={2}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full text-xs h-9 gap-2"
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="size-4 animate-spin" />
                          {t("responsable.creatingProspector")}
                        </>
                      ) : (
                        <>
                          <UserPlus className="size-4" />
                          {t("responsable.createProspectorBtn")}
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* ─── TAB 4 : PERFORMANCES DE L'ÉQUIPE ───────────────────────────── */}
        <TabsContent value="perf" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="size-5 text-amber-500" />
                {t("responsable.perfTitle")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("responsable.perfDesc")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-2xl border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-surface-muted/50">
                      <TableHead className="text-xs font-semibold text-start">{t("responsable.colRank")}</TableHead>
                      <TableHead className="text-xs font-semibold text-start">{t("responsable.colCommercial")}</TableHead>
                      <TableHead className="text-xs font-semibold text-center">{t("responsable.colAttributed")}</TableHead>
                      <TableHead className="text-xs font-semibold text-center">{t("responsable.colTrials7d")}</TableHead>
                      <TableHead className="text-xs font-semibold text-center font-bold text-emerald-600">
                        {t("prospector.paidClients")}
                      </TableHead>
                      <TableHead className="text-xs font-semibold text-center">{t("responsable.colConvRate")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamMembers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                          {t("responsable.noPerfTeam")}
                        </TableCell>
                      </TableRow>
                    ) : (
                      [...teamMembers]
                        .sort((a, b) => (b.conversions_count || 0) - (a.conversions_count || 0))
                        .map((m, idx) => {
                          const convRate =
                            m.assigned_count && m.assigned_count > 0
                              ? Math.round(((m.conversions_count || 0) / m.assigned_count) * 100)
                              : 0;

                          return (
                            <TableRow key={m.id} className="hover:bg-surface-muted/30">
                              <TableCell className="font-bold text-xs">
                                {idx === 0 ? t("responsable.rank1") : idx === 1 ? t("responsable.rank2") : idx === 2 ? t("responsable.rank3") : t("responsable.rankN", { n: idx + 1 })}
                              </TableCell>
                              <TableCell>
                                <div className="font-semibold text-xs">{m.full_name}</div>
                                <div className="text-[11px] text-muted-foreground font-mono" dir="ltr">@{m.username}</div>
                              </TableCell>
                              <TableCell className="text-center font-bold text-xs" dir="ltr">{m.assigned_count || 0}</TableCell>
                              <TableCell className="text-center text-xs text-purple-600 font-semibold" dir="ltr">
                                {m.active_trials_count || 0}
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200" dir="ltr">
                                  {m.conversions_count || 0}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center text-xs font-bold text-foreground" dir="ltr">
                                {convRate}%
                              </TableCell>
                            </TableRow>
                          );
                        })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* MODALE D'ATTRIBUTION DES PROSPECTS */}
      <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <UserCheck className="size-4 text-primary" />
              {t("responsable.assignModalTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t("responsable.assignModalDesc", { count: selectedProspectIds.length })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {teamMembers.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="size-4 shrink-0 text-amber-600" />
                  {t("responsable.noTeamWarningTitle")}
                </div>
                <p className="text-amber-700">
                  {t("responsable.noTeamWarningDesc")}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">{t("responsable.teamMemberLabel")}</Label>
                <Select value={targetProspectorForAssign} onValueChange={setTargetProspectorForAssign}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder={t("responsable.selectCommercial")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned" className="text-amber-600 font-semibold">
                      {t("responsable.unassignOption")}
                    </SelectItem>
                    {teamMembers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.full_name} (@{m.username} - {t("responsable.currentCount", { count: m.assigned_count || 0 })})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAssignModalOpen(false)}
              className="text-xs"
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleExecuteAssign}
              disabled={isAssigning || !targetProspectorForAssign}
              className="text-xs gap-1.5"
            >
              {isAssigning ? <RefreshCw className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
              {t("responsable.confirmAssign")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODALE RÉINITIALISATION MOT DE PASSE PROSPECTEUR */}
      <Dialog open={!!resetModalUser} onOpenChange={(open) => !open && setResetModalUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <KeyRound className="size-4 text-amber-500" />
              {t("responsable.resetPassTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t("responsable.resetPassDesc", { name: resetModalUser?.full_name ?? "", username: resetModalUser?.username ?? "" })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("responsable.newPassLabel")}</Label>
              <div className="flex gap-2">
                <Input
                  dir="ltr"
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setResetNewPass(generateSecurePassword())}
                  className="text-xs shrink-0"
                >
                  {t("responsable.generateBtn")}
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setResetModalUser(null)}
              className="text-xs"
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleExecuteResetPass}
              disabled={isResetting || !resetNewPass}
              className="text-xs gap-1.5"
            >
              {isResetting ? <RefreshCw className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODALE ÉDITION INFORMATIONS PROSPECTEUR */}
      <Dialog open={!!editModalUser} onOpenChange={(open) => !open && setEditModalUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <Edit className="size-4 text-primary" />
              {t("responsable.editModalTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t("responsable.editModalDesc", { username: editModalUser?.username ?? "" })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("common.fullName")}</Label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t("common.phone")}</Label>
              <Input
                dir="ltr"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">{t("common.wilaya")}</Label>
                <Select value={editWilaya} onValueChange={setEditWilaya}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder={t("common.wilaya")} />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {ALGERIA_WILAYAS.map((w) => (
                      <SelectItem key={w.code} value={w.label} className="text-xs">
                        {w.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">{t("common.commune")}</Label>
                <Input
                  value={editCommune}
                  onChange={(e) => setEditCommune(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditModalUser(null)}
              className="text-xs"
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveEditMember}
              disabled={isEditing || !editName.trim()}
              className="text-xs gap-1.5"
            >
              {isEditing ? <RefreshCw className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
export default ResponsableDashboardPage;

