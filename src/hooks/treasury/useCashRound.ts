"use client";

import { useState } from "react";
import type { RoundFunding } from "@/types/treasury";

/** Which round Pay and Add dollars record against on a company's page; the first round until another is picked. */
export function useCashRound(rounds: RoundFunding[]) {
  const [productId, setProductId] = useState(rounds[0]?.productId ?? "");
  const round = rounds.find((r) => r.productId === productId) ?? rounds[0] ?? null;
  return { round, choose: setProductId };
}
