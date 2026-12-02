"use client";

import { useMarkSeen } from "@/hooks/dashboard/useInbox";
import { Button } from "@/components/ui";

/** "Mark as seen" on a company's own pause: once an admin has looked, it leaves the inbox (A113). */
export function MarkSeen({ productId }: { productId: string }) {
  const { mark, pending, error } = useMarkSeen(productId);
  return (
    <span className="flex flex-col items-start gap-1">
      <Button onClick={() => void mark()} busy={pending} busyLabel="Marking…">
        Mark as seen
      </Button>
      {error && (
        <span role="alert" className="text-[13px] font-medium text-danger-700">
          {error}
        </span>
      )}
    </span>
  );
}
