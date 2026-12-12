import Image from "next/image";
import { cn } from "@/lib/utils/cn";

/**
 * The Unisonex logo, always from the brand files in public/brand (never
 * redrawn or recoloured: docs/brand/brand-kit.md, "Logo rules").
 *
 * - `horizontal`: the mark and the name. 40px tall in a header, 32px on phones; at least 120px wide.
 * - `mark`: the block mark on its own, for small spaces.
 * - `tone="white"` on navy or other dark backgrounds.
 */
const files = {
  horizontal: { color: "/brand/logo-horizontal.svg", white: "/brand/logo-horizontal-white.svg", width: 410, height: 106 },
  mark: { color: "/brand/icon.svg", white: "/brand/icon-white.svg", width: 512, height: 512 },
} as const;

export function Logo({
  variant = "horizontal",
  tone = "color",
  className,
  priority = false,
}: {
  variant?: keyof typeof files;
  tone?: "color" | "white";
  className?: string;
  priority?: boolean;
}) {
  const file = files[variant];
  return (
    <Image
      src={file[tone]}
      alt="Unisonex"
      width={file.width}
      height={file.height}
      unoptimized
      priority={priority}
      className={cn(variant === "horizontal" ? "h-10 w-auto" : "size-8", className)}
    />
  );
}
