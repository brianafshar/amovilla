import { Building2, Compass, House } from "lucide-react";

export type Section = "short_stay" | "rent" | "sale";
export type Media = { id: number; media_type: string; media_url: string; alt_text: string; is_cover: boolean; sort_order: number };
export type Property = {
  id: string; slug: string; title: string; section_type: Section; property_type_name: string;
  description: string; city: string; city_name: string; province_name: string; media: Media[];
  attribute_values: { id: number; key: string; label: string; value: unknown }[]; amenity_names: string[];
  base_price_per_night: number | null; weekend_price_per_night?: number | null; extra_guest_price?: number | null; minimum_nights?: number | null; contact_phone?: string; address_public?: string; google_maps_url?: string; latitude?: string | number | null; longitude?: string | number | null; monthly_rent_amount: number | null; deposit_amount: number | null; sale_price: number | null;
  published_at?: string | null; is_featured?: boolean;
};
export type City = { id: number; name: string; slug: string; cover_image_url?: string | null; description?: string; show_on_home?: boolean };
export type HomeSlide = { id: number; image_url: string; title: string; description: string; target_url: string };
export type HomeSection = { id: number; section_type: "latest_properties" | "featured_properties" | "popular_destinations" | "section_entries" | "about" | "cta"; title: string; subtitle: string; configuration: { limit?: number; section?: string; button_label?: string; button_url?: string }; see_all_url: string };
export type HomeContent = { slides: HomeSlide[]; sections: HomeSection[] };
export type PropertyType = { id: number; name: string; slug: string; applicable_sections: string[] };
export type ApiList<T> = T[] | { results: T[] };

export function listOf<T>(value: ApiList<T>): T[] { return Array.isArray(value) ? value : value.results || []; }

export const SECTIONS: { key: Section; title: string; short: string; subtitle: string; description: string; path: string; searchPath: string; icon: typeof House; priceLabel: string; priceSuffix: string }[] = [
  { key: "short_stay", title: "اجاره کوتاه‌مدت", short: "اقامت", subtitle: "برای چند روز زندگی متفاوت", description: "ویلا، سوئیت و اقامتگاه دلخواهت را برای سفر بعدی پیدا کن و آنلاین رزرو کن.", path: "/short-stay/", searchPath: "/short-stay/search/", icon: House, priceLabel: "قیمت هر شب", priceSuffix: " / شب" },
  { key: "rent", title: "رهن و اجاره", short: "رهن و اجاره", subtitle: "خانه‌ای برای فصل تازه زندگی", description: "ملک‌های مسکونی را با شرایط مالی و موقعیت مناسب بررسی کن و درخواست بازدید بده.", path: "/rent/", searchPath: "/rent/search/", icon: Building2, priceLabel: "اجاره ماهانه", priceSuffix: " / ماه" },
  { key: "sale", title: "خرید و فروش", short: "خرید", subtitle: "انتخابی برای ماندن", description: "برای پیدا کردن خانه بعدی یا سرمایه‌گذاری، ملک‌ها را مقایسه کن و درخواست بازدید بده.", path: "/buy/", searchPath: "/buy/search/", icon: Compass, priceLabel: "قیمت کل", priceSuffix: "" },
];
export const sectionOf = (key: Section) => SECTIONS.find((s) => s.key === key)!;

export function priceOf(p: Property): number | null {
  return p.section_type === "short_stay" ? p.base_price_per_night : p.section_type === "rent" ? p.monthly_rent_amount : p.sale_price;
}
export function coverOf(p: Property): Media | undefined {
  const images = p.media.filter((m) => m.media_type === "image");
  return images.find((m) => m.is_cover) || images[0];
}
export function attr(p: Property, keys: string[]): string | null {
  const item = p.attribute_values.find((e) => keys.includes(e.key));
  return item && (typeof item.value === "string" || typeof item.value === "number") ? String(item.value) : null;
}
