export default function ZoneRow({ zone, onRename }) {
  return (
    <li className="group relative flex items-center justify-between gap-3 rounded-lg border border-zinc-200 p-3">
      <span className="text-sm text-zinc-900">{zone.name}</span>
      <div className="relative">
        <span className="peer text-xs text-zinc-500">Updated {zone.updated}</span>
        <span className="invisible absolute left-0 top-5 rounded bg-zinc-900 px-2 py-1 text-xs text-white peer-hover:visible">
          Changes take a minute to reach every device.
        </span>
      </div>
      <button
        type="button"
        onClick={() => onRename(zone.id)}
        className="opacity-0 transition group-hover:opacity-100"
      >
        Rename
      </button>
    </li>
  );
}