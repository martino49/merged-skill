export default function ChamferedCard() {
  return (
    <div
      className="h-24 w-full bg-zinc-900"
      style={{ clipPath: 'polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)' }}
    />
  );
}