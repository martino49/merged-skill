export default function PlanRow() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]">
        <h3 className="text-lg font-semibold text-zinc-900">Starter</h3>
        <p className="mt-2 text-sm text-zinc-600">One zone, five nameservers.</p>
      </div>
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]">
        <h3 className="text-lg font-semibold text-zinc-900">Team</h3>
        <p className="mt-2 text-sm text-zinc-600">Ten zones, shared access.</p>
      </div>
    </div>
  );
}