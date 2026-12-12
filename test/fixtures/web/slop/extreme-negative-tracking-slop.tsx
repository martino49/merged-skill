export default function Article() {
  return (
    <article className="prose px-6 py-16">
      <h1 className="text-3xl font-semibold text-zinc-900">Reading a statement, line by line</h1>
      <p className="mt-4 text-base leading-7 tracking-tighter text-zinc-700">
        The first pass reads the dates. They arrive in three spellings across four banks, and the
        parser keeps a table rather than a guess. When a date is ambiguous it says so instead of
        choosing quietly, because a quiet choice is a choice you find out about in April.
      </p>
      <p className="mt-4 text-base leading-7 tracking-tighter text-zinc-700">
        The second pass reads the amounts. A negative number is a payment; a parenthesised one is a
        fee the bank has already taken; a zero is a line the import kept on purpose. Nothing here is
        clever. It is the same reading you would do, written down once.
      </p>
      <ul className="mt-4 list-disc pl-6 text-base leading-7 tracking-tighter text-zinc-700">
        <li>Dates keep their source spelling until you agree one.</li>
        <li>Amounts keep their sign until the statement explains it.</li>
        <li>Anything unresolved waits in the queue, loudly.</li>
      </ul>
    </article>
  );
}