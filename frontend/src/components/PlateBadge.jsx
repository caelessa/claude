export default function PlateBadge({ plate }) {
  if (!plate) return <span className="text-slate-450 text-sm">—</span>;
  return (
    <span className="inline-flex items-stretch rounded-md overflow-hidden border border-black/20 font-mono text-sm font-bold shadow-sm">
      <span className="bg-route-green text-white px-1.5 py-0.5 flex items-center text-[10px]">BR</span>
      <span className="bg-white text-asphalt-950 px-2 py-0.5 tracking-widest">{plate}</span>
    </span>
  );
}
