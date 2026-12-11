export default function QueuePanel() {
  return (
    <ul className="space-y-2">
      <li className="flex items-center gap-3">
        <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
        <span className="text-sm text-zinc-700">Build queue</span>
      </li>
    </ul>
  );
}