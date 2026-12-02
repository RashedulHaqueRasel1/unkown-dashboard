"use client";

import { useApplicationDecisions } from "@/hooks/applications/useApplicationDecisions";
import { Button, Dialog, Field, Notice, Panel, Select, TextArea, TextInput, errorProps } from "@/components/ui";
import type { ApplicationDetail } from "@/types/companies";

/**
 * The decision on an open application (flow F2): approve and invite the
 * owner, ask for more information, reject, or close as a duplicate. Each
 * opens a dialog that says what will happen; whatever the company will read
 * is marked "The company sees this."
 */
export function ApplicationDecisions({ application }: { application: ApplicationDetail }) {
  const { approve, askInfo, reject, duplicate } = useApplicationDecisions(application, application.duplicates[0]?.id ?? null);
  const name = application.company.name;

  return (
    <Panel title="Your decision">
      <div className="flex flex-wrap gap-2">
        <Button tone="primary" onClick={approve.open} data-shortcut="approve" aria-keyshortcuts="a">
          Approve and invite the owner
        </Button>
        <Button onClick={askInfo.open}>Ask for more information</Button>
        <Button onClick={reject.open} data-shortcut="reject" aria-keyshortcuts="r">
          Reject
        </Button>
        {application.duplicates.length > 0 && <Button onClick={duplicate.open}>Close as a duplicate</Button>}
      </div>

      <Dialog
        open={approve.isOpen}
        onClose={approve.close}
        title={`Approve ${name}?`}
        error={approve.error}
        onSubmit={approve.submit}
        actions={
          <>
            <Button onClick={approve.close}>Keep it open</Button>
            <Button type="submit" tone="primary" busy={approve.pending} busyLabel="Approving…">
              Approve and send invite
            </Button>
          </>
        }
      >
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>The company is created from this application.</li>
          <li>The owner gets an email invite, valid for 7 days.</li>
          <li>Nothing shows to investors until a product is published.</li>
        </ul>
        <Field id="approve-email" label="Owner's email address" error={approve.fieldErrors.ownerEmail}>
          <TextInput id="approve-email" type="email" value={approve.values.ownerEmail} onChange={(e) => approve.setValue("ownerEmail", e.target.value)} {...errorProps("approve-email", approve.fieldErrors.ownerEmail)} />
        </Field>
        <Field id="approve-name" label="Owner's name" error={approve.fieldErrors.ownerName}>
          <TextInput id="approve-name" value={approve.values.ownerName} onChange={(e) => approve.setValue("ownerName", e.target.value)} {...errorProps("approve-name", approve.fieldErrors.ownerName)} />
        </Field>
        <Field id="approve-reason" label="Note for the audit log (optional)" error={approve.fieldErrors.reason}>
          <TextArea id="approve-reason" rows={2} value={approve.values.reason} onChange={(e) => approve.setValue("reason", e.target.value)} {...errorProps("approve-reason", approve.fieldErrors.reason)} />
        </Field>
      </Dialog>

      <Dialog
        open={askInfo.isOpen}
        onClose={askInfo.close}
        title="Ask for more information"
        error={askInfo.error}
        onSubmit={askInfo.submit}
        actions={
          <>
            <Button onClick={askInfo.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={askInfo.pending} busyLabel="Sending…">
              Send to {application.contact.fullName}
            </Button>
          </>
        }
      >
        <p className="text-sm">
          The application waits for the company. When they apply again from {application.contact.email}, it comes back to the list.
        </p>
        <Field id="ask-message" label="What do you need?" hint="The company sees this. 10 to 2,000 characters." error={askInfo.fieldErrors.message}>
          <TextArea id="ask-message" rows={5} value={askInfo.values.message} onChange={(e) => askInfo.setValue("message", e.target.value)} {...errorProps("ask-message", askInfo.fieldErrors.message)} />
        </Field>
      </Dialog>

      <Dialog
        open={reject.isOpen}
        onClose={reject.close}
        title={`Reject ${name}?`}
        error={reject.error}
        onSubmit={reject.submit}
        actions={
          <>
            <Button onClick={reject.close}>Keep it open</Button>
            <Button type="submit" tone="danger" busy={reject.pending} busyLabel="Rejecting…">
              Reject application
            </Button>
          </>
        }
      >
        <Notice tone="caution">The company sees this reason in an email. Write it for them.</Notice>
        <Field id="reject-reason" label="Reason" error={reject.fieldErrors.reason}>
          <TextArea id="reject-reason" rows={4} value={reject.values.reason} onChange={(e) => reject.setValue("reason", e.target.value)} {...errorProps("reject-reason", reject.fieldErrors.reason)} />
        </Field>
      </Dialog>

      <Dialog
        open={duplicate.isOpen}
        onClose={duplicate.close}
        title="Close as a duplicate?"
        error={duplicate.error}
        onSubmit={duplicate.submit}
        actions={
          <>
            <Button onClick={duplicate.close}>Keep it open</Button>
            <Button type="submit" tone="primary" busy={duplicate.pending} busyLabel="Closing…">
              Close as a duplicate
            </Button>
          </>
        }
      >
        <p className="text-sm">No email is sent. The application stays in the list as “Duplicate”.</p>
        <Field id="duplicate-of" label="It duplicates" error={duplicate.fieldErrors.duplicateOfId}>
          <Select id="duplicate-of" value={duplicate.values.duplicateOfId} onChange={(e) => duplicate.setValue("duplicateOfId", e.target.value)}>
            {application.duplicates.map((d) => (
              <option key={d.id} value={d.id}>
                {d.kind === "company" ? "Company" : "Application"}: {d.name}
              </option>
            ))}
          </Select>
        </Field>
      </Dialog>
    </Panel>
  );
}
