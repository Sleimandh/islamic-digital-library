#!/usr/bin/env node
/**
 * يولّد أيقونات التصنيفات (SVG) في public/icons/categories/.
 * كل أيقونة: دائرة خضراء داكنة + رسم ذهبي معدني بإضاءة وظل موحّدين.
 * التشغيل: node scripts/build-category-icons.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons", "categories");

// ألوان الهوية
const ENGRAVE = "#0b3326"; // خطوط محفورة على الذهب
const HI = "#fff4d6"; // لمعة

const r = (n) => Math.round(n * 100) / 100;
const pt = (a, rad, cx = 32, cy = 32) => [r(cx + rad * Math.cos(a)), r(cy + rad * Math.sin(a))];
const poly = (pts) => pts.map((p) => p.join(",")).join(" ");

/** قالب موحّد: الخلفية الدائرية، الحلقة الذهبية، تدرّج الذهب والظل. */
function wrap(slug, body, { clipScene = false } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<defs>
<radialGradient id="bg" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#1a6247"/><stop offset=".55" stop-color="#0f4332"/><stop offset="1" stop-color="#072a1e"/></radialGradient>
<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="16" y1="10" x2="46" y2="54"><stop offset="0" stop-color="#fdf0c4"/><stop offset=".3" stop-color="#e6c57c"/><stop offset=".55" stop-color="#b98e3a"/><stop offset=".75" stop-color="#eccf88"/><stop offset="1" stop-color="#8a6a24"/></linearGradient>
<linearGradient id="d" gradientUnits="userSpaceOnUse" x1="16" y1="10" x2="46" y2="54"><stop offset="0" stop-color="#c9a457"/><stop offset="1" stop-color="#6e5219"/></linearGradient>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc9c"/><stop offset=".5" stop-color="#a7832f"/><stop offset="1" stop-color="#e2c27a"/></linearGradient>
<filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.1" stdDeviation=".8" flood-color="#01140c" flood-opacity=".8"/></filter>
${clipScene ? '<clipPath id="c"><circle cx="32" cy="32" r="28.6"/></clipPath>' : ""}
</defs>
<circle cx="32" cy="32" r="31.5" fill="url(#bg)"/>
<circle cx="32" cy="32" r="29.6" fill="none" stroke="url(#ring)" stroke-width="1" opacity=".75"/>
<circle cx="32" cy="32" r="27.8" fill="none" stroke="#d4b26a" stroke-width=".4" opacity=".25"/>
<g filter="url(#s)">${body}</g>
</svg>
`;
}

// نجمة ثمانية بأوجه مضاءة من أعلى اليسار
function facetedStar(R, rIn, cx = 32, cy = 32) {
  const light = [-0.6, -0.8]; // اتجاه الضوء
  let out = "";
  for (let k = 0; k < 8; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 4;
    const o = pt(a, R, cx, cy);
    for (const side of [-1, 1]) {
      const i = pt(a + (side * Math.PI) / 8, rIn, cx, cy);
      const mid = a + (side * Math.PI) / 16;
      const dot = Math.cos(mid) * light[0] + Math.sin(mid) * light[1] + side * 0.25;
      const fill = dot > 0.35 ? "url(#g)" : dot > -0.2 ? "#d9b867" : "url(#d)";
      out += `<polygon points="${poly([[cx, cy], o, i])}" fill="${fill}"/>`;
    }
  }
  return out;
}

const icons = {
  // 1. الفقه: ميزان العدل
  fiqh: `
<path d="M23 48h18l-2.2-3.4H25.2Z" fill="url(#g)"/>
<rect x="30.8" y="16" width="2.4" height="29" rx="1" fill="url(#g)"/>
<circle cx="32" cy="14.6" r="2.4" fill="url(#g)"/>
<path d="M17 21.6Q32 18 47 21.6" fill="none" stroke="url(#g)" stroke-width="2.2" stroke-linecap="round"/>
<g fill="none" stroke="#e6c57c" stroke-width=".8"><path d="M17.5 22 13 33.5M17.5 22 22 33.5M46.5 22 42 33.5M46.5 22 51 33.5"/></g>
<path d="M11.5 33.5h12a6 4.6 0 0 1-12 0Z" fill="url(#g)"/>
<path d="M40.5 33.5h12a6 4.6 0 0 1-12 0Z" fill="url(#g)"/>
<path d="M13.5 35.2q4 2.6 8 0M42.5 35.2q4 2.6 8 0" fill="none" stroke="${HI}" stroke-width=".6" opacity=".7"/>
<path d="M31.5 18v25" stroke="${HI}" stroke-width=".5" opacity=".6"/>`,

  // 2. أصول الفقه: شجرة بجذور راسخة وفروع متشعبة
  "usul-al-fiqh": `
<g fill="none" stroke="url(#g)" stroke-linecap="round">
<path d="M31.4 26c-3-3.4-6.5-4.4-10.4-7.6M32.6 26c3-3.4 6.5-4.4 10.4-7.6M32 25V13.5M31.6 24c-2.2-2.8-3.4-5.6-4.6-9M32.4 24c2.2-2.8 3.4-5.6 4.6-9" stroke-width="2.2"/>
<path d="M31 40c-1.6 4-5.4 5.6-11 7.4M33 40c1.6 4 5.4 5.6 11 7.4M31.6 41c-1 4-2.8 6.4-5.2 8.4M32.4 41c1 4 2.8 6.4 5.2 8.4M32 41v8.5" stroke-width="2"/>
</g>
<path d="M29.2 41c.9-5 .9-9.8-.4-15.4h6.4c-1.3 5.6-1.3 10.4-.4 15.4Z" fill="url(#g)"/>
<path d="M16.5 40.6h31" stroke="url(#g)" stroke-width="1.2" stroke-linecap="round"/>
<g fill="url(#g)"><circle cx="20.4" cy="18" r="2"/><circle cx="26.6" cy="14.2" r="2"/><circle cx="32" cy="12.4" r="2.1"/><circle cx="37.4" cy="14.2" r="2"/><circle cx="43.6" cy="18" r="2"/></g>
<path d="M30.6 28c.6 3.6.6 7.6 0 11.4" stroke="${HI}" stroke-width=".6" opacity=".7" fill="none"/>`,

  // 3. اللغة العربية: قلم الخط وحرف الضاد
  "arabic-language": `
<g transform="rotate(22 45 31)">
<rect x="43.3" y="12" width="3.6" height="27" rx="1.2" fill="url(#g)"/>
<path d="M43.3 39h3.6l-1.5 8.4h-.6Z" fill="url(#d)"/>
<rect x="43.3" y="34.6" width="3.6" height="1.2" fill="${ENGRAVE}" opacity=".55"/>
<path d="M44.2 13v21" stroke="${HI}" stroke-width=".6" opacity=".75"/>
</g>
<g transform="translate(-4.6 -4.4) scale(1.16)" fill="none" stroke="url(#g)" stroke-linecap="round" stroke-linejoin="round">
<path d="M28.6 31.4C30.4 25.4 41.6 23.2 41.8 28.2 42 32.6 33.4 32.4 28.6 31.4Z" stroke-width="3.2"/>
<path d="M28.6 31.4q-1.2-3.6-2.6 0" stroke-width="2.6"/>
<path d="M26 31.6c.8 10.4-15.6 11-14.6-.4" stroke-width="3.4"/>
</g>
<path d="M36.4 13l2.5 2.5-2.5 2.5-2.5-2.5Z" fill="url(#g)"/>`,

  // 4. التجويد: مصحف مفتوح مع موجات صوتية زخرفية
  tajweed: `
<path d="M13.4 33.4V47.4C21 45.8 27 45.8 32 49 37 45.8 43 45.8 50.6 47.4V33.4Z" fill="url(#d)"/>
<path d="M32 33.4C27 30.2 21 30.2 15 31.6V45.2C21 43.8 27 43.8 32 47Z" fill="url(#g)"/>
<path d="M32 33.4C37 30.2 43 30.2 49 31.6V45.2C43 43.8 37 43.8 32 47Z" fill="url(#g)"/>
<path d="M32 33.4V47" stroke="${ENGRAVE}" stroke-width=".7" opacity=".6"/>
<g fill="none" stroke="${ENGRAVE}" stroke-width=".6" opacity=".5"><path d="M18 35.2q6-1.2 11.4.6M18 38.4q6-1.2 11.4.6M18 41.6q6-1.2 11.4.6M34.6 35.8q5.4-1.8 11.4-.6M34.6 39q5.4-1.8 11.4-.6M34.6 42.2q5.4-1.8 11.4-.6"/></g>
<g fill="none" stroke="url(#g)" stroke-linecap="round">
<path d="M26.6 27.4A6.4 6.4 0 0 1 37.4 27.4" stroke-width="1.8"/>
<path d="M22.8 23.8A11.4 11.4 0 0 1 41.2 23.8" stroke-width="1.5" opacity=".9"/>
<path d="M19.2 20.2A16.4 16.4 0 0 1 44.8 20.2" stroke-width="1.2" opacity=".75"/>
</g>
<path d="M32 13.2l1.4 1.4-1.4 1.4-1.4-1.4Z" fill="url(#g)"/>`,

  // 5. الحديث: مخطوطة عتيقة مختومة
  hadith: `
<rect x="19" y="15.5" width="25" height="31" fill="url(#g)"/>
<rect x="16.6" y="12.6" width="29.8" height="4.4" rx="2.2" fill="url(#d)"/>
<rect x="16.6" y="45" width="29.8" height="4.4" rx="2.2" fill="url(#d)"/>
<path d="M18 13.6h27M18 46h27" stroke="${HI}" stroke-width=".6" opacity=".55"/>
<g stroke="${ENGRAVE}" stroke-width=".9" stroke-linecap="round" opacity=".6"><path d="M23 21.5h17M26 25.5h14M23 29.5h17M28 33.5h12"/></g>
<path d="M33.6 43.6l-1.4 7.2 2.8-1.6 1.8 2.6.8-7.2ZM42.4 43.6l1.4 7.2-2.8-1.6-1.8 2.6-.8-7.2Z" fill="url(#d)"/>
<circle cx="38" cy="40" r="6.2" fill="url(#g)" stroke="${ENGRAVE}" stroke-width=".7"/>
<polygon points="${poly(Array.from({ length: 16 }, (_, i) => pt(-Math.PI / 2 + (i * Math.PI) / 8, i % 2 ? 2 : 3.8, 38, 40)))}" fill="none" stroke="${ENGRAVE}" stroke-width=".7" opacity=".75"/>`,

  // 6. مصطلح الحديث: سلسلة مترابطة ترمز إلى الإسناد
  "mustalah-al-hadith": (() => {
    const ang = -40;
    const centers = [-14.4, -4.8, 4.8, 14.4].map((t) => [r(32 + t * Math.cos((ang * Math.PI) / 180)), r(32 + t * Math.sin((ang * Math.PI) / 180))]);
    let s = "";
    centers.forEach(([x, y], i) => {
      if (i % 2 === 0) {
        s += `<ellipse cx="${x}" cy="${y}" rx="6.6" ry="3.9" transform="rotate(${ang} ${x} ${y})" fill="none" stroke="url(#g)" stroke-width="2.6"/>`;
        s += `<path d="M${r(x - 4.4)} ${r(y - 0.4)}q2.4-3.4 6 -3.6" transform="rotate(${ang} ${x} ${y})" fill="none" stroke="${HI}" stroke-width=".6" opacity=".7"/>`;
      } else {
        s += `<rect x="${r(x - 6.8)}" y="${r(y - 1.5)}" width="13.6" height="3" rx="1.5" transform="rotate(${ang} ${x} ${y})" fill="url(#g)"/>`;
        s += `<rect x="${r(x - 5)}" y="${r(y - 0.25)}" width="10" height=".5" transform="rotate(${ang} ${x} ${y})" fill="${ENGRAVE}" opacity=".6"/>`;
      }
    });
    const [a, b] = [centers[0], centers[3]];
    const end = (x, y, dir) => {
      const ex = r(x + dir * 8.6 * Math.cos((ang * Math.PI) / 180));
      const ey = r(y + dir * 8.6 * Math.sin((ang * Math.PI) / 180));
      return `<circle cx="${ex}" cy="${ey}" r="2.4" fill="url(#g)"/><circle cx="${ex}" cy="${ey}" r=".9" fill="${ENGRAVE}" opacity=".6"/>`;
    };
    return s + end(a[0], a[1], -1) + end(b[0], b[1], 1);
  })(),

  // 7. علوم القرآن: مخطوط قرآني وعدسة مكبّرة
  "ulum-al-tafsir": `
<rect x="16" y="14" width="25" height="32" rx="1.6" fill="url(#g)"/>
<rect x="16" y="14" width="3" height="32" rx="1" fill="url(#d)"/>
<rect x="21.4" y="17" width="16.6" height="26" rx=".6" fill="none" stroke="${ENGRAVE}" stroke-width=".7" opacity=".55"/>
<polygon points="${poly(Array.from({ length: 16 }, (_, i) => pt(-Math.PI / 2 + (i * Math.PI) / 8, i % 2 ? 3 : 5.4, 29.7, 26.5)))}" fill="none" stroke="${ENGRAVE}" stroke-width=".8" opacity=".6"/>
<path d="M44.2 43.2 50.4 49.4" stroke="url(#d)" stroke-width="3.8" stroke-linecap="round"/>
<circle cx="39" cy="38" r="7.4" fill="#1b6b4f" fill-opacity=".55" stroke="url(#g)" stroke-width="2.4"/>
<path d="M34.8 36.2a4.8 4.8 0 0 1 3.4-3.4" fill="none" stroke="${HI}" stroke-width="1" stroke-linecap="round" opacity=".85"/>`,

  // 8. العقيدة: نجمة إسلامية هندسية صلبة
  aqeedah: `
${facetedStar(18, 13.8)}
<polygon points="${poly(Array.from({ length: 16 }, (_, i) => pt(-Math.PI / 2 + (i * Math.PI) / 8, i % 2 ? 9 : 11.8)))}" fill="none" stroke="${ENGRAVE}" stroke-width=".7" opacity=".5"/>
<circle cx="32" cy="32" r="4.2" fill="url(#g)" stroke="${ENGRAVE}" stroke-width=".7" stroke-opacity=".55"/>
<circle cx="30.8" cy="30.8" r="1.2" fill="${HI}" opacity=".7"/>`,

  // 9. السيرة النبوية: طريق صحراوي نحو المدينة ونخلة
  seerah: `
<g clip-path="url(#c)">
<path d="M2 40C14 35 22 38.6 32 37.2 42 35.6 50 39 62 36.8V64H2Z" fill="url(#d)"/>
<path d="M2 47c10-3 18-1 28-2.6s20-3 32-.4" fill="none" stroke="${HI}" stroke-width=".6" opacity=".35"/>
<path d="M35.4 37.6h1.6L46 62H20Z" fill="url(#g)"/>
<path d="M36.2 40v3M36 46.6v4M35.8 54.6v5" stroke="${ENGRAVE}" stroke-width=".8" opacity=".55"/>
</g>
<rect x="31" y="31.6" width="11" height="5.4" fill="url(#g)"/>
<path d="M32.4 31.8a4.1 4.1 0 0 1 8.2 0Z" fill="url(#g)"/>
<path d="M36.5 27.6v-2.4" stroke="url(#g)" stroke-width=".8"/>
<rect x="44" y="23" width="2" height="14" fill="url(#g)"/>
<path d="M43.6 23l1.4-3 1.4 3Z" fill="url(#g)"/>
<path d="M32.6 34.2h1.6M35.2 34.2h1.6M37.8 34.2h1.6" stroke="${ENGRAVE}" stroke-width="1.2" opacity=".55"/>
<path d="M20.4 47.6C20 40 20.6 31.6 22.6 23.8" fill="none" stroke="url(#g)" stroke-width="2.2" stroke-linecap="round"/>
<path d="M20.2 44l1.8-.4M20.3 40l1.8-.4M20.6 36l1.8-.4M21.1 32l1.8-.4M21.8 28l1.6-.4" stroke="${ENGRAVE}" stroke-width=".6" opacity=".6"/>
<g fill="url(#g)">
<path d="M22.6 23.6C19 20 15.4 20.4 12.6 23.4 16 22.4 19 22.8 22.6 23.6Z"/>
<path d="M22.6 23.6C21.6 18.8 18.4 16.6 14.8 16.8 18 18.4 20.4 20.4 22.6 23.6Z"/>
<path d="M22.6 23.6C23.4 18.6 26.4 15.8 30 15.6 27.2 18 25 20.4 22.6 23.6Z"/>
<path d="M22.6 23.6C26.6 20.6 30.4 21 32.8 24.2 29.4 23 26.4 23 22.6 23.6Z"/>
<path d="M22.6 23.6C22 19.6 22.6 16.2 24.4 13.8 24.2 17 23.6 20.2 22.6 23.6Z"/>
</g>`,

  // 10. التفسير: مصحف مزخرف مفتوح على رحل خشبي
  tafsir: `
<g stroke="url(#d)" stroke-width="3.4" stroke-linecap="round"><path d="M20.5 32.5 43 50.5M43.5 32.5 21 50.5"/></g>
<path d="M30.4 41.6l1.6-1.6 1.6 1.6-1.6 1.6Z" fill="${HI}" opacity=".8"/>
<path d="M32 37C26 33 20.4 31 14.6 30.4L16.6 17.6C22 18 27.4 20 32 23.6Z" fill="url(#g)"/>
<path d="M32 37C38 33 43.6 31 49.4 30.4L47.4 17.6C42 18 36.6 20 32 23.6Z" fill="url(#g)"/>
<path d="M32 23.6V37" stroke="${ENGRAVE}" stroke-width=".7" opacity=".6"/>
<g fill="none" stroke="${ENGRAVE}" stroke-width=".6" opacity=".5">
<path d="M30 25.4C26.4 23 22.6 21.6 18.6 21L17.2 28.6C21.6 29.2 25.8 30.8 30 33.6Z"/>
<path d="M34 25.4C37.6 23 41.4 21.6 45.4 21L46.8 28.6C42.4 29.2 38.2 30.8 34 33.6Z"/>
</g>
<g fill="${ENGRAVE}" opacity=".55"><circle cx="23.8" cy="26.6" r="1.6"/><circle cx="40.2" cy="26.6" r="1.6"/></g>
<path d="M31.6 37.4l-.6 6.4 1-1 1 1-.4-6.4Z" fill="#d9b867"/>`,

  // 11. المؤلفون: ريشة عتيقة ومحبرة
  authors: `
<path d="M28.4 34C30 25 37.6 15.4 50.4 11 47.6 17.6 44.6 21.4 41.6 24.6H44C40 29.2 35.4 32 30.2 34.4Z" fill="url(#g)"/>
<path d="M28.6 34.6Q38.6 22.4 49.6 11.8" fill="none" stroke="${ENGRAVE}" stroke-width=".7" opacity=".6"/>
<path d="M33 27.8l-1.4-3.4M36.6 23.6l-1-3.6M40.6 19.4l-.6-3.4M35 28.6l3.4.4M39.4 24.8l3.4-.2" stroke="${ENGRAVE}" stroke-width=".5" opacity=".45"/>
<rect x="22.6" y="31" width="11" height="2.4" rx="1.1" fill="url(#g)"/>
<rect x="24" y="33.2" width="8.2" height="2.8" fill="url(#d)"/>
<path d="M19.6 48.8h17a2 2 0 0 0 2-2v-6c0-3-2.8-5-6-5h-9c-3.2 0-6 2-6 5v6a2 2 0 0 0 2 2Z" fill="url(#g)"/>
<path d="M17.6 41.6h21" stroke="${ENGRAVE}" stroke-width=".8" opacity=".55"/>
<path d="M20 38.6c1-1 2.4-1.4 3.8-1.4" fill="none" stroke="${HI}" stroke-width=".8" stroke-linecap="round" opacity=".8"/>`,

  // 12. التزكية: زهرة متفتحة تنبثق من قلب
  tazkiyah: `
<path d="M32 50.4C24.6 45 19 41 19 35.4 19 31.6 21.8 29.2 25 29.2 27.8 29.2 30.2 31 32 33.4 33.8 31 36.2 29.2 39 29.2 42.2 29.2 45 31.6 45 35.4 45 41 39.4 45 32 50.4Z" fill="url(#g)"/>
<path d="M32 46.6C26.6 42.6 22.4 39.6 22.4 35.6 22.4 33.4 23.8 32.2 25.4 32.2" fill="none" stroke="${HI}" stroke-width=".7" opacity=".7"/>
<path d="M32 32.6V22" stroke="url(#g)" stroke-width="1.6"/>
<path d="M32 29c-2.6-2.4-5.2-2.6-7.2-1.4 2.2 1.4 4.6 1.8 7.2 1.4ZM32 27c2.6-2.4 5.2-2.6 7.2-1.4-2.2 1.4-4.6 1.8-7.2 1.4Z" fill="url(#g)"/>
<path d="M32 23C27.4 22.2 23.4 18.8 22.6 13.6 26.8 14.2 30.2 17 32 23ZM32 23C36.6 22.2 40.6 18.8 41.4 13.6 37.2 14.2 33.8 17 32 23Z" fill="url(#d)"/>
<path d="M32 23C28.4 20.4 27.4 14.6 32 9.6 36.6 14.6 35.6 20.4 32 23Z" fill="url(#g)"/>
<path d="M32 23C29.2 21.6 26 18.4 25.6 15.8 28.6 16.4 31 19 32 23ZM32 23C34.8 21.6 38 18.4 38.4 15.8 35.4 16.4 33 19 32 23Z" fill="url(#g)" opacity=".95"/>
<path d="M32 12v8.6" stroke="${ENGRAVE}" stroke-width=".5" opacity=".5"/>`,

  // 13. الطب الإسلامي: هاون عتيق وأعشاب وقارورة زجاجية
  "islamic-medicine": `
<path d="M14.8 20.4c2.8 3 4.2 7 4.6 12" fill="none" stroke="url(#g)" stroke-width="1.1"/>
<g fill="url(#g)"><ellipse cx="15.6" cy="24" rx="2.6" ry="1.2" transform="rotate(-35 15.6 24)"/><ellipse cx="20" cy="24.4" rx="2.6" ry="1.2" transform="rotate(30 20 24.4)"/><ellipse cx="16.8" cy="29" rx="2.6" ry="1.2" transform="rotate(-25 16.8 29)"/><ellipse cx="13.4" cy="20" rx="2.2" ry="1" transform="rotate(-60 13.4 20)"/></g>
<path d="M25.6 34 33.4 18.6" stroke="url(#d)" stroke-width="3" stroke-linecap="round"/>
<circle cx="33.8" cy="17.8" r="2.4" fill="url(#g)"/>
<path d="M14.6 35h20.6c0 7.4-4.6 11.4-10.3 11.4S14.6 42.4 14.6 35Z" fill="url(#g)"/>
<rect x="13.4" y="33" width="23" height="2.8" rx="1.4" fill="url(#g)"/>
<path d="M20.6 46.2h8.6l1.6 3h-11.8Z" fill="url(#d)"/>
<path d="M17.4 38.6c.6 2.6 2.4 4.6 4.8 5.4" fill="none" stroke="${HI}" stroke-width=".7" opacity=".7"/>
<path d="M17 39.6h15.8" stroke="${ENGRAVE}" stroke-width=".6" opacity=".45"/>
<path d="M41 29.4v3.8C37.6 34.6 36 37.2 36 40.2 36 44.6 39.4 47.8 43.2 47.8S50.4 44.6 50.4 40.2C50.4 37.2 48.8 34.6 45.4 33.2V29.4Z" fill="#1b6b4f" fill-opacity=".6" stroke="url(#g)" stroke-width="1.3"/>
<path d="M37.4 41.4c1.4.8 3.6 1 5.8.4s4.2-.4 5.8.2C48.6 44.6 46.2 46.6 43.2 46.6S37.8 44.4 37.4 41.4Z" fill="url(#g)" opacity=".85"/>
<rect x="40.4" y="25.6" width="5.6" height="3.8" rx="1" fill="url(#d)"/>
<path d="M38.4 38.4a5 5 0 0 1 2.6-3.4" fill="none" stroke="${HI}" stroke-width=".9" stroke-linecap="round" opacity=".85"/>`,

  // 14. التاريخ: أسطرلاب عتيق ورقّ تاريخي
  history: `
<g transform="rotate(-9 24 31)">
<path d="M13 17.6h19v27H13Z" fill="url(#d)"/>
<path d="M13 17.6c-1.6 0-2.4-1-2.4-2.2s.8-2.2 2.4-2.2h19c1.6 0 2.4 1 2.4 2.2s-.8 2.2-2.4 2.2Z" fill="url(#g)"/>
<g stroke="${ENGRAVE}" stroke-width=".7" opacity=".5"><path d="M16 22h12M16 25.4h10M16 28.8h12M16 32.2h8"/></g>
</g>
<path d="M37.4 21.4a2.4 2.4 0 1 1 .01 0" fill="none" stroke="url(#g)" stroke-width="1.2"/>
<path d="M33.6 25.8c1-1.6 2.4-2.4 3.8-2.4s2.8.8 3.8 2.4Z" fill="url(#g)"/>
<circle cx="37.4" cy="37" r="11.6" fill="#0b3326" stroke="url(#g)" stroke-width="2.8"/>
<g stroke="#e6c57c" stroke-width=".6">${Array.from({ length: 24 }, (_, i) => {
    const a = (i * Math.PI) / 12;
    const [x1, y1] = pt(a, 9.6, 37.4, 37);
    const [x2, y2] = pt(a, i % 2 ? 8.8 : 8.2, 37.4, 37);
    return `<path d="M${x1} ${y1}L${x2} ${y2}"/>`;
  }).join("")}</g>
<circle cx="37.4" cy="37" r="6.4" fill="none" stroke="#d9b867" stroke-width=".7"/>
<path d="M31.6 39.6c3.4-4.4 8.2-5.6 12.4-3.6M33.4 32.6c2.6 2.6 6.8 3 10.4 1.4" fill="none" stroke="#d9b867" stroke-width=".7"/>
<path d="M29.4 45 45.4 29" stroke="url(#g)" stroke-width="1.8" stroke-linecap="round"/>
<path d="M44.4 28.4l2.4-1.4-1.4 2.4Z M30.4 45.6l-2.4 1.4 1.4-2.4Z" fill="url(#g)"/>
<circle cx="37.4" cy="37" r="1.6" fill="url(#g)"/>`,

  // 15. الرد على النصارى: صليب متصدع يتشظى
  "refuting-christians": `
<polygon points="29,50 35,50 35,33.4 33.5,34.8 32,32.8 30.5,35.2 29,34" fill="url(#g)"/>
<g transform="translate(1.6 -2.8) rotate(6 32 30)">
<polygon points="29,34 30.5,35.2 32,32.8 33.5,34.8 35,33.4 35,27 44.6,27 44.6,21 35,21 35,12 29,12 29,21 24,21 25,23.4 23.4,25 24.4,27 29,27" fill="url(#g)"/>
<path d="M30 13v18.6M35.4 22h8.4" stroke="${HI}" stroke-width=".6" opacity=".7"/>
</g>
<polygon transform="translate(-3 2.4) rotate(-14 22 24)" points="19.4,21 24,21 25,23.4 23.4,25 24.4,27 19.4,27" fill="url(#g)"/>
<g fill="url(#g)">
<polygon points="29.2,37.6 31,36.4 30.6,39"/><polygon points="36.4,35.6 38.2,34.6 37.8,37"/><polygon points="25.2,30.4 26.8,29.6 26.6,31.8"/>
<polygon points="39.4,31.6 40.6,30.8 40.4,32.6"/><polygon points="19.6,31.6 21,31.2 20.4,32.8"/><polygon points="33,38.6 34,38 33.8,39.6"/>
</g>
<path d="M30.4 38.4v10.4" stroke="${HI}" stroke-width=".6" opacity=".7"/>`,

  // 16. الرد على الملحدين: علامة استفهام فلسفية محطّمة
  "refuting-atheists": `
<mask id="m"><rect width="64" height="64" fill="#fff"/>
<g fill="none" stroke="#000" stroke-width="1.3" stroke-linejoin="bevel"><path d="M19 17.6l5.4 2.2-1 3 4.2 1.2"/><path d="M36.6 8l-1.6 5.4 2.4 2-2 4.4"/><path d="M45.6 24.4l-5.4 1.2-1 3-4.6.4"/><path d="M27.6 35.4l3.6.4 1.6-2 4.6.4"/><path d="M27 46.8l4.4-.6 1.4-1.6 4 .4"/></g>
</mask>
<g mask="url(#m)">
<path d="M23.6 22.2C23.6 15.4 28.4 12 33 12 38.4 12 42.6 15.6 42.6 20.6 42.6 25 39.2 27.2 36.2 29 33.4 30.6 32 32.4 32 35.6V38.6" fill="none" stroke="url(#g)" stroke-width="5.4" stroke-linecap="round"/>
<circle cx="32" cy="46" r="3.4" fill="url(#g)"/>
</g>
<path d="M25.6 18.8C27 15.6 29.6 14.2 32.4 14" fill="none" stroke="${HI}" stroke-width=".8" stroke-linecap="round" opacity=".75"/>
<g fill="url(#g)">
<polygon points="45.6,15.6 48.4,14.4 47.4,17.4"/><polygon points="47.4,24.6 50.4,25.4 47.8,27"/><polygon points="17.4,25.6 19.4,27.4 16.4,28"/>
<polygon points="38.6,36 41,35.4 40,37.8"/><polygon points="40.4,44.6 42.4,45.8 40,46.6"/><polygon points="22.4,39.4 24.4,38.6 23.8,41"/>
<polygon points="42.6,10.4 44.2,9.6 43.8,11.6"/>
</g>`,

  // 17. الرد على الفرق: نجمة هندسية متشظية حول مركز موحّد
  "refuting-sects": (() => {
    const R = 18.6, rIn = 13;
    let s = "";
    for (let k = 0; k < 8; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 4;
      const o = pt(a, R), i1 = pt(a - Math.PI / 8, rIn), i2 = pt(a + Math.PI / 8, rIn);
      const dx = r(Math.cos(a) * 2.6), dy = r(Math.sin(a) * 2.6);
      const tilt = k % 2 ? 7 : -7;
      s += `<g transform="translate(${dx} ${dy}) rotate(${tilt} ${o[0]} ${o[1]})"><polygon points="${poly([o, i1, i2])}" fill="url(#g)"/><path d="M${o.join(" ")}L${r((i1[0] + i2[0]) / 2)} ${r((i1[1] + i2[1]) / 2)}" stroke="${ENGRAVE}" stroke-width=".5" opacity=".45"/></g>`;
    }
    const oct = Array.from({ length: 8 }, (_, k) => pt(-Math.PI / 2 + Math.PI / 8 + (k * Math.PI) / 4, 11.6));
    s += `<polygon points="${poly(oct)}" fill="url(#g)"/>`;
    s += `<polygon points="${poly(Array.from({ length: 16 }, (_, i) => pt(-Math.PI / 2 + (i * Math.PI) / 8, i % 2 ? 4.4 : 7.6)))}" fill="url(#d)" stroke="${ENGRAVE}" stroke-width=".5" stroke-opacity=".5"/>`;
    s += `<circle cx="32" cy="32" r="2.6" fill="url(#g)"/>`;
    return s;
  })(),

  // 18. منوعات: صندوق معرفة عتيق مفتوح بكتب ومخطوطات
  misc: `
<path d="M16 34 19.4 18.6H44.6L48 34Z" fill="url(#d)"/>
<path d="M18.6 32.6 21.4 20.4H42.6L45.4 32.6Z" fill="#0b3326" opacity=".75"/>
<g transform="rotate(-8 23 30)"><rect x="20.6" y="23" width="4.2" height="12" rx=".6" fill="url(#g)"/><path d="M20.6 25.4h4.2M20.6 32.4h4.2" stroke="${ENGRAVE}" stroke-width=".6" opacity=".55"/></g>
<rect x="25.8" y="21.4" width="4" height="13" rx=".6" fill="url(#g)"/>
<path d="M25.8 24h4M25.8 32h4" stroke="${ENGRAVE}" stroke-width=".6" opacity=".55"/>
<rect x="30.4" y="24.4" width="3.6" height="10" rx=".6" fill="#d9b867"/>
<g transform="rotate(-24 40 29)"><rect x="34.4" y="27" width="12" height="4" rx="2" fill="url(#g)"/><ellipse cx="46.2" cy="29" rx="1.2" ry="2" fill="url(#d)"/></g>
<rect x="14.6" y="33.6" width="34.8" height="15" rx="1.6" fill="url(#g)"/>
<rect x="14.6" y="33.6" width="34.8" height="2.4" rx="1" fill="url(#d)"/>
<path d="M20.6 34v14.6M43.4 34v14.6" stroke="url(#d)" stroke-width="1.8"/>
<rect x="29.4" y="38.4" width="5.2" height="6" rx="1" fill="url(#d)"/>
<circle cx="32" cy="40.8" r=".9" fill="${ENGRAVE}"/><path d="M32 41.4v1.6" stroke="${ENGRAVE}" stroke-width=".7"/>
<path d="M16 37.6h3.4M24.6 37.6h3.6M36.2 37.6h5.6" stroke="${HI}" stroke-width=".6" opacity=".65"/>`,

  // ——— أقسام «الرد على الفرق» ———

  // الرد على الأشاعرة: كتاب مفتوح يعلوه مثلث القياس الكلامي
  "refuting-ashairah": `
<path d="M12 40.6Q21.4 36.8 31 40.4V48Q21.4 44.6 12 48.4Z" fill="url(#g)"/>
<path d="M52 40.6Q42.6 36.8 33 40.4V48Q42.6 44.6 52 48.4Z" fill="url(#d)"/>
<path d="M31 40.4h2V48h-2Z" fill="#8a6a24"/>
<path d="M14.6 42.4q7.4-2.4 14 0M35.4 42.4q7-2.4 14 0M14.6 45q7.4-2.4 14 0M35.4 45q7-2.4 14 0" stroke="${ENGRAVE}" stroke-width=".6" opacity=".45" fill="none"/>
<path d="M32 13.6 43.4 33.4H20.6Z" fill="none" stroke="url(#g)" stroke-width="2" stroke-linejoin="round"/>
<path d="M32 19.6v9.8M26.2 30.6 32 26.4l5.8 4.2" stroke="url(#g)" stroke-width="1" fill="none" opacity=".85"/>
<g fill="url(#g)"><circle cx="32" cy="13.6" r="2.6"/><circle cx="20.6" cy="33.4" r="2.6"/><circle cx="43.4" cy="33.4" r="2.6"/></g>
<circle cx="32" cy="26.4" r="1.4" fill="#d9b867"/>
<path d="M13.4 41.2q8-3 16 0" stroke="${HI}" stroke-width=".6" opacity=".7" fill="none"/>`,

  // الرد على الصوفية: مسبحة طويلة بشرّابة
  "refuting-sufis": (() => {
    let s = "";
    const n = 22;
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / n;
      if (Math.abs(a - Math.PI / 2) < 0.2) continue; // فتحة الشرّابة في الأسفل
      const [x, y] = pt(a, 14.4, 32, 26.6);
      s += `<circle cx="${x}" cy="${y}" r="2.15" fill="url(#g)"/><circle cx="${r(x - 0.7)}" cy="${r(y - 0.7)}" r=".55" fill="${HI}" opacity=".7"/>`;
    }
    s += `<path d="M28.8 41.6h6.4l-1.4-2.4h-3.6Z" fill="url(#g)"/>`;
    s += `<path d="M30.2 41.6h3.6l1.6 8h-6.8Z" fill="url(#g)"/>`;
    s += `<path d="M30.8 43v6.2M32 43v6.4M33.2 43v6.2" stroke="${ENGRAVE}" stroke-width=".5" opacity=".5"/>`;
    s += `<g fill="none" stroke="url(#g)" stroke-width="1.2"><circle cx="32" cy="26.6" r="6.4"/></g>`;
    s += `<path d="M32 20.8l1.4 4.4h4.4l-3.6 2.7 1.4 4.4-3.6-2.7-3.6 2.7 1.4-4.4-3.6-2.7h4.4Z" fill="url(#g)"/>`;
    return s;
  })(),

  // الرد على الإخوان المسلمين: صندوق اقتراع (الحزبية السياسية)
  "refuting-muslim-brotherhood": `
<g transform="rotate(-8 32 18)"><rect x="25.4" y="9.4" width="13.2" height="17" rx="1" fill="url(#g)"/>
<path d="M27.8 13h8.4M27.8 16h8.4M27.8 19h5.4" stroke="${ENGRAVE}" stroke-width=".8" opacity=".5"/>
<path d="M30.4 22.6l1.6 1.6 3.2-3.6" stroke="${ENGRAVE}" stroke-width="1" fill="none"/></g>
<path d="M14.6 27.4h34.8l-2.6 6H17.2Z" fill="url(#g)"/>
<rect x="22.4" y="28.8" width="19.2" height="2.4" rx="1.2" fill="${ENGRAVE}"/>
<rect x="17.2" y="33.4" width="29.6" height="17.4" rx="1.6" fill="url(#g)"/>
<rect x="17.2" y="33.4" width="29.6" height="2" fill="url(#d)"/>
<path d="M17.2 47.4h29.6" stroke="url(#d)" stroke-width="1.4"/>
<path d="M32 38.2l1.3 2.8 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4Z" fill="url(#d)"/>
<path d="M19 37.4v8.6" stroke="${HI}" stroke-width=".7" opacity=".7"/>`,

  // الرد على الأحباش: بوابة مدينة ذات قوس وسور (هَرَر)
  "refuting-ahbash": `
<path d="M13.6 50V31.4h3.4v-2.6h2.2v2.6h1.8V50Z" fill="url(#d)"/>
<path d="M50.4 50V31.4H47v-2.6h-2.2v2.6H43V50Z" fill="url(#d)"/>
<path d="M20 50V24.4l1.6-2h20.8l1.6 2V50Z" fill="url(#g)"/>
<g fill="url(#g)"><rect x="20" y="17.6" width="3.6" height="5" rx=".4"/><rect x="26.6" y="17.6" width="3.6" height="5" rx=".4"/><rect x="33.8" y="17.6" width="3.6" height="5" rx=".4"/><rect x="40.4" y="17.6" width="3.6" height="5" rx=".4"/></g>
<path d="M25.6 50V36.4a6.4 7 0 0 1 12.8 0V50Z" fill="${ENGRAVE}"/>
<path d="M24.2 36.4a7.8 8.4 0 0 1 15.6 0" fill="none" stroke="url(#d)" stroke-width="1.4"/>
<path d="M20 27.4h24M20 44h5.6M38.4 44H44M13.6 38h6.4M44 38h6.4" stroke="${ENGRAVE}" stroke-width=".6" opacity=".45"/>
<path d="M21.4 25.6v23" stroke="${HI}" stroke-width=".7" opacity=".7"/>
<path d="M12.4 50h39.2" stroke="url(#g)" stroke-width="1.6" stroke-linecap="round"/>`,

  // الرد على الروافض: قبّة ضريح (الغلوّ في المشاهد والقبور)
  "refuting-rafidah": `
<path d="M32 9.6v4" stroke="url(#g)" stroke-width="1.4" stroke-linecap="round"/>
<path d="M32 9.2a2.4 2.4 0 1 0 2.2 3.4 1.9 1.9 0 1 1-2.2-3.4Z" fill="url(#g)"/>
<path d="M18.6 31.4C18.6 23 24.4 17.6 32 14.4 39.6 17.6 45.4 23 45.4 31.4Z" fill="url(#g)"/>
<path d="M22.4 29.6C23.2 24.4 26.8 20.6 30.6 18.4" stroke="${HI}" stroke-width=".8" opacity=".7" fill="none" stroke-linecap="round"/>
<path d="M32 15.4v16M26 17.8c-1.8 4-2.4 8.6-2.2 13.6M38 17.8c1.8 4 2.4 8.6 2.2 13.6" stroke="${ENGRAVE}" stroke-width=".55" opacity=".4" fill="none"/>
<rect x="16.6" y="31.2" width="30.8" height="3" rx=".6" fill="url(#d)"/>
<rect x="18.4" y="34.2" width="27.2" height="15" fill="url(#g)"/>
<path d="M28 49.2V41.6a4 4.6 0 0 1 8 0v7.6Z" fill="${ENGRAVE}"/>
<path d="M20.8 47.6v-6a2.1 2.4 0 0 1 4.2 0v6ZM39 47.6v-6a2.1 2.4 0 0 1 4.2 0v6Z" fill="url(#d)"/>
<path d="M14.4 49.6h35.2" stroke="url(#g)" stroke-width="1.8" stroke-linecap="round"/>
<path d="M14 49.6V26.4M50 49.6V26.4" stroke="url(#g)" stroke-width="2.2"/>
<path d="M12.4 26.4l1.6-3.4 1.6 3.4ZM48.4 26.4l1.6-3.4 1.6 3.4Z" fill="url(#g)"/>`,

  // الرد على الدروز: النجمة الخماسية
  "refuting-druze": (() => {
    const o = Array.from({ length: 5 }, (_, k) => pt(-Math.PI / 2 + (k * 2 * Math.PI) / 5, 19.4, 32, 33));
    const i = Array.from({ length: 5 }, (_, k) => pt(-Math.PI / 2 + Math.PI / 5 + (k * 2 * Math.PI) / 5, 7.6, 32, 33));
    let s = "";
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
      const lit = Math.cos(a) * -0.6 + Math.sin(a) * -0.8;
      s += `<polygon points="${poly([[32, 33], o[k], i[k]])}" fill="${lit > 0 ? "url(#g)" : "#d9b867"}"/>`;
      s += `<polygon points="${poly([[32, 33], i[(k + 4) % 5], o[k]])}" fill="${lit > -0.3 ? "#e6c57c" : "url(#d)"}"/>`;
    }
    s += `<polygon points="${poly(o.flatMap((p, k) => [p, i[k]]))}" fill="none" stroke="${ENGRAVE}" stroke-width=".5" stroke-opacity=".4"/>`;
    s += `<circle cx="32" cy="33" r="2.4" fill="url(#g)" stroke="${ENGRAVE}" stroke-width=".5" stroke-opacity=".5"/>`;
    // شقّ يقسم النجمة
    s += `<clipPath id="cs"><polygon points="${poly(o.flatMap((p, k) => [p, i[k]]))}"/></clipPath>`;
    s += `<path clip-path="url(#cs)" d="M27.6 12.4l3 9-3 4.4 5.6 6.4-1.8 5.2 4.6 4.6-2.4 9" fill="none" stroke="#0b3326" stroke-width="1.6" stroke-linejoin="bevel"/>`;
    return s;
  })(),

  // الرد على النصيرية: سلسلة جبال الساحل تحت هلال
  "refuting-nusayris": `
<path d="M42.6 12.4a7 7 0 1 0 5.6 10.6 5.6 5.6 0 1 1-5.6-10.6Z" fill="url(#g)"/>
<path d="M10.8 46 22.4 26.4l5 7.4 6.4-11.2L53.2 46Z" fill="url(#d)"/>
<path d="M22.4 26.4 28 46H10.8Z" fill="url(#g)"/>
<path d="M33.8 22.6 40 46H27.4l2.6-10.6Z" fill="url(#g)"/>
<path d="M22.4 26.4l-2.6 4.4 1.8-.6 1.2 1.8 1.2-2.2 1.6 1Z" fill="${HI}" opacity=".85"/>
<path d="M33.8 22.6l-3 5.2 2-.8 1.2 2 1.4-2.4 1.8 1.2Z" fill="${HI}" opacity=".85"/>
<path d="M12 49.4c6.6-2 13.4-2 20 0s13.4 2 20 0" stroke="url(#g)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,

  // الرد على التكفيريين: سيف مكسور
  "refuting-takfiris": `
<g transform="rotate(45 32 32)">
<path d="M29.6 43.4h4.8v8.4h-4.8Z" fill="url(#d)"/>
<path d="M30 45.4h4M30 47.6h4M30 49.8h4" stroke="${ENGRAVE}" stroke-width=".6" opacity=".5"/>
<circle cx="32" cy="53.6" r="2" fill="url(#g)"/>
<path d="M22.4 41.4h19.2a1.6 1.6 0 0 1 0 2H22.4a1.6 1.6 0 0 1 0-2Z" fill="url(#g)"/>
<path d="M29.8 41.4V30.6l1.4 1.6 1.2-2 1.4 1.4.4-1.2v11Z" fill="url(#g)"/>
<path d="M31.4 40.6v-8" stroke="${HI}" stroke-width=".6" opacity=".8"/>
</g>
<g transform="translate(4.6 -7.2) rotate(30 32 32)">
<path d="M29.8 26.4l1.4-1.2 1.4 1.4 1.2-1.6 0 1 .4-15.6L32 6.4l-2.2 3.4Z" fill="url(#g)"/>
<path d="M31.4 25.2V10.4" stroke="${HI}" stroke-width=".6" opacity=".8"/>
</g>
<g fill="url(#g)"><polygon points="34.6,30 36.4,29 36,31"/><polygon points="31,27.4 32.6,26.6 32.2,28.4"/><polygon points="36,25.2 37.2,24.6 37,26"/></g>`,

  // الرد على جماعة التبليغ: صُرّة سفر على عصا (الخروج)
  "refuting-tablighi": `
<path d="M14.6 50.4 44.6 14.6" stroke="url(#g)" stroke-width="2.6" stroke-linecap="round"/>
<path d="M15.4 48.6 43.4 15.6" stroke="${HI}" stroke-width=".6" opacity=".6"/>
<path d="M41.4 18.6c-3.4-1.4-4.4.8-3.6 3.6" stroke="url(#d)" stroke-width="1.4" fill="none"/>
<path d="M38.4 21.2c3.6-2.4 9.6-1 12 3.8 2.6 5.4.6 12-5.2 13.8-5.8 1.6-11-2.4-11.4-7.6-.2-3.8 1.6-7.6 4.6-10Z" fill="url(#g)"/>
<path d="M36.2 22.6l2.4-1.2 1.6 2.8 2-2.6 1.2 2.4" fill="none" stroke="url(#d)" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M37 28.6c2.6 2 7 2.4 11.4.6M36.6 33c2.6 2 6.6 2.2 10.6.6" stroke="${ENGRAVE}" stroke-width=".6" opacity=".45" fill="none"/>
<path d="M39.4 25.4c2-1.4 5-1.6 7.4-.2" stroke="${HI}" stroke-width=".7" opacity=".7" fill="none"/>
<path d="M30 52.4c4.4-1.6 10.4-3.6 13.6-7.4" stroke="url(#g)" stroke-width="1.8" stroke-dasharray="2.4 2.2" stroke-linecap="round" fill="none"/>`,
  // ——— أقسام الرد على الأديان والضلالات ———

  // الرد على الهندوس والبوذية: زهرة لوتس تعلوها عجلة الدارما مكسورة
  "refuting-hindus-buddhists": (() => {
    let s = "";
    // اللوتس
    s += `<path d="M32 50.6c-6.4-2.4-9.4-7.6-8.4-13.6 4.4 1.6 7.4 6.4 8.4 13.6Z" fill="#d9b867"/>`;
    s += `<path d="M32 50.6c6.4-2.4 9.4-7.6 8.4-13.6-4.4 1.6-7.4 6.4-8.4 13.6Z" fill="url(#d)"/>`;
    s += `<path d="M32 50.6c-9.6.4-16-3.6-18.4-9.4 6-1.2 13.6 2.6 18.4 9.4Z" fill="url(#g)"/>`;
    s += `<path d="M32 50.6c9.6.4 16-3.6 18.4-9.4-6-1.2-13.6 2.6-18.4 9.4Z" fill="url(#d)"/>`;
    s += `<path d="M32 50.6c-3.2-4.4-3.2-10 0-15.6 3.2 5.6 3.2 11.2 0 15.6Z" fill="url(#g)"/>`;
    s += `<path d="M31.2 47.6c-1-3-1-6.2.8-10" stroke="${HI}" stroke-width=".6" opacity=".7" fill="none"/>`;
    s += `<path d="M16.4 42.6c4.4.2 9.4 2.8 13.4 6.6" stroke="${HI}" stroke-width=".6" opacity=".6" fill="none"/>`;
    // عجلة الدارما
    const cx = 32, cy = 22.4;
    let spokes = "";
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + Math.PI / 8;
      const [x1, y1] = pt(a, 2.6, cx, cy);
      const [x2, y2] = pt(a, 9.2, cx, cy);
      spokes += `M${x1} ${y1}L${x2} ${y2}`;
    }
    let wheel = `<circle cx="${cx}" cy="${cy}" r="10.2" fill="none" stroke="url(#g)" stroke-width="2.2"/>`;
    wheel += `<path d="${spokes}" stroke="url(#g)" stroke-width="1.2"/>`;
    wheel += `<circle cx="${cx}" cy="${cy}" r="2.6" fill="url(#g)"/>`;
    for (let k = 0; k < 8; k++) {
      const [x, y] = pt((k * Math.PI) / 4 + Math.PI / 8, 11.6, cx, cy);
      wheel += `<circle cx="${x}" cy="${y}" r="1.1" fill="url(#g)"/>`;
    }
    wheel += `<path d="M24.4 16.6a10.2 10.2 0 0 1 5-3.8" stroke="${HI}" stroke-width=".6" opacity=".75" fill="none"/>`;
    // نصفان منفصلان بشقّ مائل
    s += `<clipPath id="wl"><path d="M10 6H33.4l-2.4 5 3 4.6-2.6 4.4 3.2 5-2.4 4.8 2.6 6.2H10Z"/></clipPath>`;
    s += `<clipPath id="wr"><path d="M54 6H33.4l-2.4 5 3 4.6-2.6 4.4 3.2 5-2.4 4.8 2.6 6.2H54Z"/></clipPath>`;
    s += `<g clip-path="url(#wl)" transform="translate(-.8 0) rotate(-5 32 34)">${wheel}</g>`;
    s += `<g clip-path="url(#wr)" transform="translate(.8 0) rotate(5 32 34)">${wheel}</g>`;
    s += `<g fill="url(#g)"><polygon points="33.4,35.2 34.8,34.4 34.6,36"/><polygon points="31,37 32.2,36.6 31.8,37.8"/></g>`;
    return s;
  })(),

  // الرد على السحر والشعوذة: كرة عرّاف متشقّقة على قاعدة وفيها عين مشطوبة
  "refuting-sorcery": `
<path d="M21.4 50.6h21.2l-2.4-5.6H23.8Z" fill="url(#d)"/>
<path d="M19.4 51.4h25.2" stroke="url(#g)" stroke-width="1.8" stroke-linecap="round"/>
<path d="M24.2 45.4c1.4-2.2 4.4-3.4 7.8-3.4s6.4 1.2 7.8 3.4Z" fill="url(#g)"/>
<path d="M24.6 48.4h14.8" stroke="${ENGRAVE}" stroke-width=".6" opacity=".45"/>
<circle cx="32" cy="28" r="14.2" fill="url(#g)"/>
<circle cx="32" cy="28" r="12.2" fill="#0d3a2b" opacity=".55"/>
<path d="M21.6 28q10.4-9.2 20.8 0-10.4 9.2-20.8 0Z" fill="url(#g)"/>
<circle cx="32" cy="28" r="3.6" fill="${ENGRAVE}"/>
<circle cx="30.8" cy="26.8" r="1" fill="${HI}" opacity=".85"/>
<path d="M22.4 19.4 41.6 36.6" stroke="#0b3326" stroke-width="2.4" stroke-linecap="round"/>
<path d="M22.4 19.4 41.6 36.6" stroke="url(#g)" stroke-width="1" stroke-linecap="round"/>
<path d="M33.6 14 31.4 18.6l2.6 2.2-2 3.2M44.4 25.2l-4 1.2.4 3" stroke="#0b3326" stroke-width="1" fill="none" stroke-linejoin="bevel"/>
<path d="M22.6 20.4a12 12 0 0 1 6.4-5.6" stroke="${HI}" stroke-width=".9" opacity=".8" fill="none" stroke-linecap="round"/>
<g fill="url(#g)"><polygon points="46.4,19 48.4,17.8 48,20.2"/><polygon points="45.4,14.6 46.6,14 46.4,15.4"/><polygon points="16.6,33.4 18.4,32.8 17.6,34.6"/></g>`,

  // طلب العلم الشرعي: كتاب مفتوح يعلوه سراج مضيء
  "learn-sharia": `
<g stroke="url(#g)" stroke-width="1.3" stroke-linecap="round"><path d="M32 9.4v2.8M23.4 12.4l1.6 2.3M40.6 12.4 39 14.7M18 19.4l2.6 1M46 19.4l-2.6 1"/></g>
<path d="M32 14.4c3.4 4 4.6 6.2 4.6 8.6a4.6 4.6 0 0 1-9.2 0c0-2.4 1.2-4.6 4.6-8.6Z" fill="url(#g)"/>
<path d="M32 20c1.4 1.8 1.9 2.8 1.9 3.8a1.9 1.9 0 0 1-3.8 0c0-1 .5-2 1.9-3.8Z" fill="${HI}" opacity=".85"/>
<path d="M25.6 28.6h12.8l-2.2 3.8h-8.4Z" fill="url(#d)"/>
<path d="M13 35.6V49.4C20.6 47.8 27 48 32 51.2 37 48 43.4 47.8 51 49.4V35.6Z" fill="url(#d)"/>
<path d="M32 36C27 32.8 21 32.8 14.8 34.2V47.2C21 45.8 27 45.8 32 49Z" fill="url(#g)"/>
<path d="M32 36C37 32.8 43 32.8 49.2 34.2V47.2C43 45.8 37 45.8 32 49Z" fill="url(#g)"/>
<path d="M32 36V49" stroke="${ENGRAVE}" stroke-width=".7" opacity=".6"/>
<g fill="none" stroke="${ENGRAVE}" stroke-width=".6" opacity=".5"><path d="M17.8 37.6q6-1.2 11.4.6M17.8 40.8q6-1.2 11.4.6M17.8 44q6-1.2 11.4.6M34.8 38.2q5.4-1.8 11.4-.6M34.8 41.4q5.4-1.8 11.4-.6M34.8 44.6q5.4-1.8 11.4-.6"/></g>`,

  // جرح وتعديل: سجلّ الرواة وعليه ختما التعديل (صح) والجرح (خطأ)
  // البحث في دروس العلماء (منصة فقيه): موجة صوت داخل عدسة بحث
  faqieh: `
<path d="M40.5 40.5l8.6 8.6" stroke="${ENGRAVE}" stroke-width="8" stroke-linecap="round"/>
<path d="M40.5 40.5l8.6 8.6" stroke="url(#d)" stroke-width="5.6" stroke-linecap="round"/>
<circle cx="28.6" cy="28.6" r="15.4" fill="#1b6b4f" stroke="url(#g)" stroke-width="3.4"/>
<path d="M17.6 24.4a12 12 0 0 1 8.4-7.6" fill="none" stroke="${HI}" stroke-width="1.1" stroke-linecap="round" opacity=".75"/>
<path d="M20.6 26.8v3.6M24.6 23.4v10.4M28.6 20.6v16M32.6 24.4v8.4M36.6 27v3.2" fill="none" stroke="url(#g)" stroke-width="2.4" stroke-linecap="round"/>`,

  "jarh-wa-tadil": `
<rect x="17" y="12" width="30" height="33" rx="2" fill="url(#g)"/>
<rect x="43.4" y="12" width="3.6" height="33" rx="1.4" fill="url(#d)"/>
<rect x="19.6" y="14.6" width="21.4" height="27.8" rx=".8" fill="none" stroke="${ENGRAVE}" stroke-width=".7" opacity=".5"/>
<g stroke="${ENGRAVE}" stroke-width="1.3" stroke-linecap="round" opacity=".65"><path d="M27 19.4h11M27 24.4h11M27 29.4h11"/></g>
<g fill="${ENGRAVE}" opacity=".7"><circle cx="23.2" cy="19.4" r="1.2"/><circle cx="23.2" cy="24.4" r="1.2"/><circle cx="23.2" cy="29.4" r="1.2"/></g>
<path d="M18.2 13.2h24" stroke="${HI}" stroke-width=".6" opacity=".7"/>
<circle cx="41.6" cy="42.6" r="8.4" fill="${ENGRAVE}"/>
<circle cx="41.6" cy="42.6" r="7.4" fill="#1b6b4f" stroke="url(#g)" stroke-width="1.8"/>
<path d="M37.8 42.8l2.8 3 5-6" fill="none" stroke="${HI}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="22.4" cy="42.6" r="8.4" fill="${ENGRAVE}"/>
<circle cx="22.4" cy="42.6" r="7.4" fill="url(#d)" stroke="url(#g)" stroke-width="1.8"/>
<path d="M19.4 39.6l6 6M25.4 39.6l-6 6" fill="none" stroke="${HI}" stroke-width="2.3" stroke-linecap="round"/>`,
};

mkdirSync(OUT, { recursive: true });
for (const [slug, body] of Object.entries(icons)) {
  const svg = wrap(slug, body, { clipScene: slug === "seerah" })
    .replace(/\n\s*/g, "")
    .replace(/>\s+</g, "><");
  writeFileSync(join(OUT, `${slug}.svg`), svg);
}
console.log(`wrote ${Object.keys(icons).length} icons to ${OUT}`);

// ——— ميداليات «طلب العلم الشرعي» (public/icons/learn/) ———
// الرسم وحده بخلفية شفافة ليُركَّب فوق قرص ملوّن (CSS) وحلقة زخرفية تدور ببطء.
const LEARN_OUT = join(OUT, "..", "learn");
const LEARN_MOTIFS = [
  "learn-sharia", "aqeedah", "fiqh", "usul-al-fiqh", "hadith", "mustalah-al-hadith", "tafsir", "ulum-al-tafsir",
  "tajweed", "arabic-language", "seerah", "tazkiyah",
];
const minify = (s) => s.replace(/\n\s*/g, "").replace(/>\s+</g, "><");

/** نفس القالب بلا القرص والحلقتين. */
const motif = (slug) =>
  wrap(slug, icons[slug], { clipScene: slug === "seerah" }).replace(/<circle cx="32" cy="32" r="(?:31\.5|29\.6|27\.8)"[^>]*\/>\n/g, "");

/** حلقة زخرفية: ثماني بتلات متشابكة ونقاط ذهبية. */
function learnRing() {
  const c = 60;
  const petals = Array.from({ length: 16 }, (_, k) => {
    const a = (k * Math.PI) / 8;
    const [x1, y1] = pt(a - Math.PI / 8, 47, c, c);
    const [x2, y2] = pt(a + Math.PI / 8, 47, c, c);
    const [qx, qy] = pt(a, 65, c, c);
    return `M${x1} ${y1}Q${qx} ${qy} ${x2} ${y2}`;
  }).join("");
  const dots = Array.from({ length: 16 }, (_, k) => {
    const [x, y] = pt((k * Math.PI) / 8, 58, c, c);
    return `<circle cx="${x}" cy="${y}" r="${k % 2 ? 0.9 : 1.5}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
<defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdf0c4"/><stop offset=".35" stop-color="#d4b26a"/><stop offset=".65" stop-color="#a7832f"/><stop offset="1" stop-color="#eccf88"/></linearGradient></defs>
<path d="${petals}" fill="none" stroke="url(#r)" stroke-width="1.2"/>
<circle cx="60" cy="60" r="47" fill="none" stroke="url(#r)" stroke-width="1.6"/>
<g fill="#d4b26a">${dots}</g>
</svg>
`;
}

/** نجمة ثمانية كبيرة بخطوط رفيعة لخلفيات الأقسام الداكنة. */
function ornamentStar() {
  const sq = (h, w, o) => [0, 22.5, 45, 67.5].map((d, i) =>
    `<rect x="${-h}" y="${-h}" width="${2 * h}" height="${2 * h}" transform="rotate(${d})" stroke-width="${w}" opacity="${i % 2 ? o * 0.5 : o}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-200 -200 400 400" width="400" height="400">
<g fill="none" stroke="#d4b26a">${sq(136, 1.2, 1)}${sq(96, 1, 0.8)}${sq(58, 1, 0.7)}<circle r="193" stroke-width=".8"/><circle r="136" stroke-width=".6"/><circle r="41" stroke-width=".8"/></g>
</svg>
`;
}

mkdirSync(LEARN_OUT, { recursive: true });
for (const slug of LEARN_MOTIFS) writeFileSync(join(LEARN_OUT, `${slug}.svg`), minify(motif(slug)));
writeFileSync(join(LEARN_OUT, "ring.svg"), minify(learnRing()));
writeFileSync(join(LEARN_OUT, "ornament.svg"), minify(ornamentStar()));
console.log(`wrote ${LEARN_MOTIFS.length + 2} learning icons to ${LEARN_OUT}`);
