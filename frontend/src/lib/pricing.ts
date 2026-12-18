import { toJalaali } from "jalaali-js";
import { addDays, diffNights, toDate } from "./dates";

// Fixed solar holidays as month/day. Lunar and one-off holidays come from the admin's list.
const FIXED = ["1/1", "1/2", "1/3", "1/4", "1/12", "1/13", "3/14", "3/15", "11/22", "12/29"];

/** A night is priced as weekend if it starts on Wednesday, Thursday, Friday or a holiday. */
export function isPeakNight(iso: string, holidays: Set<string>) {
  const d = toDate(iso);
  if ([3, 4, 5].includes(d.getUTCDay())) return true;
  const { jy, jm, jd } = toJalaali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  return FIXED.includes(`${jm}/${jd}`) || holidays.has(`${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`);
}

export function quote(start: string, end: string, base: number, weekend: number | null | undefined, holidays: Set<string>) {
  const nights = diffNights(start, end);
  let peak = 0;
  if (weekend) for (let i = 0; i < nights; i++) if (isPeakNight(addDays(start, i), holidays)) peak++;
  return { nights, peak, normal: nights - peak, total: (nights - peak) * base + peak * (weekend || 0) };
}
