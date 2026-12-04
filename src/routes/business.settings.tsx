import { createFileRoute } from "@tanstack/react-router";
import { Globe } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LanguageSwitcher } from "@/components/app/language-switcher";
import { PageHeader } from "@/components/app/page-header";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/app/social-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { translateSupabaseError, useI18n } from "@/i18n";
import type { Merchant } from "@/lib/auth";
import { updateMerchant, getMyMerchant } from "@/lib/db/merchants";

export const Route = createFileRoute("/business/settings")({
  head: () => ({
    meta: [
      { title: "Paramètres — M3ak Loyalty" },
      { name: "description", content: "Gérez les informations de votre commerce." },
      { property: "og:title", content: "Paramètres — M3ak Loyalty" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { t } = useI18n();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "",
    email: "",
    phone: "",
    address: "",
    tiktok_url: "",
    facebook_url: "",
    instagram_url: "",
    website_url: "",
  });

  useEffect(() => {
    getMyMerchant().then((merch) => {
      if (merch) {
        setMerchant(merch);
        setForm({
          name: merch.name ?? "",
          category: merch.category ?? "",
          email: merch.email ?? "",
          phone: merch.phone ?? "",
          address: merch.address ?? "",
          tiktok_url: merch.tiktok_url ?? "",
          facebook_url: merch.facebook_url ?? "",
          instagram_url: merch.instagram_url ?? "",
          website_url: merch.website_url ?? "",
        });
      }
    });
  }, []);

  async function handleSave() {
    if (!merchant) return;
    setSaving(true);
    try {
      const updated = await updateMerchant(merchant.id, {
        name: form.name.trim(),
        category: form.category.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
        tiktok_url: form.tiktok_url.trim() || null,
        facebook_url: form.facebook_url.trim() || null,
        instagram_url: form.instagram_url.trim() || null,
        website_url: form.website_url.trim() || null,
      });
      setMerchant(updated);
      toast.success(t("business.settingsSaved"), {
        description: t("business.settingsSavedDesc", { name: form.name }),
      });
    } catch (err) {
      toast.error(err instanceof Error ? translateSupabaseError(err.message) : t("errors.unexpectedError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title={t("business.settingsTitle")}
        subtitle={t("business.settingsSubtitle")}
        actions={
          <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
            {saving ? t("common.saving") : t("common.save")}
          </Button>
        }
      />

      <LanguageSwitcher variant="card" />

      <section className="card-surface p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="font-semibold">{t("business.infoSectionTitle")}</h2>
          <p className="text-sm text-muted-foreground">
            {t("business.infoSectionDesc")}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {([
            [t("business.businessName"), "name", t("business.businessNamePh"), undefined],
            [t("common.category"), "category", t("business.categoryPh"), undefined],
            [t("common.email"), "email", t("business.emailPh"), "ltr"],
            [t("common.phone"), "phone", t("business.phonePh"), "ltr"],
          ] as [string, keyof typeof form, string, "ltr" | undefined][]).map(([label, field, placeholder, dirAttr]) => (
            <div key={field} className="space-y-2">
              <Label>{label}</Label>
              <Input
                dir={dirAttr}
                value={form[field]}
                onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                placeholder={placeholder}
              />
            </div>
          ))}
          <div className="space-y-2 sm:col-span-2">
            <Label>{t("common.address")}</Label>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder={t("business.addressPh")}
            />
          </div>
        </div>
      </section>

      <section className="card-surface p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="font-semibold">{t("business.socialSectionTitle")}</h2>
          <p className="text-sm text-muted-foreground">
            {t("business.socialSectionDesc")}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <TikTokIcon className="size-4" />
              {t("business.tiktok")} <span className="text-xs font-normal text-muted-foreground">({t("common.optional")})</span>
            </Label>
            <Input
              dir="ltr"
              value={form.tiktok_url}
              onChange={(e) => setForm({ ...form, tiktok_url: e.target.value })}
              placeholder="https://www.tiktok.com/@moncommerce"
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <FacebookIcon className="size-4 text-[#1877F2]" />
              {t("business.facebook")} <span className="text-xs font-normal text-muted-foreground">({t("common.optional")})</span>
            </Label>
            <Input
              dir="ltr"
              value={form.facebook_url}
              onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
              placeholder="https://www.facebook.com/moncommerce"
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <InstagramIcon className="size-4 text-[#E4405F]" />
              {t("business.instagram")} <span className="text-xs font-normal text-muted-foreground">({t("common.optional")})</span>
            </Label>
            <Input
              dir="ltr"
              value={form.instagram_url}
              onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
              placeholder="https://www.instagram.com/moncommerce"
            />
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Globe className="size-4 text-primary" />
              {t("business.website")} <span className="text-xs font-normal text-muted-foreground">({t("common.optional")})</span>
            </Label>
            <Input
              dir="ltr"
              value={form.website_url}
              onChange={(e) => setForm({ ...form, website_url: e.target.value })}
              placeholder="https://www.moncommerce.dz"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
