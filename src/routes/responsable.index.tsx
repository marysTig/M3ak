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
      toast.error("Erreur de chargement des données.");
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
      toast.error("Veuillez saisir un nombre valide supérieur à 0.");
      return;
    }

    // Prioriser les prospects non répartis (sans assigned_to)
    const unassigned = filteredProspects.filter((p) => !p.assigned_to);
    const assigned   = filteredProspects.filter((p) => !!p.assigned_to);
    const pool       = [...unassigned, ...assigned]; // non-répartis d'abord

    if (qty > pool.length) {
      toast.error(
        `Seulement ${pool.length} commerçant(s) disponible(s) dans la vue actuelle. Ajustez le filtre ou saisissez un nombre inférieur.`
      );
      return;
    }

    const selected = pool.slice(0, qty).map((p) => p.id);
    setSelectedProspectIds(selected);
    toast.success(`${selected.length} commerçant(s) sélectionné(s) automatiquement.`);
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
        toast.error(res.error || "Erreur lors de l'attribution des prospects.");
        return;
      }

      toast.success(
        targetId
          ? `${res.count || selectedProspectIds.length} commerce(s) attribué(s) au prospecteur avec succès.`
          : `${res.count || selectedProspectIds.length} commerce(s) retiré(s) de l'affectation.`
      );

      setSelectedProspectIds([]);
      setAssignModalOpen(false);
      setTargetProspectorForAssign("");
      await loadAllData();
    } catch (err: any) {
      toast.error("Erreur lors de l'attribution : " + err.message);
    } finally {
      setIsAssigning(false);
    }
  };

  // Création d'un nouveau prospecteur rattaché à son équipe
  const handleCreateProspectorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;

    if (!newName.trim() || !newUsername.trim() || !newPassword || !newPhone.trim()) {
      toast.error("Veuillez remplir tous les champs obligatoires.");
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
        toast.error(res.error || "Impossible de créer le prospecteur.");
        return;
      }

      setCreatedSuccess({
        name: newName.trim(),
        username: cleanUsername(newUsername),
        password: newPassword,
      });

      toast.success("Prospecteur ajouté à votre équipe avec succès !");
      loadAllData();

      // Reset
      setNewName("");
      setNewUsername("");
      setNewPhone("");
      setNewCommune("");
      setNewNotes("");
      setNewPassword(generateSecurePassword());
    } catch (err: any) {
      toast.error("Erreur : " + err.message);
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
          ? `Compte de ${member.full_name} réactivé.`
          : `Compte de ${member.full_name} suspendu.`
      );
      setTeamMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: nextStatus } : m))
      );
    } catch (err: any) {
      toast.error("Erreur : " + err.message);
    }
  };

  // Réinitialiser le mot de passe d'un membre de son équipe
  const handleExecuteResetPass = async () => {
    if (!resetModalUser || !resetNewPass) return;
    setIsResetting(true);
    try {
      const res = await resetProspectorPassword(resetModalUser.username, resetNewPass);
      if (res.success) {
        toast.success(`Mot de passe réinitialisé pour @${resetModalUser.username}`);
        setResetModalUser(null);
      } else {
        toast.error("Erreur : " + (res.error || "Échec"));
      }
    } catch (err: any) {
      toast.error("Erreur : " + err.message);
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

      toast.success("Informations du prospecteur mises à jour.");
      setEditModalUser(null);
      loadAllData();
    } catch (err: any) {
      toast.error("Erreur : " + err.message);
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
            Tableau de Bord Responsable
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Gérez votre équipe commerciale, créez des prospecteurs et répartissez vos listes de prospects.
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
            Actualiser
          </Button>
          <Button
            size="sm"
            onClick={() => setActiveTab("new")}
            className="gap-2 text-xs h-9"
          >
            <UserPlus className="size-4" />
            Recruter un prospecteur
          </Button>
        </div>
      </div>

      {/* Cartes KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard
          label="Membres de mon équipe"
          value={teamMembers.length.toString()}
          helperText={`${teamMembers.filter((m) => m.status === "active").length} actifs`}
          icon={Users}
        />
        <StatCard
          label="Prospects confiés"
          value={prospects.length.toString()}
          helperText="Attribués par l'Admin"
          icon={Briefcase}
        />
        <StatCard
          label="Non répartis"
          value={unassignedCount.toString()}
          helperText="À distribuer à l'équipe"
          icon={UserCheck}
        />
        <StatCard
          label="Essais gratuits (7j)"
          value={activeTrialsCount.toString()}
          helperText="En cours de test"
          icon={TrendingUp}
        />
        <StatCard
          label="Clients convertis"
          value={convertedCount.toString()}
          helperText="Validés et payés"
          icon={Trophy}
        />
      </div>

      {/* Navigation par Onglets */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-surface border border-border/80 p-1">
          <TabsTrigger value="prospects" className="gap-2 text-xs">
            <Briefcase className="size-3.5" />
            Mes prospects & Attribution ({prospects.length})
          </TabsTrigger>
          <TabsTrigger value="team" className="gap-2 text-xs">
            <Users className="size-3.5" />
            Mon équipe commerciale ({teamMembers.length})
          </TabsTrigger>
          <TabsTrigger value="new" className="gap-2 text-xs">
            <UserPlus className="size-3.5" />
            Ajouter un prospecteur
          </TabsTrigger>
          <TabsTrigger value="perf" className="gap-2 text-xs">
            <Trophy className="size-3.5" />
            Performances de l'équipe
          </TabsTrigger>
        </TabsList>

        {/* ─── TAB 1 : MES PROSPECTS & ATTRIBUTION ────────────────────────── */}
        <TabsContent value="prospects" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par nom, téléphone, wilaya..."
                value={prospectSearch}
                onChange={(e) => setProspectSearch(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {/* Filtre par prospecteur de l'équipe */}
              <Select value={prospectorFilter} onValueChange={setProspectorFilter}>
                <SelectTrigger className="h-9 text-xs w-48 bg-surface">
                  <SelectValue placeholder="Filtrer par commercial" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les commerces ({prospects.length})</SelectItem>
                  <SelectItem value="unassigned" className="font-semibold text-amber-600">
                    ⏳ Non répartis ({unassignedCount})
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
                  <SelectValue placeholder="Tous statuts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous statuts</SelectItem>
                  <SelectItem value="callback">À rappeler</SelectItem>
                  <SelectItem value="trial">Essai gratuit</SelectItem>
                  <SelectItem value="rejected">Refusé</SelectItem>
                  <SelectItem value="converted">Converti</SelectItem>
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
                <strong className="text-foreground">{filteredProspects.length}</strong> commerçant(s) disponibles dans la vue
                {filteredProspects.filter((p) => !p.assigned_to).length > 0 && (
                  <span className="ml-1 text-amber-600 dark:text-amber-400">
                    (dont <strong>{filteredProspects.filter((p) => !p.assigned_to).length}</strong> non répartis)
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-muted-foreground shrink-0">Sélectionner</span>
              <Input
                type="number"
                min={1}
                max={filteredProspects.length}
                placeholder={`max ${filteredProspects.length}`}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSelectByQuantity()}
                className="h-8 w-24 text-xs text-center font-mono"
              />
              <span className="text-xs text-muted-foreground shrink-0">commerçants</span>
              <Button
                size="sm"
                variant="outline"
                onClick={handleSelectByQuantity}
                disabled={!quantityInput || filteredProspects.length === 0}
                className="h-8 text-xs gap-1.5 shrink-0"
              >
                <CheckCircle2 className="size-3.5" />
                Sélectionner
              </Button>
              {selectedProspectIds.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedProspectIds([])}
                  className="h-8 text-xs text-muted-foreground shrink-0"
                >
                  Tout désélectionner
                </Button>
              )}
            </div>
          </div>

          {/* Action groupée si sélection */}
          {selectedProspectIds.length > 0 && (
            <div className="flex items-center justify-between rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 font-medium text-primary">
                <CheckCircle2 className="size-4" />
                {selectedProspectIds.length} commerce(s) sélectionné(s)
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setAssignModalOpen(true)}
                  className="gap-1.5 text-xs h-8"
                >
                  <UserCheck className="size-3.5" />
                  Distribuer à un membre de l'équipe
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedProspectIds([])}
                  className="text-xs h-8"
                >
                  Désélectionner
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
                  <TableHead className="text-xs font-semibold">Commerce</TableHead>
                  <TableHead className="text-xs font-semibold">Téléphone & Wilaya</TableHead>
                  <TableHead className="text-xs font-semibold">Statut</TableHead>
                  <TableHead className="text-xs font-semibold">Commercial affecté</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-xs text-muted-foreground">
                      Chargement de vos prospects...
                    </TableCell>
                  </TableRow>
                ) : filteredProspects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
                      Aucun prospect trouvé dans cette vue. L'administrateur vous attribuera des listes de prospects.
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
                            {p.category || "Commerce"}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-mono">{p.phone}</div>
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
                            {PROSPECT_STATUS_LABELS[p.status] || p.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          {assignedMember ? (
                            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                              <UserCheck className="size-3 text-primary shrink-0" />
                              <span>{assignedMember.full_name}</span>
                              <span className="text-[11px] text-muted-foreground font-mono">
                                (@{assignedMember.username})
                              </span>
                            </div>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-amber-700 border-amber-300 bg-amber-50">
                              Non réparti
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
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
                            Affecter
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
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-bold text-sm text-foreground">Membres de votre équipe commerciale</h3>
              <p className="text-xs text-muted-foreground">
                Consultez, modifiez et suivez les prospecteurs que vous encadrez.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setActiveTab("new")}
              className="gap-2 text-xs h-9"
            >
              <UserPlus className="size-4" />
              Nouveau prospecteur
            </Button>
          </div>

          <div className="rounded-2xl border border-border/80 bg-surface shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-surface-muted/50">
                  <TableHead className="text-xs font-semibold">Prospecteur</TableHead>
                  <TableHead className="text-xs font-semibold">Contact & Wilaya</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Prospects affectés</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Essais 7j</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Clients convertis</TableHead>
                  <TableHead className="text-xs font-semibold">Statut</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                      Chargement de votre équipe...
                    </TableCell>
                  </TableRow>
                ) : teamMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                      Vous n'avez pas encore de prospecteur dans votre équipe. Cliquez sur « Nouveau prospecteur » pour ajouter votre premier membre.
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
                            <div className="text-[11px] text-muted-foreground font-mono">@{member.username}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-mono">{member.phone || "—"}</div>
                        <div className="text-muted-foreground text-[11px]">
                          {member.wilaya || "Algérie"} {member.commune ? `(${member.commune})` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-bold text-xs">
                        {member.assigned_count || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                          {member.active_trials_count || 0}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                          {member.conversions_count || 0}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={member.status} />
                      </TableCell>
                      <TableCell className="text-right">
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
                            title="Modifier les informations"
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
                            title="Réinitialiser le mot de passe"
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
                            title={member.status === "active" ? "Suspendre l'accès" : "Réactiver le compte"}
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
                    <h3 className="font-bold text-sm">Prospecteur créé et rattaché à votre équipe !</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Transmettez ces identifiants à votre commercial pour qu'il commence à prospecter.
                    </p>
                  </div>
                </div>

                <div className="bg-surface rounded-xl p-4 border border-border/80 space-y-2.5 font-mono text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-border/60">
                    <span className="text-muted-foreground">Nom complet :</span>
                    <span className="font-bold text-foreground">{createdSuccess.name}</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-border/60">
                    <span className="text-muted-foreground">Nom d'utilisateur :</span>
                    <span className="font-bold text-primary">@{createdSuccess.username}</span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-muted-foreground">Mot de passe :</span>
                    <span className="font-bold text-foreground bg-surface-muted px-2 py-0.5 rounded">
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
                      toast.success("Identifiants copiés dans le presse-papier !");
                    }}
                  >
                    <Copy className="size-3.5" />
                    Copier les identifiants
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => setCreatedSuccess(null)}
                  >
                    Créer un autre compte
                  </Button>
                </div>
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <UserPlus className="size-5 text-primary" />
                    Recruter un nouveau prospecteur dans votre équipe
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Créez les identifiants d'accès directs (username et mot de passe, aucun email requis). Vous serez automatiquement enregistré comme son responsable recruteur.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateProspectorSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Nom et prénom *</Label>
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
                        <Label className="text-xs font-semibold">Nom d'utilisateur (Username) *</Label>
                        <div className="relative">
                          <span className="absolute left-3 top-2.5 text-xs text-muted-foreground">@</span>
                          <Input
                            placeholder="bilal_madani"
                            value={newUsername}
                            onChange={(e) => setNewUsername(cleanUsername(e.target.value))}
                            className="h-9 text-xs pl-7 font-mono"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs font-semibold">Mot de passe *</Label>
                          <button
                            type="button"
                            onClick={() => setNewPassword(generateSecurePassword())}
                            className="text-[11px] text-primary hover:underline font-medium"
                          >
                            Générer
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                          <Input
                            type="text"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="h-9 text-xs pl-9 font-mono"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Téléphone *</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                          <Input
                            placeholder="0550 12 34 56"
                            value={newPhone}
                            onChange={(e) => setNewPhone(e.target.value)}
                            className="h-9 text-xs pl-9 font-mono"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Wilaya *</Label>
                        <Select value={newWilaya} onValueChange={setNewWilaya}>
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue placeholder="Sélectionner la wilaya" />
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
                        <Label className="text-xs font-semibold">Commune (Optionnel)</Label>
                        <Input
                          placeholder="Ex: Kouba"
                          value={newCommune}
                          onChange={(e) => setNewCommune(e.target.value)}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Notes & Secteur (Optionnel)</Label>
                      <Textarea
                        placeholder="Objectifs, zone de prospection ou remarques..."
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
                          Création du prospecteur...
                        </>
                      ) : (
                        <>
                          <UserPlus className="size-4" />
                          Créer le compte prospecteur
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
                Classement & Résultats de votre équipe
              </CardTitle>
              <CardDescription className="text-xs">
                Suivez la performance commerciale et les conversions générées par chaque membre.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-2xl border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-surface-muted/50">
                      <TableHead className="text-xs font-semibold">Rang</TableHead>
                      <TableHead className="text-xs font-semibold">Commercial</TableHead>
                      <TableHead className="text-xs font-semibold text-center">Prospects attribués</TableHead>
                      <TableHead className="text-xs font-semibold text-center">Essais 7j</TableHead>
                      <TableHead className="text-xs font-semibold text-center font-bold text-emerald-600">
                        Clients payés
                      </TableHead>
                      <TableHead className="text-xs font-semibold text-center">Taux de conversion</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamMembers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                          Aucun prospecteur dans l'équipe pour le moment.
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
                                {idx === 0 ? "🥇 1er" : idx === 1 ? "🥈 2ème" : idx === 2 ? "🥉 3ème" : `${idx + 1}ème`}
                              </TableCell>
                              <TableCell>
                                <div className="font-semibold text-xs">{m.full_name}</div>
                                <div className="text-[11px] text-muted-foreground font-mono">@{m.username}</div>
                              </TableCell>
                              <TableCell className="text-center font-bold text-xs">{m.assigned_count || 0}</TableCell>
                              <TableCell className="text-center text-xs text-purple-600 font-semibold">
                                {m.active_trials_count || 0}
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                                  {m.conversions_count || 0}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center text-xs font-bold text-foreground">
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
              Distribuer les prospects sélectionnés
            </DialogTitle>
            <DialogDescription className="text-xs">
              Attribuez <strong>{selectedProspectIds.length}</strong> commerce(s) à un membre de votre équipe.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {teamMembers.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="size-4 shrink-0 text-amber-600" />
                  Aucun prospecteur dans votre équipe
                </div>
                <p className="text-amber-700">
                  Vous devez d'abord créer un prospecteur dans l'onglet « Nouveau prospecteur » avant de pouvoir lui attribuer des commerces.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Membre de l'équipe</Label>
                <Select value={targetProspectorForAssign} onValueChange={setTargetProspectorForAssign}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Sélectionner un commercial" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned" className="text-amber-600 font-semibold">
                      Désassigner (Remettre en non réparti)
                    </SelectItem>
                    {teamMembers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.full_name} (@{m.username} - {m.assigned_count || 0} actuels)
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
              Annuler
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleExecuteAssign}
              disabled={isAssigning || !targetProspectorForAssign}
              className="text-xs gap-1.5"
            >
              {isAssigning ? <RefreshCw className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
              Confirmer l'affectation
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
              Réinitialiser le mot de passe
            </DialogTitle>
            <DialogDescription className="text-xs">
              Nouveau mot de passe pour <strong>{resetModalUser?.full_name}</strong> (@{resetModalUser?.username}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Nouveau mot de passe</Label>
              <div className="flex gap-2">
                <Input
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
                  Générer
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
              Annuler
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleExecuteResetPass}
              disabled={isResetting || !resetNewPass}
              className="text-xs gap-1.5"
            >
              {isResetting ? <RefreshCw className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
              Enregistrer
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
              Modifier les informations du prospecteur
            </DialogTitle>
            <DialogDescription className="text-xs">
              Mettez à jour les coordonnées de <strong>@{editModalUser?.username}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Nom complet</Label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Téléphone</Label>
              <Input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Wilaya</Label>
                <Select value={editWilaya} onValueChange={setEditWilaya}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Wilaya" />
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
                <Label className="text-xs font-semibold">Commune</Label>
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
              Annuler
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveEditMember}
              disabled={isEditing || !editName.trim()}
              className="text-xs gap-1.5"
            >
              {isEditing ? <RefreshCw className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
export default ResponsableDashboardPage;

