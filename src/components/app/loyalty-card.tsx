import { Progress } from "@/components/ui/progress";
import { SocialLinksBar, type SocialLinksData } from "@/components/app/social-links";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

export function LoyaltyCard({
  business,
  category,
  points,
  nextReward,
  nextRewardAt,
  accent = "var(--color-primary)",
  initials,
  socialLinks,
  className,
}: {
  business: string;
  category?: string;
  points: number;
  nextReward: string;
  nextRewardAt: number;
  accent?: string;
  initials: string;
  socialLinks?: SocialLinksData;
  className?: string;
}) {
  const { t } = useI18n();
  const pct = Math.min(100, Math.round((points / Math.max(nextRewardAt, 1)) * 100));
  const remaining = Math.max(0, nextRewardAt - points);

  return (
    <div className={cn("card-surface overflow-hidden", className)}>
      <div className="h-1.5 w-full" style={{ background: accent }} />
      <div className="space-y-4 p-5">
        <div className="flex items-center gap-3">
          <span
            className="flex size-10 items-center justify-center rounded-xl text-sm font-semibold text-white"
            style={{ background: accent }}
          >
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{business}</p>
            {category ? <p className="text-xs text-muted-foreground">{category}</p> : null}
          </div>
          <div className="text-end">
            <p className="font-display text-xl font-semibold leading-none" dir="ltr">{points}</p>
            <p className="text-xs text-muted-foreground">{t("common.points")}</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{t("customerHome.nextLabel", { reward: nextReward })}</span>
            <span className="font-medium">
              {remaining === 0 ? t("customerHome.readyToRedeem") : t("customerHome.pointsToGo", { count: remaining })}
            </span>
          </div>
          <Progress value={pct} className="h-2" />
        </div>

        {socialLinks && (
          <SocialLinksBar
            links={socialLinks}
            className="justify-center pt-1"
          />
        )}
      </div>
    </div>
  );
}
