import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Copy,
  Eye,
  FileSpreadsheet,
  KeyRound,
  Lock,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Trophy,
  UploadCloud,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { DragEvent, ChangeEvent } from "react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ALGERIA_WILAYAS } from "@/lib/constants/algeria-wilayas";
import {
  createResponsable,
  deleteResponsable,
  getResponsables,
  getResponsableTeam,
} from "@/lib/db/responsables";
import { resetProspectorPassword, updateProspectorStatus } from "@/lib/db/prospectors";
import { importAndAssignExcelProspects } from "@/lib/db/prospects";
import type { ExcelParseResult } from "@/lib/excel-parser";
import { parseProspectsExcelFile } from "@/lib/excel-parser";
import type { Prospector, Responsable } from "@/lib/types/prospection";

export const Route = createFileRoute("/admin/responsables")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      tab: (search.tab as string) || "all",
      responsableId: (search.responsableId as string) || undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Responsables & Équipes — M3ak Admin" },
      { name: "description", content: "Gestion hiérarchique des responsables et suivi des équipes commerciales." },
    ],
  }),
  component: ResponsablesManagementPage,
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

function ResponsablesManagementPage() {
  const navigate = useNavigate({ from: "/admin/responsables" });
  const { tab, responsableId } = Route.useSearch();

  const [responsables, setResponsables] = useState<Responsable[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Équipes par responsable
  const [selectedRespForTeam, setSelectedRespForTeam] = useState<string | null>(responsableId || null);
  const [teamMembers, setTeamMembers] = useState<Prospector[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);

  // Formulaire de création de responsable
  const [newFullName, setNewFullName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newWilaya, setNewWilaya] = useState("16 - Alger");
  const [newCommune, setNewCommune] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdSuccess, setCreatedSuccess] = useState<{
    username: string;
    password: string;
    fullName: string;
  } | null>(null);

  // Modal de réinitialisation de mot de passe
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [targetResp, setTargetResp] = useState<Responsable | null>(null);
  const [newGeneratedPass, setNewGeneratedPass] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  // Modal de suppression de responsable
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [respToDelete, setRespToDelete] = useState<Responsable | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ─── Workflow Import & Attribution Excel ───────────────────────────────
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [parseResult, setParseResult] = useState<ExcelParseResult | null>(null);
  const [parsing, setParsing] = useState(false);
  const [excelStep, setExcelStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [targetImportResponsableId, setTargetImportResponsableId] = useState<string>("");
  const [committingImport, setCommittingImport] = useState(false);
  const [importReport, setImportReport] = useState<{
    inserted: number;
    duplicates: number;
    rejected: number;
  } | null>(null);

  const fetchResponsables = async () => {
    setLoading(true);
    try {
      const data = await getResponsables();
      setResponsables(data);
      if (!selectedRespForTeam && data.length > 0) {
        setSelectedRespForTeam(data[0].id);
      }
    } catch (err) {
      console.error(err);
      toast.error("Erreur de chargement des responsables");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResponsables();
  }, []);

  // Charger les membres de l'équipe sélectionnée
  useEffect(() => {
    if (!selectedRespForTeam) return;
    setLoadingTeam(true);
    getResponsableTeam(selectedRespForTeam)
      .then((members) => {
        setTeamMembers(members);
      })
      .catch((err) => {
        console.error(err);
        setTeamMembers([]);
      })
      .finally(() => {
        setLoadingTeam(false);
      });
  }, [selectedRespForTeam]);

  // Synchroniser le state avec les changements d'URL
  const handleTabChange = (newTab: string) => {
    navigate({
      search: (prev) => ({ ...prev, tab: newTab }),
    });
  };

  // ─── Gestionnaires du workflow Excel ──────────────────────────────────
  const processExcelFile = async (file: File) => {
    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      toast.error("Format invalide. Veuillez importer un fichier Excel (.xlsx ou .xls).");
      return;
    }
    setExcelFile(file);
    setParsing(true);
    try {
      const result = await parseProspectsExcelFile(file);
      setParseResult(result);
      setExcelStep(2);
    } catch (err: any) {
      toast.error(`Erreur de lecture du fichier Excel : ${err?.message}`);
    } finally {
      setParsing(false);
    }
  };

  const handleFileDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) processExcelFile(files[0]);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) processExcelFile(e.target.files[0]);
  };

  const handleCommitExcelImport = async () => {
    if (!parseResult || parseResult.validRows.length === 0) return;
    setCommittingImport(true);
    try {
      const res = await importAndAssignExcelProspects({
        filename: parseResult.filename,
        assigned_to: null,
        manager_id: targetImportResponsableId && targetImportResponsableId !== "none" ? targetImportResponsableId : null,
        rows: parseResult.validRows.map((r) => ({
          business_name: r.business_name,
          wilaya: r.wilaya,
          commune: r.commune,
          phone: r.phone,
          category: r.category,
          status: r.status,
          finale: r.finale,
        })),
      });

      setImportReport({
        inserted: res.insertedCount,
        duplicates: res.duplicateCount,
        rejected: res.rejectedCount + parseResult.invalidRows.length,
      });
      setExcelStep(5);
      fetchResponsables();
    } catch (err: any) {
      toast.error(`Erreur lors de l'enregistrement : ${err?.message}`);
    } finally {
      setCommittingImport(false);
    }
  };

  const resetExcelWorkflow = () => {
    setExcelStep(1);
    setExcelFile(null);
    setParseResult(null);
    setImportReport(null);
    setTargetImportResponsableId("");
  };

  // Filtrage des responsables
  const filteredResponsables = useMemo(() => {
    if (!searchQuery.trim()) return responsables;
    const q = searchQuery.toLowerCase();
    return responsables.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        r.username.toLowerCase().includes(q) ||
        (r.phone && r.phone.includes(q)) ||
        (r.wilaya && r.wilaya.toLowerCase().includes(q))
    );
  }, [responsables, searchQuery]);

  // Création d'un responsable
  const handleCreateResponsable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim() || !newUsername.trim() || !newPassword || !newPhone.trim()) {
      toast.error("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createResponsable({
        full_name: newFullName.trim(),
        username: newUsername.trim(),
        password: newPassword,
        phone: newPhone.trim(),
        wilaya: newWilaya,
        commune: newCommune.trim() || undefined,
        notes: newNotes.trim() || undefined,
      });

      if (!res.success) {
        toast.error(res.error || "Échec de création du responsable");
        return;
      }

      setCreatedSuccess({
        fullName: newFullName.trim(),
        username: cleanUsername(newUsername),
        password: newPassword,
      });

      toast.success("Responsable créé avec succès !");
      fetchResponsables();

      // Réinitialiser le formulaire
      setNewFullName("");
      setNewUsername("");
      setNewPassword("");
      setNewPhone("");
      setNewCommune("");
      setNewNotes("");
    } catch (err: any) {
      toast.error(err?.message || "Erreur lors de la création.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle statut actif / suspendu
  const handleToggleStatus = async (resp: Responsable) => {
    const newStatus = resp.status === "active" ? "suspended" : "active";
    try {
      await updateProspectorStatus(resp.id, newStatus);
      toast.success(
        newStatus === "active"
          ? `Compte de ${resp.full_name} réactivé.`
          : `Compte de ${resp.full_name} suspendu.`
      );
      setResponsables((prev) =>
        prev.map((r) => (r.id === resp.id ? { ...r, status: newStatus } : r))
      );
    } catch (err: any) {
      toast.error("Erreur lors du changement de statut : " + err.message);
    }
  };

  // Réinitialiser le mot de passe
  const handleResetPassword = async () => {
    if (!targetResp || !newGeneratedPass) return;
    setIsResetting(true);
    try {
      const res = await resetProspectorPassword(targetResp.username, newGeneratedPass);
      if (res.success) {
        toast.success(`Mot de passe réinitialisé pour @${targetResp.username}`);
        setResetModalOpen(false);
      } else {
        toast.error("Erreur : " + (res.error || "Échec"));
      }
    } catch (err: any) {
      toast.error("Erreur : " + err.message);
    } finally {
      setIsResetting(false);
    }
  };

  // Suppression d'un responsable
  const handleDeleteResponsable = async () => {
    if (!respToDelete) return;
    setIsDeleting(true);
    try {
      const res = await deleteResponsable(respToDelete.id);
      if (res.success) {
        toast.success(`Le responsable ${respToDelete.full_name} a été supprimé.`);
        setDeleteModalOpen(false);
        setRespToDelete(null);
        if (selectedRespForTeam === respToDelete.id) {
          setSelectedRespForTeam(null);
        }
        await fetchResponsables();
      } else {
        toast.error(res.error || "Impossible de supprimer ce responsable.");
      }
    } catch (err: any) {
      toast.error("Erreur lors de la suppression : " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  // Données statistiques pour le graphique de suivi
  const chartData = useMemo(() => {
    return responsables.map((r) => ({
      name: r.full_name.split(" ")[0] || r.username,
      Prospecteurs: r.team_count || 0,
      Prospects: r.assigned_prospects_count || 0,
      Conversions: r.conversions_count || 0,
    }));
  }, [responsables]);

  const totalTeamMembers = useMemo(
    () => responsables.reduce((sum, r) => sum + (r.team_count || 0), 0),
    [responsables]
  );
  const totalAssignedProspects = useMemo(
    () => responsables.reduce((sum, r) => sum + (r.assigned_prospects_count || 0), 0),
    [responsables]
  );
  const totalConversions = useMemo(
    () => responsables.reduce((sum, r) => sum + (r.conversions_count || 0), 0),
    [responsables]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Responsables & Équipes Commerciales"
        description="Organisation hiérarchique de la prospection : créez des responsables, suivez leurs équipes et attribuez les listes."
        actions={
          <Button
            size="sm"
            onClick={() => handleTabChange("new")}
            className="gap-2 text-xs"
          >
            <UserPlus className="size-4" />
            Nouveau responsable
          </Button>
        }
      />

      {/* Cartes KPI globales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Responsables d'équipe"
          value={responsables.length.toString()}
          helperText={`${responsables.filter((r) => r.status === "active").length} actifs`}
          icon={UserCheck}
        />
        <StatCard
          label="Prospecteurs encadrés"
          value={totalTeamMembers.toString()}
          helperText="Membres au total"
          icon={Users}
        />
        <StatCard
          label="Prospects sous gestion"
          value={totalAssignedProspects.toString()}
          helperText="Distribués aux équipes"
          icon={Briefcase}
        />
        <StatCard
          label="Total conversions"
          value={totalConversions.toString()}
          helperText="Clients convertis"
          icon={TrendingUp}
        />
      </div>

      {/* Navigation par Onglets */}
      <Tabs value={tab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="bg-surface border border-border/80 p-1">
          <TabsTrigger value="all" className="gap-2 text-xs">
            <UserCheck className="size-3.5" />
            Tous les responsables ({responsables.length})
          </TabsTrigger>
          <TabsTrigger value="new" className="gap-2 text-xs">
            <UserPlus className="size-3.5" />
            Ajouter un responsable
          </TabsTrigger>
          <TabsTrigger value="teams" className="gap-2 text-xs">
            <Users className="size-3.5" />
            Équipes commerciales
          </TabsTrigger>
          <TabsTrigger value="tracking" className="gap-2 text-xs">
            <TrendingUp className="size-3.5" />
            Suivi des équipes
          </TabsTrigger>
          <TabsTrigger value="import" className="gap-2 text-xs">
            <FileSpreadsheet className="size-3.5" />
            Importer des listes
          </TabsTrigger>
        </TabsList>

        {/* ─── Onglet 1 : Tous les responsables ───────────────────────────── */}
        <TabsContent value="all" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher un responsable..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchResponsables}
              disabled={loading}
              className="gap-2 text-xs h-9 shrink-0"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              Actualiser
            </Button>
          </div>

          <div className="rounded-2xl border border-border/80 bg-surface shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-surface-muted/50">
                  <TableHead className="text-xs font-semibold">Responsable</TableHead>
                  <TableHead className="text-xs font-semibold">Contact & Wilaya</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Équipe</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Prospects confiés</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Essais actifs</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Conversions</TableHead>
                  <TableHead className="text-xs font-semibold">Statut</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-muted-foreground text-xs">
                      Chargement des responsables...
                    </TableCell>
                  </TableRow>
                ) : filteredResponsables.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground text-xs">
                      Aucun responsable trouvé. Cliquez sur « Ajouter un responsable » pour créer le premier compte.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredResponsables.map((resp) => {
                    const initials = resp.full_name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .substring(0, 2)
                      .toUpperCase() || "RE";

                    return (
                      <TableRow key={resp.id} className="hover:bg-surface-muted/30 transition-colors">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9 border border-primary/20">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                                {resp.full_name}
                                <Badge variant="secondary" className="text-[10px] py-0 px-1.5 bg-primary/10 text-primary border-primary/20">
                                  Responsable
                                </Badge>
                              </div>
                              <div className="text-xs text-muted-foreground font-mono">
                                @{resp.username}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs space-y-0.5">
                            {resp.phone && (
                              <div className="flex items-center gap-1.5 text-foreground font-mono">
                                <Phone className="size-3 text-muted-foreground" />
                                {resp.phone}
                              </div>
                            )}
                            {resp.wilaya && (
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <MapPin className="size-3 text-muted-foreground" />
                                {resp.wilaya}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRespForTeam(resp.id);
                              handleTabChange("teams");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                          >
                            <Users className="size-3" />
                            {resp.team_count || 0} commercial(aux)
                          </button>
                        </TableCell>
                        <TableCell className="text-center font-bold text-xs text-foreground">
                          {resp.assigned_prospects_count || 0}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                            {resp.active_trials_count || 0}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                            {resp.conversions_count || 0}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={resp.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs text-primary gap-1"
                              onClick={() => {
                                setSelectedRespForTeam(resp.id);
                                handleTabChange("teams");
                              }}
                              title="Voir son équipe"
                            >
                              <Eye className="size-3.5" />
                              <span className="hidden sm:inline">Équipe</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs text-amber-700 hover:text-amber-800 gap-1"
                              onClick={() => {
                                setTargetResp(resp);
                                setNewGeneratedPass(generateSecurePassword());
                                setResetModalOpen(true);
                              }}
                              title="Réinitialiser le mot de passe"
                            >
                              <KeyRound className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`h-8 text-xs gap-1 ${
                                resp.status === "active"
                                  ? "text-rose-600 hover:text-rose-700"
                                  : "text-emerald-600 hover:text-emerald-700"
                              }`}
                              onClick={() => handleToggleStatus(resp)}
                              title={resp.status === "active" ? "Suspendre le compte" : "Activer le compte"}
                            >
                              {resp.status === "active" ? <UserX className="size-3.5" /> : <UserCheck className="size-3.5" />}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 gap-1"
                              onClick={() => {
                                setRespToDelete(resp);
                                setDeleteModalOpen(true);
                              }}
                              title="Supprimer ce responsable"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* ─── Onglet 2 : Ajouter un responsable ──────────────────────────── */}
        <TabsContent value="new" className="space-y-4">
          <div className="max-w-2xl mx-auto">
            {createdSuccess ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-4">
                <div className="flex items-center gap-3 text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="size-6 shrink-0" />
                  <div>
                    <h3 className="font-bold text-sm">Compte Responsable créé avec succès !</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Transmettez ces identifiants au nouveau responsable pour sa première connexion.
                    </p>
                  </div>
                </div>

                <div className="bg-surface rounded-xl p-4 border border-border/80 space-y-2.5 font-mono text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-border/60">
                    <span className="text-muted-foreground">Nom complet :</span>
                    <span className="font-bold text-foreground">{createdSuccess.fullName}</span>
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
                    Créer un autre responsable
                  </Button>
                </div>
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShieldCheck className="size-5 text-primary" />
                    Créer un nouveau compte Responsable
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Le responsable aura accès à son propre espace pour gérer sa propre équipe commerciale, créer des prospecteurs et distribuer les listes confiées.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateResponsable} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Nom et prénom *</Label>
                        <Input
                          placeholder="Ex: Karim Benali"
                          value={newFullName}
                          onChange={(e) => {
                            setNewFullName(e.target.value);
                            if (!newUsername) {
                              setNewUsername(cleanUsername(e.target.value));
                            }
                          }}
                          className="h-9 text-xs"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Nom d'utilisateur *</Label>
                        <div className="relative">
                          <span className="absolute left-3 top-2.5 text-xs text-muted-foreground">@</span>
                          <Input
                            placeholder="karim_manager"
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
                            placeholder="Au moins 6 caractères"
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
                          placeholder="Ex: Bab El Oued"
                          value={newCommune}
                          onChange={(e) => setNewCommune(e.target.value)}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Notes & Instructions (Optionnel)</Label>
                      <Textarea
                        placeholder="Notes internes, objectifs ou secteur commercial..."
                        value={newNotes}
                        onChange={(e) => setNewNotes(e.target.value)}
                        className="text-xs resize-none"
                        rows={3}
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
                          Création en cours...
                        </>
                      ) : (
                        <>
                          <UserPlus className="size-4" />
                          Créer le compte Responsable
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* ─── Onglet 3 : Équipes commerciales ────────────────────────────── */}
        <TabsContent value="teams" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Liste latérale des responsables */}
            <div className="lg:col-span-1 space-y-2">
              <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Choisir un Responsable
              </Label>
              <div className="space-y-1.5">
                {responsables.map((r) => {
                  const isSelected = selectedRespForTeam === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRespForTeam(r.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        isSelected
                          ? "bg-primary/10 border-primary text-primary font-semibold shadow-xs"
                          : "bg-surface hover:bg-surface-muted border-border/80 text-foreground"
                      }`}
                    >
                      <div className="text-sm font-semibold">{r.full_name}</div>
                      <div className="text-xs text-muted-foreground flex justify-between items-center mt-1">
                        <span>@{r.username}</span>
                        <Badge variant="secondary" className="text-[10px]">
                          {r.team_count || 0} membres
                        </Badge>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vue détaillée de l'équipe sélectionnée */}
            <div className="lg:col-span-3 space-y-4">
              {selectedRespForTeam ? (
                <>
                  <div className="rounded-2xl border border-border/80 bg-surface p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                        <Users className="size-4 text-primary" />
                        Équipe commerciale de{" "}
                        {responsables.find((r) => r.id === selectedRespForTeam)?.full_name || "ce responsable"}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Tous les prospecteurs recrutés et encadrés par ce responsable.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {teamMembers.length} prospecteur(s) dans l'équipe
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 gap-1.5 h-8"
                        onClick={() => {
                          const current = responsables.find((r) => r.id === selectedRespForTeam);
                          if (current) {
                            setRespToDelete(current);
                            setDeleteModalOpen(true);
                          }
                        }}
                      >
                        <Trash2 className="size-3.5" />
                        Supprimer ce responsable
                      </Button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border/80 bg-surface shadow-xs overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-surface-muted/50">
                          <TableHead className="text-xs font-semibold">Prospecteur</TableHead>
                          <TableHead className="text-xs font-semibold">Contact & Wilaya</TableHead>
                          <TableHead className="text-xs font-semibold text-center">Prospects attribués</TableHead>
                          <TableHead className="text-xs font-semibold text-center">Essais actifs</TableHead>
                          <TableHead className="text-xs font-semibold text-center">Clients convertis</TableHead>
                          <TableHead className="text-xs font-semibold">Statut</TableHead>
                          <TableHead className="text-xs font-semibold">Recruté le</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {loadingTeam ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                              Chargement de l'équipe...
                            </TableCell>
                          </TableRow>
                        ) : teamMembers.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-10 text-xs text-muted-foreground">
                              Ce responsable n'a pas encore recruté de prospecteur dans son équipe.
                            </TableCell>
                          </TableRow>
                        ) : (
                          teamMembers.map((member) => (
                            <TableRow key={member.id} className="hover:bg-surface-muted/30">
                              <TableCell>
                                <div className="font-semibold text-xs text-foreground">
                                  {member.full_name}
                                </div>
                                <div className="text-[11px] text-muted-foreground font-mono">
                                  @{member.username}
                                </div>
                              </TableCell>
                              <TableCell className="text-xs">
                                <div>{member.phone || "—"}</div>
                                <div className="text-muted-foreground text-[11px]">{member.wilaya || "—"}</div>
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
                              <TableCell className="text-xs text-muted-foreground">
                                {new Date(member.created_at).toLocaleDateString("fr-FR")}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground text-xs">
                  Veuillez sélectionner un responsable pour voir son équipe.
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ─── Onglet 4 : Suivi des équipes ───────────────────────────────── */}
        <TabsContent value="tracking" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="size-4 text-amber-500" />
                Performances comparées des équipes commerciales
              </CardTitle>
              <CardDescription className="text-xs">
                Nombre de prospecteurs, de commerces attribués et de conversions par responsable.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {chartData.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  Aucune donnée disponible pour le graphique.
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="Prospecteurs" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Prospects" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Conversions" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Onglet Import Excel ───────────────────────────────────────── */}
        <TabsContent value="import" className="space-y-6">
          <div className="rounded-2xl border border-border/80 bg-surface/70 p-6 shadow-sm backdrop-blur-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <FileSpreadsheet className="size-5 text-emerald-500" />
                  Importer une liste de commerces pour un Responsable
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Workflow en 5 étapes : importez un fichier Excel et attribuez la liste directement à un responsable.
                </p>
              </div>
              {excelStep > 1 && (
                <Button variant="ghost" size="sm" onClick={resetExcelWorkflow}>
                  Réinitialiser
                </Button>
              )}
            </div>

            {/* Stepper visuel */}
            <div className="flex items-center justify-between max-w-3xl text-xs font-medium border-b border-border/60 pb-4 overflow-x-auto">
              <span className={`flex items-center gap-1.5 shrink-0 ${excelStep >= 1 ? "text-primary font-bold" : "text-muted-foreground"}`}>
                <span className="flex size-5 items-center justify-center rounded-full border border-current text-[11px]">1</span>
                Importation
              </span>
              <ChevronRight className="size-4 text-muted-foreground shrink-0" />
              <span className={`flex items-center gap-1.5 shrink-0 ${excelStep >= 2 ? "text-primary font-bold" : "text-muted-foreground"}`}>
                <span className="flex size-5 items-center justify-center rounded-full border border-current text-[11px]">2</span>
                Prévisualisation
              </span>
              <ChevronRight className="size-4 text-muted-foreground shrink-0" />
              <span className={`flex items-center gap-1.5 shrink-0 ${excelStep >= 3 ? "text-primary font-bold" : "text-muted-foreground"}`}>
                <span className="flex size-5 items-center justify-center rounded-full border border-current text-[11px]">3</span>
                Vérification
              </span>
              <ChevronRight className="size-4 text-muted-foreground shrink-0" />
              <span className={`flex items-center gap-1.5 shrink-0 ${excelStep >= 4 ? "text-primary font-bold" : "text-muted-foreground"}`}>
                <span className="flex size-5 items-center justify-center rounded-full border border-current text-[11px]">4</span>
                Attribution
              </span>
              <ChevronRight className="size-4 text-muted-foreground shrink-0" />
              <span className={`flex items-center gap-1.5 shrink-0 ${excelStep >= 5 ? "text-emerald-500 font-bold" : "text-muted-foreground"}`}>
                <span className="flex size-5 items-center justify-center rounded-full border border-current text-[11px]">5</span>
                Validation
              </span>
            </div>

            {/* ÉTAPE 1 : Drag & Drop */}
            {excelStep === 1 && (
              <div className="space-y-4 max-w-2xl">
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleFileDrop}
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer ${
                    isDragging ? "border-primary bg-primary/10" : "border-border/80 hover:border-primary/60 bg-surface/50"
                  }`}
                  onClick={() => document.getElementById("excel-upload-responsable")?.click()}
                >
                  <input
                    id="excel-upload-responsable"
                    type="file"
                    accept=".xlsx, .xls"
                    className="hidden"
                    onChange={handleFileInputChange}
                  />
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 mb-3">
                    <UploadCloud className="size-8" />
                  </div>
                  <h4 className="font-semibold text-foreground text-sm">
                    Glissez-déposez votre fichier Excel ici
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    ou cliquez pour sélectionner un fichier <strong>.xlsx</strong> sur votre ordinateur
                  </p>
                  <div className="mt-4 rounded-xl border border-border/60 bg-surface p-3 text-[11px] text-muted-foreground text-left space-y-1">
                    <div className="font-semibold text-foreground">Colonnes Excel reconnues :</div>
                    <div>1. Nom du prospect | 2. Wilaya | 3. Commune | 4. Téléphone | 5. Activité</div>
                    <div className="text-[10px]">(Statut et Finale initialisés automatiquement si non spécifiés)</div>
                  </div>
                </div>
                {parsing && (
                  <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                    <RefreshCw className="size-4 animate-spin text-primary" />
                    Lecture et analyse du fichier Excel en cours...
                  </div>
                )}
              </div>
            )}

            {/* ÉTAPE 2 : Prévisualisation */}
            {excelStep === 2 && parseResult && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-sm">
                      Fichier analysé : <strong>{parseResult.filename}</strong>
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {parseResult.totalRows} ligne(s) détectée(s) — {parseResult.validRows.length} valide(s), {parseResult.invalidRows.length} avec erreurs
                    </p>
                  </div>
                  <Button size="sm" onClick={() => setExcelStep(3)} className="gap-1.5">
                    Passer à la vérification
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
                <div className="rounded-xl border border-border/80 p-4 max-h-72 overflow-y-auto text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border/60 text-muted-foreground">
                        <th className="py-1.5 pr-3 font-semibold">#</th>
                        <th className="py-1.5 pr-3 font-semibold">Nom du commerce</th>
                        <th className="py-1.5 pr-3 font-semibold">Wilaya</th>
                        <th className="py-1.5 pr-3 font-semibold">Commune</th>
                        <th className="py-1.5 font-semibold">Téléphone</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parseResult.validRows.slice(0, 20).map((r, i) => (
                        <tr key={i} className="border-b border-border/40">
                          <td className="py-1 pr-3 text-muted-foreground">{r.index}</td>
                          <td className="py-1 pr-3 font-medium">{r.business_name}</td>
                          <td className="py-1 pr-3">{r.wilaya}</td>
                          <td className="py-1 pr-3">{r.commune}</td>
                          <td className="py-1 font-mono">{r.phone}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {parseResult.validRows.length > 20 && (
                    <p className="text-[11px] text-muted-foreground mt-2 text-center">
                      … et {parseResult.validRows.length - 20} autres lignes valides
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ÉTAPE 3 : Vérification */}
            {excelStep === 3 && parseResult && (
              <div className="space-y-6 max-w-3xl">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                    <div className="text-2xl font-bold text-emerald-600">{parseResult.validRows.length}</div>
                    <div className="text-xs text-muted-foreground">Lignes prêtes</div>
                  </div>
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                    <div className="text-2xl font-bold text-amber-500">{parseResult.duplicateCount}</div>
                    <div className="text-xs text-muted-foreground">Doublons téléphoniques</div>
                  </div>
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                    <div className="text-2xl font-bold text-rose-500">{parseResult.invalidRows.length}</div>
                    <div className="text-xs text-muted-foreground">Lignes incomplètes</div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <Button variant="outline" size="sm" onClick={() => setExcelStep(2)}>
                    Retour à la prévisualisation
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setExcelStep(4)}
                    disabled={parseResult.validRows.length === 0}
                    className="gap-1.5"
                  >
                    Continuer vers l'attribution
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* ÉTAPE 4 : Attribution au responsable */}
            {excelStep === 4 && parseResult && (
              <div className="space-y-6 max-w-xl">
                <div>
                  <h4 className="font-semibold text-sm mb-1">Attribuer la liste à un Responsable</h4>
                  <p className="text-xs text-muted-foreground mb-4">
                    Sélectionnez le responsable qui recevra ces {parseResult.validRows.length} commerces dans sa liste de gestion.
                    Laissez vide pour importer sans attribution.
                  </p>
                  <Select value={targetImportResponsableId} onValueChange={setTargetImportResponsableId}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Choisir un responsable (optionnel)..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none" className="text-muted-foreground italic">
                        — Aucun responsable (liste non attribuée) —
                      </SelectItem>
                      {responsables.map((r) => (
                        <SelectItem key={r.id} value={r.id} className="font-semibold text-primary">
                          ★ {r.full_name} (@{r.username})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-xl border border-border p-4 bg-surface/50 text-xs text-muted-foreground space-y-1">
                  <div>• Fichier source : <strong>{parseResult.filename}</strong></div>
                  <div>• Commerces à importer : <strong>{parseResult.validRows.length}</strong></div>
                  <div>• Date d'attribution : <strong>{new Date().toLocaleDateString("fr-FR")}</strong></div>
                  <div>• Les listes existantes restent strictement préservées.</div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button variant="outline" size="sm" onClick={() => setExcelStep(3)}>
                    Retour
                  </Button>
                  <Button
                    onClick={handleCommitExcelImport}
                    disabled={committingImport}
                    className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {committingImport ? (
                      <RefreshCw className="size-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="size-4" />
                    )}
                    Confirmer et enregistrer dans Supabase
                  </Button>
                </div>
              </div>
            )}

            {/* ÉTAPE 5 : Rapport final */}
            {excelStep === 5 && importReport && (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 space-y-4 max-w-xl">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="size-7 text-emerald-500" />
                  <div>
                    <h4 className="font-bold text-lg text-emerald-950 dark:text-emerald-100">
                      Importation réussie !
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Les commerces ont été enregistrés et sont synchronisés avec le dashboard du responsable.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center pt-2">
                  <div className="rounded-xl bg-surface p-3 border border-border">
                    <div className="text-2xl font-bold text-emerald-600">{importReport.inserted}</div>
                    <div className="text-xs text-muted-foreground">Commerces créés</div>
                  </div>
                  <div className="rounded-xl bg-surface p-3 border border-border">
                    <div className="text-2xl font-bold text-amber-500">{importReport.duplicates}</div>
                    <div className="text-xs text-muted-foreground">Doublons ignorés</div>
                  </div>
                  <div className="rounded-xl bg-surface p-3 border border-border">
                    <div className="text-2xl font-bold text-rose-500">{importReport.rejected}</div>
                    <div className="text-xs text-muted-foreground">Rejetés</div>
                  </div>
                </div>
                <Button
                  onClick={() => {
                    resetExcelWorkflow();
                    handleTabChange("all");
                  }}
                  className="w-full gap-2 mt-4"
                >
                  Consulter la liste des responsables
                </Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal de réinitialisation de mot de passe */}
      <Dialog open={resetModalOpen} onOpenChange={setResetModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <KeyRound className="size-4 text-amber-500" />
              Réinitialiser le mot de passe
            </DialogTitle>
            <DialogDescription className="text-xs">
              Définissez un nouveau mot de passe pour <strong>{targetResp?.full_name}</strong> (@{targetResp?.username}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Nouveau mot de passe</Label>
              <div className="flex gap-2">
                <Input
                  value={newGeneratedPass}
                  onChange={(e) => setNewGeneratedPass(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setNewGeneratedPass(generateSecurePassword())}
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
              onClick={() => setResetModalOpen(false)}
              className="text-xs"
            >
              Annuler
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleResetPassword}
              disabled={isResetting || !newGeneratedPass}
              className="text-xs gap-1.5"
            >
              {isResetting ? <RefreshCw className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de confirmation de suppression */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2 text-rose-600">
              <Trash2 className="size-5 text-rose-600" />
              Supprimer le responsable
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              Êtes-vous sûr de vouloir supprimer définitivement le compte de{" "}
              <strong className="text-foreground">{respToDelete?.full_name}</strong> (@{respToDelete?.username}) ?
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5 text-xs text-rose-900 space-y-2">
            <div className="font-semibold flex items-center gap-1.5 text-rose-800">
              <AlertCircle className="size-4 shrink-0 text-rose-600" />
              Impact de la suppression :
            </div>
            <ul className="list-disc pl-4 space-y-1 text-rose-700">
              <li>
                <strong>Les {respToDelete?.team_count || 0} prospecteur(s) de son équipe ne seront PAS supprimés</strong> : ils restent actifs et seront rattachés directement au niveau Admin.
              </li>
              <li>
                Les {respToDelete?.assigned_prospects_count || 0} prospects qui lui étaient confiés redeviendront non assignés.
              </li>
              <li>
                L'historique et les données de conversions passées sont conservés.
              </li>
            </ul>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setDeleteModalOpen(false);
                setRespToDelete(null);
              }}
              disabled={isDeleting}
              className="text-xs"
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDeleteResponsable}
              disabled={isDeleting}
              className="text-xs gap-1.5 bg-rose-600 hover:bg-rose-700 text-white"
            >
              {isDeleting ? (
                <RefreshCw className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              Confirmer la suppression
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
export default ResponsablesManagementPage;

