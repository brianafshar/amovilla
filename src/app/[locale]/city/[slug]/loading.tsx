import { Block, CardSkeleton, PageStatus } from "@/components/Skeleton";
export default function Loading() {
  return (
    <div className="mx-auto max-w-[1280px] px-3 pb-6 pt-24 sm:px-6 sm:pt-28" aria-busy="true">
      <PageStatus />
      <Block className="mb-3 h-10 w-72 !rounded-full" /><Block className="mb-8 h-4 w-40 !rounded-full" />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Block className="hidden h-[560px] lg:block" />
        <div className="grid grid-cols-1 gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}</div>
      </div>
    </div>
  );
}
