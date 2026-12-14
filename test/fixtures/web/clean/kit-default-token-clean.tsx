export default function PlanSummary({ plan }) {
  return (
    <section className="rounded-lg border border-zinc-200 p-6">
      <h2 className="text-lg font-semibold text-zinc-900">{plan.name}</h2>
      <p className="mt-1 text-sm text-slate-500">{plan.tagline}</p>
      <ul className="mt-4 space-y-2">
        {plan.seats.map((seat) => (
          <li key={seat.id} className="text-sm text-zinc-600">
            {seat.name}, {seat.role}
          </li>
        ))}
      </ul>
    </section>
  );
}