export default function Playbook() {
  return (
    <div className="px-6 py-16">
      <section className="mt-8 flex items-baseline gap-4">
        <span className="text-sm tabular-nums text-zinc-400">01</span>
        <h3 className="text-lg font-semibold text-zinc-900">Connect the origin</h3>
      </section>
      <section className="mt-8">
        <h3 className="text-lg font-semibold text-zinc-900">Propagate the config</h3>
        <p className="mt-2 text-sm text-zinc-600">Point the CNAME at the edge and wait for the check.</p>
      </section>
    </div>
  );
}