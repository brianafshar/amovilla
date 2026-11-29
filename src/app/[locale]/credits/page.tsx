import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { getDict, isLocale } from "@/i18n";

export const dynamic = "force-dynamic";

interface Credit { scene: string; file: string; author: string; authorUrl?: string; sourceUrl?: string; license: string; provider: string }
const safe = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : undefined); // credits come from third-party APIs: never render other schemes

export default function Credits({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const t = getDict(params.locale);
  let credits: Credit[] = [];
  try { credits = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/photos/credits.json"), "utf8")); } catch { /* none yet */ }
  return (
    <div className="mx-auto max-w-[1080px] px-3 pb-6 pt-28 sm:px-6">
      <h1 className="text-3xl font-semibold">{t.ux.creditsTitle}</h1>
      <p className="mt-2 max-w-2xl text-[14px] leading-7 text-muted">{t.ux.creditsIntro}</p>
      {credits.length === 0 ? <div className="card-xl mt-6 p-10 text-center text-muted">{t.ux.creditsEmpty}</div> : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {credits.map((c) => (
            <li key={c.file} className="card-xl flex items-center gap-4 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/photos/${c.file}`} alt="" loading="lazy" className="h-20 w-16 shrink-0 rounded-md2 object-cover" />
              <div className="min-w-0 text-[13px] leading-6">
                <div className="truncate font-medium">{safe(c.authorUrl) ? <a className="underline underline-offset-4" href={safe(c.authorUrl)} rel="noopener noreferrer nofollow">{c.author}</a> : c.author}</div>
                <div className="text-muted">{c.license} · {c.provider}</div>
                {safe(c.sourceUrl) && <a className="text-muted underline underline-offset-4" href={safe(c.sourceUrl)} rel="noopener noreferrer nofollow">source</a>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
