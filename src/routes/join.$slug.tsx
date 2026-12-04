import { createFileRoute, useNavigate, useParams } from "@tanstack/react-router";
import { Check, Loader2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LanguageSwitcher } from "@/components/app/language-switcher";
import { Button } from "@/components/ui/button";
import { translateSupabaseError, useI18n } from "@/i18n";
import { getMerchantBySlug } from "@/lib/db/merchants";
import { joinMerchant } from "@/lib/db/cards";
import type { Merchant } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/join/$slug")({
  head: () => ({
    meta: [
      { title: "Rejoindre — M3ak Fidélité" },
      { name: "description", content: "Rejoignez le programme de fidélité de ce commerce." },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const { t } = useI18n();
  const { slug } = useParams({ from: "/join/$slug" });
  const navigate = useNavigate();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [step, setStep] = useState<"loading" | "preview" | "auth" | "joined" | "error">("loading");
  const [joining, setJoining] = useState(false);
  const [alreadyMember, setAlreadyMember] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    async function init() {
      // Vérifier la session
      const { data: { session } } = await supabase.auth.getSession();
      setIsLoggedIn(!!session);

      // Charger le commerce
      try {
        const m = await getMerchantBySlug(slug);
        if (!m) {
          setStep("error");
          return;
        }
        setMerchant(m);
        setStep("preview");
      } catch {
        setStep("error");
      }
    }
    init();
  }, [slug]);

  async function handleJoin() {
    if (!merchant) return;

    if (!isLoggedIn) {
      // Rediriger vers la page de connexion avec retour
      navigate({ to: "/", search: { redirect: `/join/${slug}` } as Record<string, string> });
      toast.info(t("joinPage.loginToJoin"));
      return;
    }

    setJoining(true);
    try {
      const result = await joinMerchant(slug);
      setAlreadyMember(result.already_member);
      setStep("joined");
      if (!result.already_member) {
        toast.success(t("customerDiscover.joinedSuccess", { name: merchant.name }), {
          description: t("customerDiscover.welcomePoints"),
        });
      } else {
        toast.info(t("customerDiscover.alreadyMember", { name: merchant.name }));
      }
    } catch (err) {
      toast.error(err instanceof Error ? translateSupabaseError(err.message) : t("customerDiscover.joinError"));
    } finally {
      setJoining(false);
    }
  }

  if (step === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (step === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <p className="text-lg font-semibold">{t("joinPage.notFoundTitle")}</p>
        <p className="text-sm text-muted-foreground">{t("joinPage.notFoundDesc")}</p>
        <Button variant="outline" onClick={() => navigate({ to: "/" })}>{t("joinPage.backHome")}</Button>
      </div>
    );
  }

  if (step === "joined" && merchant) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-success-soft text-success">
          <Check className="size-8" />
        </span>
        <div>
          <p className="font-display text-2xl font-bold">
            {alreadyMember ? t("customerScan.alreadyMemberTitle") : t("joinPage.welcomeTitle")}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {alreadyMember
              ? t("joinPage.alreadyMemberDesc", { name: merchant.name })
              : t("joinPage.joinedDesc", { name: merchant.name })}
          </p>
        </div>
        <Button onClick={() => navigate({ to: "/customer" })}>{t("joinPage.viewWallet")}</Button>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 text-center">
      <div className="absolute top-4 end-4">
        <LanguageSwitcher variant="pill" />
      </div>
      <span className="flex size-16 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Sparkles className="size-8" />
      </span>
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t("joinPage.programEyebrow")}</p>
        <p className="mt-1 font-display text-2xl font-bold">{merchant?.name}</p>
        {merchant?.category && (
          <p className="text-sm text-muted-foreground">{merchant.category}</p>
        )}
      </div>
      <div className="w-full max-w-xs rounded-xl bg-surface-muted p-4 text-start text-sm">
        <p className="font-medium">{t("joinPage.byJoining")}</p>
        <ul className="mt-2 space-y-1 text-muted-foreground">
          <li>{t("joinPage.benefit1")}</li>
          <li>{t("joinPage.benefit2")}</li>
          <li>{t("joinPage.benefit3")}</li>
          <li>{t("joinPage.benefit4")}</li>
        </ul>
      </div>
      <Button className="w-full max-w-xs" onClick={handleJoin} disabled={joining}>
        {joining ? <Loader2 className="size-4 animate-spin" /> : null}
        {joining ? t("customerScan.joining") : t("customerScan.joinProgram")}
      </Button>
      <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/" })}>
        {t("joinPage.later")}
      </Button>
    </div>
  );
}
