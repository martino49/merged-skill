export default function Hero() {
  return (
    <section className="px-6 py-16">
      <img src="/hero-network.png" alt="A map of the edge network" width={960} height={480} className="w-full rounded-xl" />
      <span className="ml-3 inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M5 12l4 4 10-10" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </span>
    </section>
  );
}