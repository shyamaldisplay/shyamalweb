export function ProductCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
      <div className="h-[180px] animate-pulse bg-[#F1F5F9]" />
      <div className="flex flex-1 flex-col p-4">
        <div className="h-3 w-24 animate-pulse rounded bg-[#E2E8F0]" />
        <div className="mt-2 h-4 w-4/5 animate-pulse rounded bg-[#E2E8F0]" />
        <div className="mt-3 min-h-[42px] space-y-2">
          <div className="h-3 w-2/3 animate-pulse rounded bg-[#F1F5F9]" />
          <div className="flex gap-1.5">
            <div className="h-4 w-4 animate-pulse rounded-full bg-[#F1F5F9]" />
            <div className="h-4 w-4 animate-pulse rounded-full bg-[#F1F5F9]" />
          </div>
        </div>
        <div className="mt-auto pt-3">
          <div className="h-5 w-28 animate-pulse rounded bg-[#E2E8F0]" />
          <div className="mt-3 flex gap-2">
            <div className="h-10 flex-1 animate-pulse rounded-[8px] bg-[#F1F5F9]" />
            <div className="h-10 w-24 animate-pulse rounded-[8px] bg-[#F1F5F9]" />
          </div>
        </div>
      </div>
    </div>
  );
}
