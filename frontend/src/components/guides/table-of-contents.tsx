interface TableOfContentsProps {
  sections: Array<{ id: string; title: string }>;
}

function TableOfContents({ sections }: TableOfContentsProps) {
  return (
    <nav
      aria-label="Table of contents"
      className="mb-8 rounded-lg border border-border bg-muted/30 p-6"
    >
      <h2 className="font-display mb-3 text-lg font-semibold">In this guide</h2>
      <ol className="space-y-2">
        {sections.map((section, i) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="text-sm text-muted-foreground hover:text-primary"
            >
              {i + 1}. {section.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export { TableOfContents };
