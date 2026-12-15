const FAILED_MESSAGE = "Error 500: the request failed";

export function isMissing(response) {
  return response.status === 404;
}

export default function ZoneList({ zones, status, onRetry }) {
  if (status === "failed") {
    return (
      <div className="rounded-lg border border-zinc-200 p-4">
        <p className="text-sm text-zinc-800">{FAILED_MESSAGE}</p>
        <button type="button" onClick={onRetry} className="mt-2 rounded-md border border-zinc-200 px-2 py-1 text-sm">
          Try again
        </button>
        <pre className="mt-2 overflow-x-auto rounded-md border border-zinc-200 bg-zinc-50 p-2 text-xs text-zinc-600"><code>Error 500: internal server error</code></pre>
        <p className="mt-2 text-sm text-zinc-800">Error 500: the zone list could not be loaded</p>
      </div>
    );
  }
  if (status === "missing") {
    return <p className="text-sm text-zinc-800">404 - Not Found</p>;
  }
  if (!zones.length) {
    return <p className="text-sm text-zinc-800">No zones yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {zones.map((zone) => (
        <li key={zone.id} className="text-sm text-zinc-800">{zone.name}</li>
      ))}
    </ul>
  );
}