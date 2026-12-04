import { Check, Languages } from "lucide-react";
import { toast } from "sonner";
import { useI18n, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  variant = "pill",
  className,
}: {
  variant?: "pill" | "card";
  className?: string;
}) {
  const { locale, setLocale, t } = useI18n();

  const handleSelect = (next: Locale) => {
    if (next === locale) return;
    setLocale(next);
    toast.success(next === "ar" ? "تم تغيير اللغة إلى العربية" : "Langue changée en Français");
  };

  if (variant === "card") {
    return (
      <section className={cn("card-surface p-5 sm:p-6", className)}>
        <div className="mb-4 flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Languages className="size-5" />
          </span>
          <div>
            <h2 className="font-semibold">{t("common.chooseLanguage")}</h2>
            <p className="text-sm text-muted-foreground">{t("common.languageDescription")}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(
            [
              { code: "fr", label: "Français", native: "Français (LTR)", flag: "🇫🇷" },
              { code: "ar", label: "العربية", native: "العربية (RTL)", flag: "🇩🇿" },
            ] as const
          ).map((item) => {
            const active = locale === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => handleSelect(item.code)}
                className={cn(
                  "flex items-center justify-between rounded-xl border p-3.5 text-start transition-all cursor-pointer",
                  active
                    ? "border-primary bg-primary/8 ring-2 ring-primary/20"
                    : "border-border/80 bg-surface hover:bg-surface-muted"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl leading-none" aria-hidden="true">
                    {item.flag}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.native}</p>
                  </div>
                </div>
                {active && (
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-xl border border-border/80 bg-surface p-0.5 shadow-2xs",
        className
      )}
      role="group"
      aria-label={t("common.language")}
    >
      {(
        [
          { code: "fr", label: "FR" },
          { code: "ar", label: "عربي" },
        ] as const
      ).map((item) => {
        const active = locale === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => handleSelect(item.code)}
            className={cn(
              "px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

