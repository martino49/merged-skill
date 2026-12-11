export default function StripedPanel() {
  return (
    <div className="bg-[repeating-linear-gradient(45deg,#e4e4e7_0_4px,#ffffff_4px_8px)] px-6 py-10">
      <h2 className="text-lg font-semibold text-zinc-900">Capacity</h2>
      <p className="mt-2 text-sm text-zinc-600">Zones in use against the plan allowance.</p>
    </div>
  );
}