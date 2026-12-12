export default function StatusPanel() {
  return (
    <section className="rounded-xl border border-zinc-200 p-6">
      <h2 className="text-lg font-semibold text-zinc-900">Region status</h2>
      <ul className="mt-4 space-y-2">
        <li className="flex items-center justify-between text-sm text-zinc-700">
          <span>Available</span>
          <span className="text-zinc-500">Available</span>
        </li>
        <li className="flex items-center justify-between text-sm text-zinc-700">
          <span>Available</span>
          <span className="text-zinc-500">Available</span>
        </li>
      </ul>
    </section>
  );
}