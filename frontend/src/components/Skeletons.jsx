export function EventCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 motion-safe:animate-pulse"
    >
      <div className="aspect-[16/10] bg-slate-200" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-3/4 rounded bg-slate-200" />
        <div className="h-4 w-1/2 rounded bg-slate-200" />
        <div className="h-4 w-2/3 rounded bg-slate-200" />
        <div className="h-10 w-full rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}

export function BookingCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex gap-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200 motion-safe:animate-pulse"
    >
      <div className="h-16 w-16 shrink-0 rounded-xl bg-slate-200" />
      <div className="flex-1 space-y-3">
        <div className="h-5 w-1/2 rounded bg-slate-200" />
        <div className="h-4 w-2/3 rounded bg-slate-200" />
        <div className="h-4 w-1/3 rounded bg-slate-200" />
      </div>
    </div>
  );
}