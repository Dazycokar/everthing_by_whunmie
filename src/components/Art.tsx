import type { CSSProperties, ReactNode } from "react";
import type { Tone } from "@/lib/db";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const ICONS: Record<string, ReactNode> = {
  kettle: (
    <>
      <path d="M20 26h24l3 24H17z" />
      <path d="M24 26c0-5 3-8 8-8s8 3 8 8" />
      <path d="M47 32c6-1 8-6 7-10" />
      <path d="M17 34c-6 0-6 10 0 10" />
    </>
  ),
  blender: (
    <>
      <path d="M22 10h20l-3 28H25z" />
      <path d="M20 38h24v14H20z" />
      <path d="M24 10h16" />
      <circle cx="32" cy="45" r="1.6" />
    </>
  ),
  fryer: (
    <>
      <rect x="14" y="14" width="36" height="36" rx="10" />
      <circle cx="32" cy="31" r="9" />
      <path d="M26 56h12" />
    </>
  ),
  microwave: (
    <>
      <rect x="10" y="18" width="44" height="30" rx="4" />
      <rect x="16" y="24" width="22" height="18" rx="2" />
      <path d="M44 26h4M44 32h4M44 38h4" />
    </>
  ),
  toaster: (
    <>
      <rect x="12" y="26" width="40" height="22" rx="6" />
      <path d="M22 32h20" />
      <path d="M52 36h4" />
      <path d="M18 48v4M46 48v4" />
    </>
  ),
  fan: (
    <>
      <circle cx="32" cy="26" r="3" />
      <g>
        <path d="M32 23c-3-8 4-13 8-10s0 9-8 10z" />
        <path d="M32 23c-3-8 4-13 8-10s0 9-8 10z" transform="rotate(120 32 26)" />
        <path d="M32 23c-3-8 4-13 8-10s0 9-8 10z" transform="rotate(240 32 26)" />
      </g>
      <path d="M32 40v14M22 56h20" />
    </>
  ),
  iron: (
    <>
      <path d="M10 44h44c0-12-8-20-20-20H22c-6 0-8 4-8 10z" />
      <path d="M10 44v4h44v-4" />
      <path d="M24 24c0-4 4-6 10-6" />
    </>
  ),
  vase: (
    <>
      <path d="M26 10h12" />
      <path d="M28 10c0 8-10 10-10 24 0 10 6 18 14 18s14-8 14-18c0-14-10-16-10-24" />
    </>
  ),
  mirror: (
    <>
      <ellipse cx="32" cy="26" rx="16" ry="20" />
      <ellipse cx="32" cy="26" rx="11" ry="15" />
      <path d="M26 48l-4 10M38 48l4 10" />
    </>
  ),
  lamp: (
    <>
      <path d="M22 12h20l8 22H14z" />
      <path d="M32 34v18" />
      <path d="M24 54h16" />
    </>
  ),
  pillow: (
    <>
      <path d="M12 18c14 4 26 4 40 0 4 10 4 18 0 28-14-4-26-4-40 0-4-10-4-18 0-28z" />
      <path d="M32 26v12" />
    </>
  ),
  frame: (
    <>
      <rect x="12" y="12" width="40" height="40" rx="2" />
      <rect x="19" y="19" width="26" height="26" />
      <path d="M19 40l8-9 6 6 5-5 7 8" />
    </>
  ),
  candle: (
    <>
      <rect x="22" y="28" width="20" height="24" rx="3" />
      <path d="M32 28v-4" />
      <path d="M32 22c-4-4-1-8 0-12 1 4 4 8 0 12z" />
    </>
  ),
  pot: (
    <>
      <path d="M14 26h36v18a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z" />
      <path d="M12 26h40" />
      <path d="M26 20h12" />
      <path d="M14 33H8M50 33h6" />
    </>
  ),
  vacuum: (
    <>
      <circle cx="24" cy="44" r="10" />
      <circle cx="24" cy="44" r="3" />
      <path d="M34 44h18l-6-30" />
      <path d="M42 14h8" />
    </>
  ),
  runner: (
    <>
      <rect x="8" y="20" width="48" height="20" rx="2" />
      <path d="M8 27h48M8 33h48" />
      <path d="M14 40v6M22 40v6M30 40v6M38 40v6M46 40v6" />
    </>
  ),
};

export const ICON_NAMES = Object.keys(ICONS);

export function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" {...stroke}>
      {ICONS[name] ?? ICONS.vase}
    </svg>
  );
}

export const toneClass: Record<Tone, string> = {
  glaze: "bg-glaze text-white",
  deep: "bg-deep text-marigold",
  marigold: "bg-marigold text-deep",
  porcelain: "bg-glaze-soft text-glaze",
  sky: "bg-glaze-sky text-deep",
};

/** A glazed tile with an icon. Used for category tiles and for products without a photo. */
export function Tile({
  tone,
  icon,
  className = "",
  style,
}: {
  tone: Tone;
  icon: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`tile grid place-items-center ${toneClass[tone]} ${className}`} style={style}>
      <Icon name={icon} className="h-[52%] w-[52%]" />
    </div>
  );
}

interface ArtProduct {
  name: string;
  tone: Tone;
  icon: string;
  image?: string;
}

/** The product picture: the uploaded photo if there is one, otherwise a tile. */
export function ProductArt({ product, className = "" }: { product: ArtProduct; className?: string }) {
  if (product.image) {
    return (
      <div className={`tile bg-glaze-soft ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/files/${product.image}`} alt={product.name} className="h-full w-full object-cover" loading="lazy" />
      </div>
    );
  }
  return <Tile tone={product.tone} icon={product.icon} className={className} />;
}
