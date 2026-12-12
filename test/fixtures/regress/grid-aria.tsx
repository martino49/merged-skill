// Fixture for the batch-3 over-reach regression (codex-grid-background): the
// carve-out reads the class and the inline style - the places that name the
// surface the grid is drawn on. An aria-label, a data attribute or an id says
// nothing about that surface, so the first section below (a decorative grid
// whose aria-label carries the carved word) must still be charged, while the
// second (a grid on an element whose class names a surface the spec reserves
// grid overlays for) must stay quiet, as the spec says.
export default function Background() {
  return (
    <main className="px-6 py-12">
      <section
        className="relative isolate"
        aria-label="canvas overview"
        data-testid="landing-surface"
        id="landing-canvas"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(24, 24, 27, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(24, 24, 27, 0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      >
        <h2 className="text-2xl font-semibold text-zinc-900">Where the regions are</h2>
        <p className="mt-2 text-base text-zinc-600">Every request served from the closest region.</p>
      </section>

      <section
        className="canvas-grid relative isolate mt-8"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(24, 24, 27, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(24, 24, 27, 0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      >
        <h2 className="text-2xl font-semibold text-zinc-900">Network working surface</h2>
        <p className="mt-2 text-base text-zinc-600">The same grid, on the surface that earns it.</p>
      </section>
    </main>
  );
}