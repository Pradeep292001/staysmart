export default function StayCardSkeleton() {
  return (
    <div className="card-elevated rounded-lg overflow-hidden">
      <div className="relative h-[192px] bg-gray-200/40 dark:bg-slate-700/40 animate-pulse" />

      <div className="p-[16px]">
        <div className="mb-[16px]">
          <div className="mb-[8px]">
            <div className="h-[38px] w-[140px] bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
          </div>
          <div className="h-[24px] w-[80px] bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
        </div>

        <div className="flex items-start justify-between gap-[8px] mb-[8px]">
          <div className="h-[20px] w-[160px] bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
          <div className="h-[20px] w-[40px] bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
        </div>

        <div className="h-[16px] w-[180px] bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse mb-[12px]" />

        <div className="flex items-center gap-[8px]">
          <div className="h-[24px] w-[60px] bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
          <div className="h-[24px] w-[50px] bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
          <div className="h-[24px] w-[70px] bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
        </div>
      </div>
    </div>
  );
}
