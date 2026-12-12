"use client";

import "./globals.css";
import { PageErrorView } from "@/components/shared/PageErrorView";

/** When even the root layout fails: its own document, then the same error screen. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className="antialiased">
      <body className="flex min-h-dvh flex-col items-center justify-center">
        <title>Something went wrong</title>
        <PageErrorView error={error} retry={retry} />
      </body>
    </html>
  );
}
