"use client";

import { useCallback, useState } from "react";
import { countRecipients, sendMessage } from "@/actions/messages/messages";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { usePreviewForm } from "@/hooks/shared/usePreviewForm";
import { BODY_MAX, TITLE_MAX, emptyMessage, linkOptions, type MessageInput } from "@/lib/messages/form";
import type { AudienceType, SentMessage } from "@/types/messages";

/**
 * "New message" (flow F16, A111). "Check who gets it" counts the investors
 * first; only then can it be sent, with a fresh code. Sending can't be
 * undone, so the count, the message as investors see it, and the code make
 * two confirmations. One key per attempt, so a retry never sends it twice.
 */
export function useNewMessage(products: { id: string; slug: string }[]) {
  const [notice, say] = useState<string | null>(null);
  const { key, renew } = useIdempotencyKey();
  const slugOf = useCallback((productId: string) => products.find((p) => p.id === productId)?.slug ?? null, [products]);

  const form = usePreviewForm(
    useCallback((v: MessageInput) => countRecipients(v, slugOf(v.productId)), [slugOf]),
    useCallback((v: MessageInput) => sendMessage(v, slugOf(v.productId), key), [slugOf, key]),
    emptyMessage(),
    {
      onSuccess: useCallback(
        (m: SentMessage) => {
          renew();
          say(`Sent to ${m.recipientCount.toLocaleString("en-US")} investor${m.recipientCount === 1 ? "" : "s"}.`);
        },
        [renew],
      ),
    },
  );
  const { setValues, open } = form;

  return {
    notice,
    form: {
      ...form,
      open: () => {
        say(null);
        renew();
        open();
      },
    },
    /** Changing who gets it drops a link that no longer fits them. */
    setAudience: useCallback(
      (audience: AudienceType) => setValues((v: MessageInput) => ({ ...v, audience, link: linkOptions(audience).some((o) => o.value === v.link) ? v.link : "none" })),
      [setValues],
    ),
    links: linkOptions(form.values.audience),
    titleLeft: TITLE_MAX - form.values.title.trim().length,
    bodyLeft: BODY_MAX - form.values.body.trim().length,
  };
}
