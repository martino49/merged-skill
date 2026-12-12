export default function Landing() {
  return (
    <main className="px-6 py-24">
      <h1 className="text-5xl font-semibold text-zinc-900">Ledger for people who invoice</h1>
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-zinc-900">It remembers the numbers</h2>
        <p className="mt-2 text-sm text-zinc-600">Every statement you have ever imported. No retyping.</p>
      </section>
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-zinc-900">It sends the invoice</h2>
        <p className="mt-2 text-sm text-zinc-600">Not a feature. A promise kept on the date you set.</p>
      </section>
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-zinc-900">It stops asking</h2>
        <p className="mt-2 text-sm text-zinc-600">Agreed once, then quiet. No reminders.</p>
      </section>
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-zinc-900">It stays out of the way</h2>
        <p className="mt-2 text-sm text-zinc-600">Just the numbers. Nothing else.</p>
      </section>
    </main>
  );
}