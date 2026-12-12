export default function Hero() {
  return (
    <main className="px-6 py-24">
      <h1 className="text-5xl font-semibold text-zinc-900">Ledger for people who invoice</h1>
      <div
        className="mt-10 h-64 w-full bg-cover"
        style={{
          backgroundImage:
            "linear-gradient(rgba(24, 24, 27, 0.35), rgba(24, 24, 27, 0.55)), url('/media/invoice-desk.jpg')",
        }}
      />
      <div
        className="mt-10 h-64 w-full bg-cover"
        style={{ backgroundImage: "url('/media/statement-paper.jpg')", opacity: 0.85 }}
      />
      <img className="mt-10 h-64 w-full object-cover" src="/media/invoice-desk.jpg" alt="A desk with an invoice on it" />
    </main>
  );
}