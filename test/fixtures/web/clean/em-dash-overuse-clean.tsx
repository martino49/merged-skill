export default function Notes() {
  return (
    <article className="prose px-6 py-16">
      <h2 className="text-2xl font-semibold text-zinc-900">Why the ledger is quiet</h2>
      <p className="mt-4 text-base leading-7 text-zinc-700">
        The first version told you everything. The second one kept a changelog you never opened,
        which was useful to us and invisible to you. The third settled on one line when a number
        moves -- and nothing at all when it does not.
      </p>
      <p className="mt-4 text-base leading-7 text-zinc-700">
        We tested three registers before this one. The loudest lost data; the quietest lost the
        thread. This one keeps the thread -- it is the reason the export carries the account name
        beside every line, and the reason nothing else on the page competes with it.
      </p>
      <p className="mt-4 text-base leading-7 text-zinc-700">
        Bookkeeping software has a long memory. The ledger remembers what the interface forgets --
        which is why the import screen states its source, and why the reconciliation page never
        hides a difference behind a summary line.
      </p>
    </article>
  );
}