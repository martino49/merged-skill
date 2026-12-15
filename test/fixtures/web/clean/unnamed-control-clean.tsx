export default function NoticeBanner({ notice, label, onDismiss, onDelete }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-zinc-100 px-4 py-3">
      <p className="text-sm text-zinc-800">{notice}</p>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notice">
        <svg className="h-4 w-4" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
      <a href="/settings">
        <svg className="h-4 w-4" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="5" />
          <path d="M8 1v2M8 13v2M1 8h2M13 8h2" />
        </svg>
        <span className="sr-only">Settings</span>
      </a>
      <a href="/docs"><%= label %></a>
      <button type="button" onClick={() => onDismiss(notice)}>
        {label}
      </button>
      <button type="button" onClick={onDelete}>
        <TrashIcon />
      </button>
    </div>
  );
}