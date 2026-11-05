/** Temporary placeholder for routes not implemented yet. Delete when the page is built. */
export function PagePlaceholder({ title, owner }: { title: string; owner: string }) {
  return (
    <section className="container" style={{ paddingBlock: "var(--space-12)" }}>
      <h1>{title}</h1>
      <p>En construcción ({owner}).</p>
    </section>
  );
}
