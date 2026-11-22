import { imgUrl } from "@/lib/util";

/** Terra signature: photo inside a diamond/chevron frame, notch triangle with caption, dotted orbit with a lime marker. */
export default function DiamondFrame({ seed, scene, caption, className = "" }: { seed: string; scene: string; caption?: string; className?: string }) {
  return (
    <div className={`relative mx-auto aspect-[1/1.1] w-full max-w-[420px] ${className}`}>
      <svg className="absolute -inset-6 h-[calc(100%+3rem)] w-[calc(100%+3rem)]" viewBox="0 0 100 100" fill="none" aria-hidden>
        <circle cx="50" cy="50" r="48" stroke="#D5D5D5" strokeWidth=".35" className="dotted-curve" />
        <circle cx="86" cy="22" r="1.8" fill="#C8F26B" stroke="#111" strokeWidth=".3" />
      </svg>
      <div className="frame-diamond absolute inset-0 overflow-hidden bg-surface-alt">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imgUrl(seed, scene)} alt="" className="h-full w-full object-cover" />
      </div>
      {caption && (
        <div className="absolute bottom-[8%] start-[6%] max-w-[55%] rounded-md2 bg-surface px-4 py-3 text-[13px] font-medium leading-snug shadow-float">{caption}</div>
      )}
    </div>
  );
}
