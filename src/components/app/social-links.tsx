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
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#25F4EE"
        d="M18.75 6.1a4.83 4.83 0 0 1-3.77-4.25V1.4h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 2.31 14.4a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.27a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.29Z"
      />
      <path
        fill="#FE2C55"
        d="M20.25 7.2a4.83 4.83 0 0 1-3.77-4.25V2.5h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.81 15.5a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V9.37a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.29Z"
      />
      <path
        fill="#000000"
        d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.3Z"
      />
    </svg>
  );
}

export function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true" className={className}>
      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95Z" />
    </svg>
  );
}

export function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="m3ak-ig-grad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F58529" />
          <stop offset="50%" stopColor="#DD2A7B" />
          <stop offset="100%" stopColor="#8134AF" />
        </linearGradient>
      </defs>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" stroke="url(#m3ak-ig-grad)" strokeWidth="2.2" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" stroke="url(#m3ak-ig-grad)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17.5" cy="6.5" r="1.2" fill="#DD2A7B" />
    </svg>
  );
}

const SOCIAL_ITEMS: {
  key: keyof SocialLinksData;
  platform: SocialPlatform;
  label: string;
  icon: typeof TikTokIcon;
  iconClassName?: string;
}[] = [
  {
    key: "tiktok_url",
    platform: "tiktok",
    label: "TikTok",
    icon: TikTokIcon,
  },
  {
    key: "facebook_url",
    platform: "facebook",
    label: "Facebook",
    icon: FacebookIcon,
  },
  {
    key: "instagram_url",
    platform: "instagram",
    label: "Instagram",
    icon: InstagramIcon,
  },
  {
    key: "website_url",
    platform: "website",
    label: "Site internet",
    icon: Globe,
    iconClassName: "text-[#0284C7]",
  },
];

/**
 * Affiche les icônes cliquables des réseaux sociaux configurés par le commerçant,
 * centrées et avec leurs couleurs officielles.
 */
export function SocialLinksBar({
  links,
  variant = "default",
  className,
}: {
  links: SocialLinksData;
  variant?: "default" | "card";
  className?: string;
}) {
  const activeItems = SOCIAL_ITEMS.map((item) => ({
    ...item,
    href: normalizeSocialUrl(links[item.key], item.platform),
  })).filter((item): item is typeof item & { href: string } => Boolean(item.href));

  if (activeItems.length === 0) return null;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center",
        variant === "card" ? "gap-2" : "gap-2.5",
        className
      )}
    >
      {activeItems.map((item) => {
        const Icon = item.icon;
        return (
          <a
            key={item.platform}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            title={item.label}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "inline-flex items-center justify-center rounded-xl bg-white/95 shadow-sm ring-1 ring-black/10 transition-transform duration-150 hover:scale-110 active:scale-95",
              variant === "card" ? "size-8 sm:size-9" : "size-10"
            )}
          >
            <Icon
              className={cn(
                variant === "card" ? "size-4 sm:size-4.5" : "size-5",
                item.iconClassName
              )}
            />
          </a>
        );
      })}
    </div>
  );
}
