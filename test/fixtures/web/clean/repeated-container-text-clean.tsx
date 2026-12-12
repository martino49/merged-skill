export default function StatusPanel() {
  return (
    <section className="rounded-xl border border-zinc-200 p-6">
      <h2 className="text-lg font-semibold text-zinc-900">Region status</h2>
      <dl className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <dt className="text-zinc-500">Region</dt>
          <dd className="text-zinc-900">us-east</dd>
        </div>
        <div className="flex items-center justify-between text-sm">
          <dt className="text-zinc-500">Latency</dt>
          <dd className="text-zinc-900">42 ms</dd>
        </div>
      </dl>
    </section>
  );
}