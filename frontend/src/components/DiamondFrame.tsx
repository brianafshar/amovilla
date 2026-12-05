import type { ReactNode } from "react";

/** Terra signature: photo clipped into a rounded hexagon/diamond, with a dotted orbit and a lime marker. */
export default function DiamondFrame({ src, alt, className = "", children }: { src: string; alt: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`relative aspect-[1/1.1] ${className}`}>
      <svg className="pointer-events-none absolute -inset-[7%] size-[114%] text-line" viewBox="0 0 100 100" fill="none" aria-hidden>
        <circle cx="50" cy="50" r="48.5" stroke="currentColor" strokeWidth=".35" strokeDasharray="1 2.2" />
        <circle cx="86" cy="16" r="2.2" fill="#C8F26B" stroke="#111" strokeWidth=".4" />
      </svg>
      <svg viewBox="0 0 100 110" className="absolute inset-0 size-full" role="img" aria-label={alt}>
        <defs><clipPath id="amv-diamond"><path d="M50 2 Q54 2 57 4 L93 25 Q98 28 98 34 L98 76 Q98 82 93 85 L57 106 Q54 108 50 108 Q46 108 43 106 L7 85 Q2 82 2 76 L2 34 Q2 28 7 25 L43 4 Q46 2 50 2 Z" /></clipPath></defs>
        <image href={src} width="100" height="110" preserveAspectRatio="xMidYMid slice" clipPath="url(#amv-diamond)" />
      </svg>
      {children}
    </div>
  );
}
