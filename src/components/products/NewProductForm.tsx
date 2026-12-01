"use client";

import { useNewProduct } from "@/hooks/products/useProductForm";
import { Button, Field, FormError, TextInput, errorProps } from "@/components/ui";

/** A35: a product starts as a draft with just its name; everything else is filled in on its page. */
export function NewProductForm() {
  const form = useNewProduct();
  return (
    <form onSubmit={form.submit} noValidate className="flex max-w-xl flex-col gap-5">
      {form.error && <FormError>{form.error}</FormError>}
      <Field id="new-product-name" label="Product name" hint="Investors see this. You can change it until the product is approved." error={form.fieldErrors.name}>
        <TextInput id="new-product-name" value={form.values.name} onChange={(e) => form.setValue("name", e.target.value)} autoFocus {...errorProps("new-product-name", form.fieldErrors.name)} />
      </Field>
      <div>
        <Button type="submit" tone="primary" busy={form.pending} busyLabel="Creating…">
          Create draft
        </Button>
      </div>
    </form>
  );
}
