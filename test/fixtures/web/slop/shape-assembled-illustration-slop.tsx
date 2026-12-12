export default function Hero() {
  return (
    <section className="px-6 py-16">
      <svg viewBox="0 0 480 320" className="h-80 w-full" role="img" aria-label="A network of services">
        <rect x="12" y="12" width="456" height="296" rx="24" fill="#f4f4f5" />
        <circle cx="96" cy="112" r="28" fill="#e4e4e7" />
        <circle cx="240" cy="112" r="28" fill="#e4e4e7" />
        <circle cx="384" cy="112" r="28" fill="#e4e4e7" />
        <rect x="80" y="180" width="320" height="12" rx="6" fill="#d4d4d8" />
        <rect x="80" y="212" width="240" height="12" rx="6" fill="#d4d4d8" />
        <path d="M96 140 L96 180 L240 180 L240 140" fill="none" stroke="#a1a1aa" strokeWidth="2" />
        <path d="M384 140 L384 180 L320 180" fill="none" stroke="#a1a1aa" strokeWidth="2" />
        <polygon points="240,60 268,100 212,100" fill="#d4d4d8" />
        <ellipse cx="240" cy="264" rx="120" ry="20" fill="#e4e4e7" />
        <line x1="40" y1="280" x2="440" y2="280" stroke="#d4d4d8" />
      </svg>
    </section>
  );
}