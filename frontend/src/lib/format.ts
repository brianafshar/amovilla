const nf = new Intl.NumberFormat("fa-IR");
export const faNum = (n: number | string) => nf.format(Number(n));
export const toman = (n: number | null | undefined) => (n == null ? "تماس برای قیمت" : nf.format(n) + " تومان");
/** Convert Persian/Arabic digits to ASCII so numeric inputs can be parsed. */
export function asciiDigits(s: string) {
  return s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}
