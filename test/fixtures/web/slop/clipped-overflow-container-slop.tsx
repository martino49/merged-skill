export default function Nav() {
  return (
    <header className="relative overflow-hidden px-6 py-4">
      <nav className="flex items-center gap-6">
        <a className="text-sm font-semibold text-zinc-900" href="/invoices">Invoices</a>
        <a className="text-sm text-zinc-600" href="/reports">Reports</a>
      </nav>
      <div className="absolute top-full right-4 mt-2 w-48 rounded-md border border-zinc-200 bg-white p-2 shadow-lg">
        <a className="block px-2 py-1 text-sm text-zinc-700" href="/reports/margin">Margin</a>
        <a className="block px-2 py-1 text-sm text-zinc-700" href="/reports/aging">Aging</a>
      </div>
    </header>
  );
}