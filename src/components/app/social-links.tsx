import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";

export type SocialPlatform = "tiktok" | "facebook" | "instagram" | "website";

export interface SocialLinksData {
  tiktok_url?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  website_url?: string | null;
}

/**
 * Normalise un lien ou @identifiant saisi par le commerçant en URL externe valide.
 */
export function normalizeSocialUrl(raw: string | null | undefined, platform: SocialPlatform): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith("@")) {
    const handle = trimmed.slice(1);
    if (!handle) return null;
    if (platform === "tiktok") return `https://www.tiktok.com/@${handle}`;
    if (platform === "instagram") return `https://www.instagram.com/${handle}`;
    if (platform === "facebook") return `https://www.facebook.com/${handle}`;
  }

  return `https://${trimmed}`;
}

export function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.3Z" />
    </svg>
  );
}

export function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95Z" />
    </svg>
  );
}

export function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const SOCIAL_ITEMS: {
  key: keyof SocialLinksData;
  platform: SocialPlatform;
  label: string;
  icon: typeof TikTokIcon;
  badgeClass: string;
}[] = [
  {
    key: "tiktok_url",
    platform: "tiktok",
    label: "TikTok",
    icon: TikTokIcon,
    badgeClass: "hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-neutral-900",
  },
  {
    key: "facebook_url",
    platform: "facebook",
    label: "Facebook",
    icon: FacebookIcon,
    badgeClass: "text-[#1877F2] hover:bg-[#1877F2] hover:text-white",
  },
  {
    key: "instagram_url",
    platform: "instagram",
    label: "Instagram",
    icon: InstagramIcon,
    badgeClass: "text-[#E4405F] hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF] hover:text-white",
  },
  {
    key: "website_url",
    platform: "website",
    label: "Site internet",
    icon: Globe,
    badgeClass: "text-primary hover:bg-primary hover:text-primary-foreground",
  },
];

/**
 * Affiche les icônes cliquables des réseaux sociaux configurés par le commerçant.
 * Ne rend rien si aucun lien n'est renseigné.
 */
export function SocialLinksBar({
  links,
  variant = "default",
  textColor,
  className,
}: {
  links: SocialLinksData;
  variant?: "default" | "card";
  textColor?: string;
  className?: string;
}) {
  const activeItems = SOCIAL_ITEMS.map((item) => ({
    ...item,
    href: normalizeSocialUrl(links[item.key], item.platform),
  })).filter((item): item is typeof item & { href: string } => Boolean(item.href));

  if (activeItems.length === 0) return null;

  const isLightText = textColor !== "#1a1d21";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center",
        variant === "card" ? "justify-end gap-1.5" : "justify-center gap-2.5",
        className
      )}
    >
      {activeItems.map((item) => {
        const Icon = item.icon;
        if (variant === "card") {
          return (
            <a
              key={item.platform}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.label}
              title={item.label}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex size-7 sm:size-8 items-center justify-center rounded-lg transition-transform duration-150 hover:scale-110 active:scale-95"
              style={{
                background: isLightText ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.08)",
                border: isLightText ? "1px solid rgba(255,255,255,0.25)" : "1px solid rgba(0,0,0,0.14)",
                color: textColor || "#ffffff",
                backdropFilter: "blur(6px)",
              }}
            >
              <Icon className="size-3.5 sm:size-4" />
            </a>
          );
        }

        return (
          <a
            key={item.platform}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            title={item.label}
            className={cn(
              "inline-flex size-10 items-center justify-center rounded-xl border border-border/80 bg-surface shadow-xs transition-all duration-200 hover:scale-105 hover:border-transparent",
              item.badgeClass
            )}
          >
            <Icon className="size-4.5" />
          </a>
        );
      })}
    </div>
  );
}

