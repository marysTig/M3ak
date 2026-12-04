import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

import { LanguageSwitcher } from "@/components/app/language-switcher";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/i18n";

export const Route = createFileRoute("/admin/settings")({
  validateSearch: (search: Record<string, unknown>) => search,
  head: () => ({
    meta: [
      { title: "Paramètres de la plateforme — M3ak Admin" },
      {
        name: "description",
        content: "Règles d'inscription, limites des forfaits et notifications globales.",
      },
      { property: "og:title", content: "Paramètres de la plateforme — M3ak Admin" },
      {
        property: "og:description",
        content: "Règles d'inscription, limites des forfaits et notifications globales.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminSettings,
});

function AdminSettings() {
  const { t } = useI18n();
  const [autoApprove, setAutoApprove] = useState(true);
  const [digest, setDigest] = useState(true);
  const [saving, setSaving] = useState(false);
  const platformNameRef = useRef<HTMLInputElement>(null);
  const supportEmailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.from("platform_settings").select("key, value").then(({ data }) => {
      if (data) {
        const map = Object.fromEntries(data.map((r) => [r.key, r.value]));
        if (map["auto_approve"] !== undefined) {
          setAutoApprove(map["auto_approve"] === "true");
        }
        if (map["weekly_digest"] !== undefined) {
          setDigest(map["weekly_digest"] === "true");
        }
        if (map["platform_name"] && platformNameRef.current) {
          platformNameRef.current.value = map["platform_name"];
        }
        if (map["support_email"] && supportEmailRef.current) {
          supportEmailRef.current.value = map["support_email"];
        }
      }
    });
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      const settings = [
        { key: "platform_name", value: platformNameRef.current?.value ?? "M3ak Loyalty" },
        { key: "support_email", value: supportEmailRef.current?.value ?? "support@m3ak.app" },
        { key: "auto_approve", value: String(autoApprove) },
        { key: "weekly_digest", value: String(digest) },
      ];
      const { error } = await supabase
        .from("platform_settings")
        .upsert(settings, { onConflict: "key" });
      if (error) {
        toast.info(t("adminSettings.savedLocal"));
      } else {
        toast.success(t("adminSettings.savedSuccess"));
      }
    } catch {
      toast.error(t("adminSettings.saveError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t("adminSettings.title")}
        subtitle={t("adminSettings.subtitle")}
        actions={<Button onClick={handleSave} disabled={saving}>{saving ? t("common.saving") : t("adminSettings.saveChanges")}</Button>}
      />

      <LanguageSwitcher variant="card" />

      <section className="card-surface p-5 sm:p-6">
        <h2 className="font-semibold">{t("adminSettings.identityTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("adminSettings.identityDesc")}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{t("adminSettings.platformName")}</Label>
            <Input ref={platformNameRef} defaultValue="M3ak Loyalty" />
          </div>
          <div className="space-y-2">
            <Label>{t("adminSettings.supportEmail")}</Label>
            <Input ref={supportEmailRef} dir="ltr" defaultValue="support@m3ak.app" />
          </div>
        </div>
      </section>

      <section className="card-surface p-5 sm:p-6">
        <h2 className="font-semibold">{t("adminSettings.plansTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("adminSettings.plansDesc")}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {[
            ["Starter", "0 DA", t("adminSettings.planStarterLimit")],
            ["Growth", "3 900 DA", t("adminSettings.planGrowthLimit")],
            ["Pro", "7 900 DA", t("adminSettings.planProLimit")],
          ].map(([plan, price, limit]) => (
            <div key={plan} className="rounded-xl bg-surface-muted p-4">
              <p className="text-sm font-medium">{plan}</p>
              <p className="font-display text-2xl font-semibold" dir="ltr">{price}</p>
              <p className="text-xs text-muted-foreground">{limit}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card-surface p-5 sm:p-6">
        <h2 className="font-semibold">{t("adminSettings.onboardingTitle")}</h2>
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-surface-muted px-4 py-3">
            <div>
              <p className="text-sm font-medium">{t("adminSettings.autoApprove")}</p>
              <p className="text-xs text-muted-foreground">{t("adminSettings.autoApproveDesc")}</p>
            </div>
            <Switch checked={autoApprove} onCheckedChange={setAutoApprove} />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-surface-muted px-4 py-3">
            <div>
              <p className="text-sm font-medium">{t("adminSettings.weeklyDigest")}</p>
              <p className="text-xs text-muted-foreground">{t("adminSettings.weeklyDigestDesc")}</p>
            </div>
            <Switch checked={digest} onCheckedChange={setDigest} />
          </div>
        </div>
      </section>
    </>
  );
}
