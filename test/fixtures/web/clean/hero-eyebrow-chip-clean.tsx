export default function Hero() {
  return (
    <main className="px-6 py-24">
      <h1 className="text-5xl font-semibold text-zinc-900">Zones, at the edge</h1>
      <p className="mt-4 max-w-prose text-base text-zinc-600">Every request served from the closest region.</p>
      <p className="text-base uppercase text-zinc-700">Available</p>
      <h2 className="mt-2 text-2xl font-semibold text-zinc-900">Region status</h2>
      <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-800">Live</span>
    </main>
  );
}