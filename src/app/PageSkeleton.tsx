import { Skeleton } from '@/components/ui/Feedback';

export function PageSkeleton() {
  return (
    <div className="pt-4 md:pt-8" aria-busy="true">
      <Skeleton className="mb-2 h-8 w-48" />
      <Skeleton className="mb-6 h-4 w-64" />
      <Skeleton className="mb-3 h-24 w-full !rounded-[22px]" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-28 !rounded-[22px]" />
        <Skeleton className="h-28 !rounded-[22px]" />
        <Skeleton className="col-span-2 h-40 !rounded-[22px]" />
      </div>
    </div>
  );
}
