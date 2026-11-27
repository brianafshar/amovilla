import { Block, PageStatus } from "@/components/Skeleton";
export default function Loading() {
  return <div className="mx-auto max-w-[1080px] px-3 pt-28 sm:px-6" aria-busy="true"><PageStatus /><Block className="mb-6 h-10 w-48 !rounded-full" /><div className="space-y-4"><Block className="h-40" /><Block className="h-40" /></div></div>;
}
