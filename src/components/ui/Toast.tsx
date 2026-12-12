import { cn } from "@/lib/utils/cn";
import type { ToastMessage } from "@/types/shared";
import { Icon } from "./Icon";

/**
 * A short message in the corner after an action: "Saved", or why it wasn't.
 * Stateless: the hook that owns the action keeps it and hides it (useToast).
 */
export function Toast({ toast, onClose }: { toast: ToastMessage | null; onClose: () => void }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:inset-x-auto sm:right-6 sm:bottom-6 sm:justify-end">
      {toast && (
        <div
          key={toast.id}
          role={toast.tone === "error" ? "alert" : "status"}
          className={cn(
            "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg",
            toast.tone === "success" ? "border-success-700/20 bg-success-50 text-success-700" : "border-danger-700/20 bg-danger-50 text-danger-700",
          )}
        >
          <Icon name={toast.tone === "success" ? "check" : "alert"} className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="flex-1 font-medium">{toast.text}</p>
          <button type="button" onClick={onClose} aria-label="Close message" className="-m-1 rounded-md p-1 hover:bg-black/5">
            <Icon name="x" className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
