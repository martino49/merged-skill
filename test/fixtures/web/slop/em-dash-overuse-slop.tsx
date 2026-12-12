export default function Notes() {
  return (
    <article className="prose px-6 py-16">
      <h2 className="text-2xl font-semibold text-zinc-900">Why the ledger is quiet</h2>
      <p className="mt-4 text-base leading-7 text-zinc-700">
        The first version told you everything -- every sync, every import, every field you touched.
        The second version kept a changelog you never opened -- useful to us, invisible to you.
        The third version settled -- one line when a number moves, nothing when it does not.
        It learned your chart of accounts -- and stopped asking about the rest.
        It stopped reporting -- the report is the page you are already looking at.
        It got out of the way -- you open it, you close it, the invoice is sent.
        It stopped summarizing -- the numbers are the summary.
        It learned to wait -- a prompt that arrives late is a interruption; one that never arrives is a tool.
      </p>
    </article>
  );
}