const requiredEnv = [
  "DATABASE_URL",
  "NEXTAUTH_SECRET",
  "NEXTAUTH_URL",
  "SMTP_HOST",
  "SMTP_USER",
  "SMTP_FROM",
  "NEXT_PUBLIC_APP_URL",
];

export default function AdminSettingsPage() {
  const envChecks = requiredEnv.map((key) => ({
    key,
    set: Boolean(process.env[key]),
  }));

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Configuration
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Platform settings
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Review environment readiness and quick links to documentation.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">
          Environment variables
        </h2>
        <p className="text-sm text-gray-500">
          Values are sourced from the current server process.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {envChecks.map((item) => (
            <div
              key={item.key}
              className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {item.key}
              </p>
              <p
                className={`mt-2 text-sm font-semibold ${
                  item.set ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {item.set ? "Configured" : "Missing"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">
          Reference docs
        </h2>
        <p className="text-sm text-gray-500">
          Use the internal playbook files to keep implementation aligned.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {DOC_LINKS.map((doc) => (
            <div
              key={doc.title}
              className="rounded-xl border border-gray-100 px-4 py-3 text-left"
            >
              <p className="text-sm font-semibold text-gray-900">{doc.title}</p>
              <p className="text-xs text-gray-500">{doc.summary}</p>
              <p className="mt-1 text-[11px] font-mono text-gray-400">
                {doc.path}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

const DOC_LINKS = [
  {
    title: "System Overview",
    path: "docs/01_SYSTEM_OVERVIEW.md",
    summary: "Architecture, modules, and cross-cutting concerns.",
  },
  {
    title: "API Routes",
    path: "docs/05_API_ROUTES.md",
    summary: "Contract for every HTTP endpoint.",
  },
  {
    title: "Filtering Logic",
    path: "docs/06_FILTERING_LOGIC.md",
    summary: "JSONB attribute model and search rules.",
  },
  {
    title: "RBAC System",
    path: "docs/09_RBAC_SYSTEM.md",
    summary: "Role hierarchy and guardrails.",
  },
];

