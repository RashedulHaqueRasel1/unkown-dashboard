import { qrSvgPath } from "@/lib/utils/qr";
import { cn } from "@/lib/utils/cn";

/** A QR code drawn as one SVG path, dark modules in ink on a white quiet zone. */
export function QrCode({ text, label, className }: { text: string; label: string; className?: string }) {
  const { size, path } = qrSvgPath(text);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={cn("size-48 rounded-xl border border-ink-900/10 bg-white", className)}
    >
      <path d={path} fill="#11241c" />
    </svg>
  );
}
