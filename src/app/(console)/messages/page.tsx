import type { Metadata } from "next";
import { NewMessage } from "@/components/messages/NewMessage";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ButtonLink, DataTable, EmptyState, ErrorState, LocalTime, type Column } from "@/components/ui";
import { getMessages } from "@/lib/api/message-data";
import { getAdminProducts } from "@/lib/api/product-data";
import { audienceText } from "@/lib/messages/form";
import type { MessageProduct, SentMessage } from "@/types/messages";

export const metadata: Metadata = { title: "Messages" };

const PATH = "/messages";
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Messages to investors (flow F16, A111): a notification in the investor
 * app, to everyone or a group. Each is counted before it is sent, and can't
 * be taken back.
 */
export default function MessagesPage({ searchParams }: PageProps<"/messages">) {
  return <SignedIn area="admin" permission="message.send">{() => <Messages searchParams={searchParams} />}</SignedIn>;
}

async function Messages({ searchParams }: { searchParams: PageProps<"/messages">["searchParams"] }) {
  const cursor = first((await searchParams).cursor)?.slice(0, 500) || null;
  const [sent, approved] = await Promise.all([getMessages(cursor), getAdminProducts({ status: "approved", q: null, sort: null, cursor: null, limit: 100 }, "reviewStatus")]);
  const products: MessageProduct[] = approved.ok ? approved.data.data.map((p) => ({ id: p.id, slug: p.slug, name: p.name, companyName: p.company.name })) : [];
  const names = new Map(products.map((p) => [p.id, p.name]));

  const columns: Column<SentMessage>[] = [
    {
      key: "message",
      header: "Message",
      cell: (m) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{m.title}</span>
          <span className="text-[13px] text-ink-500">{m.body}</span>
        </span>
      ),
    },
    { key: "to", header: "To", cell: (m) => audienceText(m.audience, m.audience.productId ? names.get(m.audience.productId) : null) },
    { key: "count", header: "Investors", cell: (m) => m.recipientCount.toLocaleString("en-US"), numeric: true },
    { key: "by", header: "Sent by", cell: (m) => m.sentBy?.name ?? "—", hideOnPhone: true },
    { key: "when", header: "Sent", cell: (m) => <LocalTime iso={m.sentAt} />, hideOnPhone: true },
  ];

  return (
    <ConsolePage>
      <PageHeader title="Messages" meta="A notification in the investor app. Title up to 60 characters, message up to 140, plain text. A sent message can't be taken back." />
      <div className="mt-6 flex flex-col gap-6">
        <NewMessage products={products} />
        {!approved.ok && <ErrorState title="Products didn't load" message={`${approved.error.message} Messages to a product's investors can't be sent until they do.`} />}
        {sent.ok ? (
          <>
            <DataTable
              caption="Sent messages"
              columns={columns}
              rows={sent.data.data}
              rowKey={(m) => m.id}
              empty={<EmptyState icon="mail" title="No messages yet">Messages you send to investors show here.</EmptyState>}
            />
            {sent.data.nextCursor && (
              <div>
                <ButtonLink href={`${PATH}?cursor=${encodeURIComponent(sent.data.nextCursor)}`}>Older messages</ButtonLink>
              </div>
            )}
          </>
        ) : (
          <ErrorState title="Sent messages didn't load" message={sent.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
