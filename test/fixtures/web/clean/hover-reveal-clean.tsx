export default function ZoneRow({ zone, onRename }) {
  return (
    <li className="relative flex items-center justify-between gap-3 rounded-lg border border-zinc-200 p-3">
      <span className="text-sm text-zinc-900">{zone.name}</span>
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