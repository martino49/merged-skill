export default function Article() {
  return (
    <article className="prose px-6 py-16">
      <h1 className="text-3xl font-semibold text-zinc-900">Reading a statement, line by line</h1>
      <p className="mt-4 text-base leading-7 tracking-widest text-zinc-700">
        The first pass reads the dates. They arrive in three spellings across four banks, and the
        parser keeps a table rather than a guess. When a date is ambiguous it says so instead of
        choosing quietly, because a quiet choice is a choice you find out about in April.
      </p>
      <p className="mt-4 text-base leading-7 tracking-[0.14em] text-zinc-700">
        The second pass reads the amounts. A negative number is a payment; a parenthesised one is a
        fee the bank has already taken; a zero is a line the import kept on purpose. Nothing here is
        clever. It is the same reading you would do, written down once.
      </p>
      <p className="mt-4 text-base leading-7 tracking-[0.14em] text-zinc-700">
        The third pass reads the descriptions, which are where the bank's own vocabulary shows up. It
        keeps whatever the statement said and adds nothing. A description you can trace back to the
        bank is worth more than one someone cleaned up for you.
      </p>
      <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">Field notes</span>
    </article>
  );
}