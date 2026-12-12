import { cn } from "@/lib/utils/cn";

/** A placeholder shaped like the content it stands for, so nothing shifts when the content arrives. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block animate-pulse rounded-xl bg-mist-200/70 motion-reduce:animate-none", className)} />;
}
