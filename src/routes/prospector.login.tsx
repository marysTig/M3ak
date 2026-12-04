import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LanguageSwitcher } from "@/components/app/language-switcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { translateSupabaseError, useI18n } from "@/i18n";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/prospector/login")({
  head: () => ({
    meta: [
      { title: "Espace Commercial — Connexion Prospecteur — M3ak" },
      { name: "description", content: "Connexion à votre espace prospecteur avec username et mot de passe." },
    ],
  }),
  component: ProspectorLoginPage,
});

function toAuthEmail(input: string): string {
  const clean = input.trim();
  if (clean.includes("@")) {
    return clean.toLowerCase();
  }

  const cleanUser = clean
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_.-]/g, "");

  return `${cleanUser}@m3ak.app`;
}

function ProspectorLoginPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanUser = username.trim();
    if (!cleanUser) {
      setErrorMsg(t("auth.prospectorUserReq"));
      return;
    }
    if (!password) {
      setErrorMsg(t("auth.prospectorPassReq"));
      return;
    }

    setLoading(true);
    try {
      const email = toAuthEmail(cleanUser);

      // Authentification Supabase par identifiants
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setErrorMsg(t("auth.prospectorBadCreds"));
        return;
      }

      const userId = data.user?.id;
      if (!userId) {
        setErrorMsg(t("auth.sessionValidationErr"));
        return;
      }

      // Vérifier le rôle et le statut actif du prospecteur
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, status")
        .eq("id", userId)
        .maybeSingle();

      if (profile?.status === "suspended") {
        await supabase.auth.signOut();
        setErrorMsg(t("auth.prospectorSuspended"));
        return;
      }

      if (profile && profile.role !== "prospector" && profile.role !== "admin" && profile.role !== "responsable") {
        setErrorMsg(t("auth.commercialOnly"));
        return;
      }

      toast.success(t("auth.welcomeBack"), {
        description: t("auth.prospectorWelcome"),
      });

      if (profile?.role === "responsable") {
        navigate({ to: "/responsable" });
      } else if (profile?.role === "admin") {
        navigate({ to: "/admin" });
      } else {
        navigate({ to: "/prospector" });
      }
    } catch (err: any) {
      setErrorMsg(translateSupabaseError(err?.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background flex flex-col items-center justify-center p-3 sm:p-4 overflow-x-hidden">
      <div className="w-full max-w-md space-y-3 sm:space-y-6 my-auto">
        <div className="flex justify-end">
          <LanguageSwitcher variant="pill" />
        </div>
        {/* En-tête */}
        <div className="text-center space-y-1 sm:space-y-2">
          <div className="inline-flex size-12 sm:size-16 items-center justify-center rounded-2xl bg-white shadow-md border border-border/60 p-2 mb-1">
            <img
              src="/ChatGPT_Image_27_sept._2026__16_31_22-removebg-preview (1).png"
              alt="M3ak Logo"
              className="size-full object-contain"
            />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t("auth.prospectorPageTitle")}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t("auth.prospectorPageDesc")}
          </p>
        </div>

        {/* Formulaire de connexion */}
        <div className="rounded-2xl sm:rounded-3xl border border-border/80 bg-surface/90 p-4 sm:p-8 shadow-xl backdrop-blur-md">
          {errorMsg && (
            <div className="mb-3 sm:mb-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 sm:p-3.5 text-xs text-rose-600">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="user">{t("common.username")}</Label>
              <div className="relative">
                <User className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted" />
                <Input
                  id="user"
                  dir="ltr"
                  placeholder="Ex: karim.benali"
                  className="ps-9 bg-surface font-medium"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pass">{t("common.password")}</Label>
              <div className="relative">
                <Lock className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted" />
                <Input
                  id="pass"
                  type={showPass ? "text" : "password"}
                  placeholder="••••••••"
                  className="ps-9 pe-10 bg-surface"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                >
                  {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full gap-2 mt-2 h-11 text-sm font-semibold shadow-md"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : null}
              {loading ? t("auth.signingIn") : t("auth.signInBtn")}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-border/50 text-center text-xs text-muted">
            {t("auth.prospectorNoAccess")}
          </div>
        </div>
      </div>
    </div>
  );
}

