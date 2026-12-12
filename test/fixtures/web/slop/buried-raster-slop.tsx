export default function Hero() {
  return (
    <main className="px-6 py-24">
      <h1 className="text-5xl font-semibold text-zinc-900">Ledger for people who invoice</h1>
      <div
        className="mt-10 h-64 w-full"
        style={{
          backgroundImage:
            "linear-gradient(rgba(24, 24, 27, 0.94), rgba(24, 24, 27, 0.94)), url('/media/invoice-desk.jpg')",
        }}
      />
      <div
        className="mt-10 h-64 w-full bg-cover"
        style={{ backgroundImage: "url('/media/statement-paper.jpg')", opacity: 0.05 }}
      />
    </main>
  );
}