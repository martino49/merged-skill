// Fixture for the batch-3 over-reach regression (marketing-buzzword): the
// four phrases this task removed from the port's list because ordinary
// engineering prose uses them - "a deep dive into the color pipeline", "we
// delve into token naming", "dive deep on scales", "built to scale from day
// one" - plus one genuine buzzword as the control. The control line is the
// only line this port may charge: the four removed phrases must stay quiet,
// and a live matcher is what tells the two apart.
export default function PipelineNotes() {
  return (
    <article className="prose">
      <p>
        This post is a deep dive into the color pipeline. We delve into token naming and
        dive deep on scales, and the whole thing is built to scale from day one.
      </p>
      <p className="mt-4 text-lg text-zinc-600">
        Every token in that pipeline is world-class work, and the crew shipped it in a week.
      </p>
      <p className="mt-2 text-sm text-zinc-500">
        The pipeline states one hue per token and one job per surface.
      </p>
    </article>
  );
}