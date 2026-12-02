import type { Metadata } from "next";
import Link from "next/link";
import { QuestionList } from "@/components/content/QuestionList";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { getQuestions, type QuestionFilter } from "@/lib/api/content-data";
import { getCompanyProducts } from "@/lib/api/product-data";
import { can } from "@/lib/permissions";
import { requestTime } from "@/lib/utils/clock";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = { title: "Questions" };

const FILTERS: { value: QuestionFilter; label: string }[] = [
  { value: "unanswered", label: "Waiting" },
  { value: "answered", label: "Answered" },
  { value: null, label: "All" },
];

/**
 * Investors' questions on all the company's products (flow F9, A64),
 * unanswered first. Answers publish at once. Waiting is the default view.
 */
export default function QuestionsPage({ searchParams }: PageProps<"/questions">) {
  return <SignedIn area="company" permission="content.write">{({ user }) => <Questions searchParams={searchParams} canModerate={can(user, "content.moderate")} />}</SignedIn>;
}

async function Questions({ searchParams, canModerate }: { searchParams: PageProps<"/questions">["searchParams"]; canModerate: boolean }) {
  const query = await searchParams;
  const status: QuestionFilter = query.status === "answered" ? "answered" : query.status === "all" ? null : "unanswered";
  const [res, products, now] = await Promise.all([getQuestions({ status }), getCompanyProducts(), requestTime()]);
  // A64 may leave out the product's name; the company's own list fills it in.
  const names = new Map(products.ok ? products.data.map((p) => [p.id, p.name]) : []);
  const questions = res.ok ? res.data.map((q) => ({ ...q, productName: q.productName ?? names.get(q.productId) ?? null })) : [];

  return (
    <ConsolePage>
      <PageHeader title="Questions" meta="Answer within 48 hours. Investors who asked are told when you answer." />
      <nav aria-label="Which questions" className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const current = f.value === status;
          return (
            <Link
              key={f.label}
              href={f.value === "unanswered" ? "/questions" : `/questions?status=${f.value ?? "all"}`}
              aria-current={current ? "page" : undefined}
              className={cn("inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium", current ? "border-pine-900 bg-pine-900 text-white" : "border-ink-900/15 text-ink-700 hover:border-ink-900/30")}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6">
        {res.ok ? (
          <QuestionList
            questions={questions}
            canAnswer
            canModerate={canModerate}
            now={now}
            showProduct
            emptyText={status === "unanswered" ? "Nothing is waiting for an answer." : "When investors ask about your products, their questions show here."}
          />
        ) : (
          <ErrorState title="Questions didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
