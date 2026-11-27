export function Block({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg2 bg-line/70 ${className}`} />;
}
export function CardSkeleton() {
  return (
    <div className="w-full">
      <Block className="aspect-[3/4]" /><Block className="mt-4 h-4 w-1/3 !rounded-full" /><Block className="mt-3 h-5 w-5/6 !rounded-full" /><Block className="mt-3 h-4 w-2/3 !rounded-full" />
    </div>
  );
}
export function PageStatus() {
  return <span className="sr-only" role="status">…</span>;
}
