import type { BiStr } from "@/lib/content";

export interface City {
  key: string;
  lat: number;
  lon: number;
  name: BiStr;
  role: BiStr;
  hours: BiStr;
}

/** Cities Evay serves. The first two host a showroom. */
export const CITIES: City[] = [
  { key: "riyadh", lat: 24.71, lon: 46.67, name: { ar: "الرياض", en: "Riyadh" }, role: { ar: "المقر الرئيسي وصالة العرض", en: "Headquarters & flagship showroom" }, hours: { ar: "الأحد – الخميس · ٩ ص – ٦ م", en: "Sun – Thu · 9am – 6pm" } },
  { key: "dubai", lat: 25.2, lon: 55.27, name: { ar: "دبي", en: "Dubai" }, role: { ar: "صالة عرض ومركز تسليم", en: "Showroom & delivery centre" }, hours: { ar: "الإثنين – السبت · ١٠ ص – ٧ م", en: "Mon – Sat · 10am – 7pm" } },
  { key: "jeddah", lat: 21.54, lon: 39.17, name: { ar: "جدة", en: "Jeddah" }, role: { ar: "مكتب استشارات وفحص", en: "Advisory & inspection office" }, hours: { ar: "الأحد – الخميس · ٩ ص – ٥ م", en: "Sun – Thu · 9am – 5pm" } },
  { key: "doha", lat: 25.29, lon: 51.53, name: { ar: "الدوحة", en: "Doha" }, role: { ar: "شريك التسليم المحلي", en: "Local delivery partner" }, hours: { ar: "بموعد مسبق", en: "By appointment" } },
  { key: "cairo", lat: 30.04, lon: 31.24, name: { ar: "القاهرة", en: "Cairo" }, role: { ar: "شريك الصيانة والضمان", en: "Servicing & warranty partner" }, hours: { ar: "بموعد مسبق", en: "By appointment" } },
  { key: "kuwait", lat: 29.38, lon: 47.99, name: { ar: "الكويت", en: "Kuwait City" }, role: { ar: "شريك التمويل", en: "Financing partner" }, hours: { ar: "بموعد مسبق", en: "By appointment" } },
];
