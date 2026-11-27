import { Block, PageStatus } from "@/components/Skeleton";
export default function Loading() {
  return (
    <div className="mx-auto max-w-[1280px] px-3 pb-6 pt-24 sm:px-6 sm:pt-28" aria-busy="true">
      <PageStatus />
      <Block className="mb-3 h-8 w-2/3 !rounded-full" /><Block className="mb-6 h-4 w-40 !rounded-full" />
      <Block className="h-[260px] sm:h-[420px] md:h-[480px] !rounded-xl2" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px]"><div className="space-y-6"><Block className="h-64" /><Block className="h-48" /></div><Block className="h-96" /></div>
    </div>
  );
}
