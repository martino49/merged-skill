export default function ZoneRow({ zone, onRename }) {
  return (
    <li className="group relative flex items-center justify-between gap-3 rounded-lg border border-zinc-200 p-3">
      <span className="text-sm text-zinc-900">{zone.name}</span>
      <div className="relative">
        <span className="peer text-xs text-zinc-500">Updated {zone.updated}</span>
        <span className="absolute left-0 top-5 scale-95 rounded bg-zinc-900 px-2 py-1 text-xs text-white transition-transform group-hover:scale-100 group-focus-within:scale-100">
          Changes take a minute to reach every device.
        </span>
      </div>
      <button
        type="button"
        onClick={() => onRename(zone.id)}
        className="rounded-md border border-zinc-200 px-2 py-1 text-sm text-zinc-700"
      >
        Rename
      </button>
    </li>
  );
}