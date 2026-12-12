"use client";

import type { KeyboardEvent } from "react";
import { usePhotoViewer } from "@/hooks/investors/useKyc";
import { useDialog } from "@/hooks/ui/useUi";
import { cn } from "@/lib/utils/cn";
import { Icon } from "@/components/ui";
import type { KycImage } from "@/types/investors";

export type KycPhoto = { key: string; label: string; image: KycImage | null };

/**
 * The identity check's photos as large tiles; a click opens the viewer, where
 * the reviewer can turn a sideways ID upright and zoom in on the small print.
 * Photos are shown, never offered as downloads (short-lived links, audited).
 */
export function KycPhotos({ photos }: { photos: KycPhoto[] }) {
  const sent = photos.filter((p): p is KycPhoto & { image: KycImage } => p.image !== null);
  const viewer = usePhotoViewer(sent.length);

  return (
    <>
      <ul className={cn("grid grid-cols-1 gap-4", photos.length > 2 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2")}>
        {photos.map((p) => {
          const index = sent.findIndex((s) => s.key === p.key);
          return (
            <li key={p.key} className="min-w-0">
              <figure className="flex flex-col gap-2">
                {p.image ? (
                  <button
                    type="button"
                    onClick={() => viewer.show(index)}
                    className="group relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-mist-200 bg-mist-100 transition-colors hover:border-navy-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-900"
                    aria-label={`Open ${p.label} larger`}
                  >
                    {/* Short-lived links from the API's storage, shown as they are: next/image would cache them. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image.url} alt="" draggable={false} referrerPolicy="no-referrer" className="size-full object-contain" />
                    <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-lg bg-navy-950/75 px-2.5 py-1.5 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Icon name="search" className="size-3.5" />
                      View larger
                    </span>
                  </button>
                ) : (
                  <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-mist-300 bg-mist-50 text-center">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-danger-50 text-danger-700">
                      <Icon name="camera" className="size-5" />
                    </span>
                    <span className="text-sm font-medium text-ink-700">Not sent</span>
                  </div>
                )}
                <figcaption className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-medium text-ink-900">{p.label}</span>
                  {p.image ? <span className="text-ink-400">Click to zoom</span> : <span className="font-medium text-danger-700">Missing</span>}
                </figcaption>
              </figure>
            </li>
          );
        })}
      </ul>
      <PhotoViewer photos={sent} viewer={viewer} />
    </>
  );
}

function PhotoViewer({ photos, viewer }: { photos: (KycPhoto & { image: KycImage })[]; viewer: ReturnType<typeof usePhotoViewer> }) {
  const ref = useDialog(viewer.open !== null);
  const photo = viewer.open === null ? null : photos[viewer.open];

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === "ArrowRight") viewer.next();
    else if (e.key === "ArrowLeft") viewer.previous();
    else return;
    e.preventDefault();
  };

  return (
    <dialog
      ref={ref}
      onClose={viewer.close}
      onKeyDown={onKeyDown}
      aria-label={photo ? photo.label : "Photo"}
      className="m-auto h-[min(92dvh,56rem)] w-[min(96vw,80rem)] max-w-none overflow-hidden rounded-3xl bg-navy-950 p-0 text-white shadow-lift backdrop:bg-navy-950/70"
    >
      {photo && (
        <div className="flex h-full flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
            <p className="min-w-0 flex-1 truncate font-heading text-base font-bold">
              {photo.label}
              {photos.length > 1 && (
                <span className="ml-2 text-sm font-medium text-navy-200 tabular">
                  {(viewer.open ?? 0) + 1} of {photos.length}
                </span>
              )}
            </p>
            <ViewerButton onClick={viewer.rotate} label="Turn 90°" icon="refresh" />
            <ViewerButton onClick={viewer.toggleZoom} label={viewer.zoomed ? "Fit to screen" : "Zoom in"} icon="search" pressed={viewer.zoomed} />
            <ViewerButton onClick={viewer.close} label="Close" icon="x" />
          </div>
          <div className={cn("relative flex min-h-0 flex-1 items-center justify-center", viewer.zoomed ? "overflow-auto" : "overflow-hidden")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.image.url}
              alt={photo.label}
              draggable={false}
              referrerPolicy="no-referrer"
              style={{ rotate: `${viewer.rotation}deg` }}
              className={cn(
                "transition-[rotate] duration-300 ease-(--ease-luxe) motion-reduce:transition-none",
                viewer.zoomed ? "max-w-none scale-100 cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in object-contain p-4",
              )}
              onClick={viewer.toggleZoom}
            />
            {photos.length > 1 && (
              <>
                <StepButton side="left" onClick={viewer.previous} label="Previous photo" />
                <StepButton side="right" onClick={viewer.next} label="Next photo" />
              </>
            )}
          </div>
          <p className="border-t border-white/10 px-5 py-2.5 text-xs text-navy-200">
            ← → to move between photos · Esc to close. This link lasts five minutes; viewing is in the audit log.
          </p>
        </div>
      )}
    </dialog>
  );
}

function ViewerButton({ onClick, label, icon, pressed }: { onClick: () => void; label: string; icon: "refresh" | "search" | "x"; pressed?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={cn(
        "inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-navy-100 transition-colors hover:bg-white/10 hover:text-white",
        pressed && "bg-white/15 text-white",
      )}
    >
      <Icon name={icon} className="size-4" />
      <span className={icon === "x" ? "sr-only sm:not-sr-only" : "hidden sm:inline"}>{label}</span>
    </button>
  );
}

function StepButton({ side, onClick, label }: { side: "left" | "right"; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20",
        side === "left" ? "left-3" : "right-3",
      )}
    >
      <Icon name="chevronRight" className={cn("size-5", side === "left" && "rotate-180")} />
    </button>
  );
}
