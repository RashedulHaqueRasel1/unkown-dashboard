import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * A list as a table on desktop and as cards on phones (plan, section 7, rule
 * 3). Rows are 44px or taller, text 14px, money right-aligned in tabular
 * figures. A row with `href` opens with a stretched link, so the whole row is
 * one tap target and still one link for screen readers.
 */
export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Right-aligned, tabular figures: for money and counts. */
  numeric?: boolean;
  /** Hidden in the phone card (the first column is always its title). */
  hideOnPhone?: boolean;
  className?: string;
};

export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  href,
  empty,
}: {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  href?: (row: T) => string;
  empty: ReactNode;
}) {
  if (rows.length === 0) return <div className="rounded-2xl border border-ink-900/10">{empty}</div>;
  const [lead, ...rest] = columns;

  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-ink-900/10 md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-ink-900/10 bg-sand-50">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn("label-mono h-11 px-4 font-medium whitespace-nowrap text-ink-500", c.numeric && "text-right", c.className)}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-900/10">
            {rows.map((row) => (
              <tr key={rowKey(row)} className={cn("relative", href && "hover:bg-sand-50")}>
                {columns.map((c, i) => (
                  <td key={c.key} className={cn("h-11 px-4 py-2.5 align-middle text-ink-700", c.numeric && "text-right tabular", i === 0 && "font-medium text-ink-900", c.className)}>
                    {i === 0 && href ? (
                      <Link href={href(row)} data-shortcut="row" className="after:absolute after:inset-0 hover:underline focus-visible:after:outline-2 focus-visible:after:outline-lime-500">
                        {c.cell(row)}
                      </Link>
                    ) : (
                      c.cell(row)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden" aria-label={caption}>
        {rows.map((row) => (
          <li key={rowKey(row)} className="relative rounded-2xl border border-ink-900/10 p-4">
            <p className="font-medium text-ink-900">
              {href ? (
                <Link href={href(row)} data-shortcut="row" className="after:absolute after:inset-0">
                  {lead.cell(row)}
                </Link>
              ) : (
                lead.cell(row)
              )}
            </p>
            <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
              {rest
                .filter((c) => !c.hideOnPhone)
                .map((c) => (
                  <div key={c.key} className="contents">
                    <dt className="text-ink-500">{c.header}</dt>
                    <dd className={cn("text-ink-900", c.numeric && "tabular")}>{c.cell(row)}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
