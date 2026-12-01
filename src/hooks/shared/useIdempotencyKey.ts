"use client";

import { useState } from "react";
import { newUuid } from "@/lib/utils/uuid";

/**
 * A fresh Idempotency-Key for one money-moving attempt. The same key is
 * kept while the investor retries that attempt (a timeout, a double tap),
 * and `renew` makes a new one when they start a different attempt.
 */
export function useIdempotencyKey() {
  const [key, setKey] = useState(newUuid);
  return { key, renew: () => setKey(newUuid()) };
}
