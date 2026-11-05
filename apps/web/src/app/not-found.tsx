import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container" style={{ paddingBlock: "var(--space-12)" }}>
      <h1>404 — Página no encontrada</h1>
      <p>
        <Link href="/">Volver al inicio</Link>
      </p>
    </section>
  );
}
