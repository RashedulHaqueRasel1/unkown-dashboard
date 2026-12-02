"use client";

import { useCallback, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { commitImport, importSales, previewCorrection, releaseSales, requestCorrection, saveSales, type CorrectionResult } from "@/actions/sales/sales";
import { useDialogForm } from "@/hooks/shared/useForm";
import { usePreviewForm } from "@/hooks/shared/usePreviewForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { useDisclosure } from "@/hooks/ui/useUi";
import { invalid } from "@/lib/api/errors";
import { csvFileError, emptySalesInput, rowToInput, rowsToSave, type SalesInput } from "@/lib/sales/form";
import { lastEndedPeriod, periodFromInput, periodLabel, periodToInput } from "@/lib/sales/period";
import { formatNumber } from "@/lib/utils/format";
import type { SalesImport, SalesInterval, SalesRow } from "@/types/sales";
import type { ActionResult } from "@/types/shared";

/**
 * The Sales data tab's actions (flows F8, F8a): add or edit a period, upload
 * a CSV, ask for (or, as an admin, apply) a correction to a paid-out period,
 * and release a flagged row. `companyId` is set for an admin who isn't acting
 * as the company.
 */

/** Shows (or, with `null`, clears) the panel's one success message. */
export type Say = (notice: string | null) => void;

type Options = { interval: SalesInterval; companyId?: string; now: number; say: Say };

const badPeriod = (interval: SalesInterval): ActionResult<never> => ({
  ok: false,
  error: invalid({ period: interval === "1d" ? "Choose a day." : "Choose a day and an hour." }),
});

/** "Add data" and "Edit": one period at a time, published at once. */
export function useSalesEntry(productId: string, { interval, companyId, now, say }: Options) {
  const [editing, setEditing] = useState<SalesRow | null>(null);

  const form = useDialogForm(
    useCallback(
      (v: SalesInput) => {
        const period = editing ? editing.period : periodFromInput(v.period, interval);
        if (!period) return Promise.resolve(badPeriod(interval));
        return saveSales(productId, { period, values: v, interval }, companyId);
      },
      [editing, interval, productId, companyId],
    ),
    emptySalesInput(),
    {
      onSuccess: useCallback(
        (row: SalesRow) =>
          say(
            row.flag
              ? `Saved ${periodLabel(row.period, row.interval)}. ${row.flag.message} Investors see it, but payouts wait until an admin checks it.`
              : `Saved ${periodLabel(row.period, row.interval)}. Investors see it now.`,
          ),
        [say],
      ),
    },
  );
  const { open, setValues } = form;

  return {
    form,
    editing,
    startAdd: useCallback(() => {
      setEditing(null);
      say(null);
      open();
      setValues(emptySalesInput(periodToInput(lastEndedPeriod(interval, now), interval)));
    }, [open, setValues, interval, now, say]),
    startEdit: useCallback(
      (row: SalesRow) => {
        setEditing(row);
        say(null);
        open();
        setValues(rowToInput(row, periodToInput(row.period, interval)));
      },
      [open, setValues, interval, say],
    ),
  };
}

/** "Upload CSV": choose a file, see what it would change, then save the good rows (A52, A53). */
export function useSalesImport(productId: string, { companyId, say }: { companyId?: string; say: Say }) {
  const router = useRouter();
  const dialog = useDisclosure();
  const upload = useServerAction(importSales);
  const save = useServerAction(commitImport);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<SalesImport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { show, hide } = dialog;

  const choose = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    setFile(picked);
    setPreview(null);
    setError(picked ? csvFileError({ name: picked.name, type: picked.type, size: picked.size }) : null);
  }, []);

  const check = useCallback(async () => {
    const problem = csvFileError(file ? { name: file.name, type: file.type, size: file.size } : null);
    if (problem || !file) {
      setError(problem);
      return;
    }
    setError(null);
    const body = new FormData();
    body.set("file", file, file.name);
    const res = await upload.run(productId, body, companyId);
    if (res.ok) setPreview(res.data);
    else setError(res.error.fields?.file ?? res.error.message);
  }, [file, upload, productId, companyId]);

  const commit = useCallback(async () => {
    if (!preview) return;
    setError(null);
    const res = await save.run(productId, preview.importId, companyId);
    if (!res.ok) {
      setError(res.error.message);
      // An expired upload can't be saved: start again from the file.
      if (res.error.code === "import_expired") setPreview(null);
      return;
    }
    say(`Saved ${formatNumber(rowsToSave(res.data.summary))} rows from the file. Investors see them now.`);
    hide();
    router.refresh();
  }, [preview, save, productId, companyId, hide, router, say]);

  return {
    isOpen: dialog.open,
    open: useCallback(() => {
      setFile(null);
      setPreview(null);
      setError(null);
      say(null);
      show();
    }, [show, say]),
    close: hide,
    /** Back to choosing a file, keeping the dialog open. */
    again: useCallback(() => {
      setFile(null);
      setPreview(null);
      setError(null);
    }, []),
    fileName: file?.name ?? null,
    choose,
    check,
    checking: upload.pending,
    preview,
    commit,
    saving: save.pending,
    error,
  };
}

type CorrectionValues = SalesInput & { reason: string };

/**
 * "Fix…" on a paid-out period (F8a). An owner sends a request an admin
 * decides; an admin sees who was under- or overpaid first (A55 `dryRun`), then
 * applies it with a fresh code.
 */
export function useCorrection(productId: string, { interval, companyId, direct, say }: { interval: SalesInterval; companyId?: string; direct: boolean; say: Say }) {
  const [row, setRow] = useState<SalesRow | null>(null);
  const input = useCallback((v: CorrectionValues) => ({ period: row?.period ?? "", values: v, reason: v.reason, interval }), [row, interval]);

  const form = usePreviewForm(
    useCallback((v: CorrectionValues) => previewCorrection(productId, input(v), companyId), [productId, input, companyId]),
    useCallback((v: CorrectionValues) => requestCorrection(productId, input(v), companyId), [productId, input, companyId]),
    { ...emptySalesInput(), reason: "" },
    {
      needsPreview: direct,
      onSuccess: useCallback(
        (res: CorrectionResult) =>
          say(res.kind === "request" ? "Correction sent. An admin checks who was paid too much or too little, then decides." : "Corrected. Payouts that used it are settled."),
        [say],
      ),
    },
  );
  const { open, setValues } = form;

  return {
    form,
    row,
    start: useCallback(
      (r: SalesRow) => {
        setRow(r);
        say(null);
        open();
        setValues({ ...rowToInput(r, periodToInput(r.period, interval)), reason: "" });
      },
      [open, setValues, interval, say],
    ),
  };
}

/** An admin releases a flagged row so waiting payouts can use it (A54). */
export function useRelease(productId: string, say: Say) {
  const [row, setRow] = useState<SalesRow | null>(null);
  const form = useDialogForm(
    useCallback((v: { reason: string }) => (row ? releaseSales(productId, row.period, v.reason) : Promise.resolve(noRow)), [productId, row]),
    { reason: "" },
    {
      onSuccess: useCallback(() => {
        if (row) say(`Released ${periodLabel(row.period, row.interval)}. Payouts waiting for it go ahead.`);
      }, [row, say]),
    },
  );
  const { open } = form;
  return {
    form,
    row,
    start: useCallback(
      (r: SalesRow) => {
        setRow(r);
        say(null);
        open();
      },
      [open, say],
    ),
  };
}

/**
 * Everything the Sales data table needs, with one success message for the
 * panel: the latest dialog's, cleared when another dialog opens.
 */
export function useSalesData(productId: string, { interval, companyId, now, direct }: Omit<Options, "say"> & { direct: boolean }) {
  const [notice, say] = useState<string | null>(null);
  return {
    notice,
    entry: useSalesEntry(productId, { interval, companyId, now, say }),
    upload: useSalesImport(productId, { companyId, say }),
    fix: useCorrection(productId, { interval, companyId, direct, say }),
    release: useRelease(productId, say),
  };
}

const noRow = { ok: false as const, error: { code: "not_found", message: "Choose a period first." } };
