// A placeholder until step 1 of the build order (docs/admin/admin-dashboard-plan.md,
// section 12) adds login and the console shell.
export default function Home() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col justify-center gap-4 px-4 py-20 sm:px-6 lg:px-10">
      <p className="label-mono flex items-center gap-2 text-ink-400">
        <span aria-hidden className="size-1.5 bg-pine-500" />
        Vestora console
      </p>
      <h1 className="text-2xl font-semibold">Admin and company console</h1>
      <p className="max-w-prose text-ink-500">
        Sign-in and the console shell come next. See the build order in the admin dashboard plan.
      </p>
    </main>
  );
}
