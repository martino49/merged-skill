export default function Hero() {
  return (
    <main className="px-6 py-24">
      <section className="hero-headline">
        <h1 className="text-5xl font-semibold text-zinc-900">Ledger, but calmer</h1>
        <span className="ml-1 inline-block h-6 w-0.5 animate-blink bg-emerald-500" aria-hidden="true" />
      </section>
      <p className="mt-6 text-base text-zinc-700">
        The invoice writes itself while you work. Nothing to prompt, nothing to wait for.
      </p>
    </main>
  );
}