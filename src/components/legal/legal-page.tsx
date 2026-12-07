import type { LegalDoc } from "@/lib/legal";

/** Shared layout for /villkor and /integritet: title, contents, then the sections. */
export function LegalPage({ doc, contentsLabel }: { doc: LegalDoc; contentsLabel: string }) {
  return (
    <div className="container-page py-12 sm:py-16">
      <article className="mx-auto max-w-3xl">
        <header className="space-y-4 border-b pb-8">
          <p className="text-sm font-bold tracking-wide text-brand-strong uppercase">UF-Torget</p>
          <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{doc.title}</h1>
          <p className="text-lg text-pretty text-muted-foreground">{doc.intro}</p>
          <p className="text-sm text-muted-foreground">{doc.updated}</p>
        </header>

        <nav aria-label={contentsLabel} className="mt-8 rounded-3xl border bg-card p-6">
          <p className="text-sm font-bold">{contentsLabel}</p>
          <ol className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {doc.sections.map((section, index) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="font-semibold text-brand-strong hover:underline">
                  {index + 1}. {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {doc.sections.map((section, index) => (
          <section key={section.id} id={section.id} className="mt-10 scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-extrabold tracking-tight">
              {index + 1}. {section.title}
            </h2>
            {section.blocks.map((block, blockIndex) =>
              typeof block === "string" ? (
                <p key={blockIndex} className="leading-relaxed text-pretty text-foreground/85">
                  {block}
                </p>
              ) : (
                <ul key={blockIndex} className="grid list-disc gap-2 pl-5 leading-relaxed text-foreground/85 marker:text-brand">
                  {block.list.map((item) => (
                    <li key={item} className="text-pretty">
                      {item}
                    </li>
                  ))}
                </ul>
              ),
            )}
          </section>
        ))}
      </article>
    </div>
  );
}
