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
        <p className="mt-2 text-sm text-zinc-600">It goes out on the date you set, with the account name on it.</p>
      </section>
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-zinc-900">It stops asking</h2>
        <p className="mt-2 text-sm text-zinc-600">You agree the numbers once, and the ledger remembers them after that.</p>
      </section>
      <p className="mt-10 text-sm text-zinc-600">Simple. That is the whole pitch.</p>
    </main>
  );
}