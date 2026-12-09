import React from 'react';
import { CanvasElement, FrameShape, MagazineFontFamily } from '../types/magazine';

export const MAGAZINE_FONT_OPTIONS: Array<{ value: MagazineFontFamily; label: string }> = [
  { value: 'Playfair Display', label: 'Playfair Display (Editorial Klasik)' },
  { value: 'Cormorant Garamond', label: 'Cormorant Garamond (Majalah Elegan)' },
  { value: 'Lora', label: 'Lora (Artikel & Sastra)' },
  { value: 'Merriweather', label: 'Merriweather (Bacaan Nyaman)' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Modern Bersih)' },
  { value: 'Poppins', label: 'Poppins (Sekolah & Populer)' },
  { value: 'Nunito', label: 'Nunito (Ramah Anak & Ceria)' },
  { value: 'Oswald', label: 'Oswald (Judul Tegas / Headline)' },
  { value: 'JetBrains Mono', label: 'JetBrains Mono (Data & Kode)' },
];

export const FRAME_SHAPE_OPTIONS: Array<{ value: FrameShape; label: string }> = [
  { value: 'rect', label: 'Persegi Tajam' },
  { value: 'rounded', label: 'Sudut Membulat' },
  { value: 'pill', label: 'Kapsul / Pill' },
  { value: 'circle', label: 'Lingkaran / Oval' },
  { value: 'arch', label: 'Lengkungan Kubah' },
  { value: 'bevel', label: 'Sudut Terpotong (Bevel)' },
  { value: 'double-frame', label: 'Bingkai Editorial Ganda' },
  { value: 'octagon', label: 'Segi Delapan (Lencana)' },
];

export const PAGE_BACKGROUND_SWATCHES: Array<{ name: string; color: string }> = [
  { name: 'Putih Bersih', color: '#FFFFFF' },
  { name: 'Kertas Hangat', color: '#FAF8F5' },
  { name: 'Krem Majalah', color: '#FEFCE8' },
  { name: 'Biru Lembut', color: '#EFF6FF' },
  { name: 'Hijau Mint', color: '#ECFDF5' },
  { name: 'Abu Muda', color: '#F1F5F9' },
  { name: 'Biru Navy', color: '#1E3A8A' },
  { name: 'Hijau Zamrud', color: '#064E3B' },
  { name: 'Gelap Elegan', color: '#0F172A' },
];

export function getElementFrameStyle(el: CanvasElement): React.CSSProperties {
  const shape = el.frameShape || 'rect';
  let borderRadius: string | undefined = el.borderRadiusPx ? `${el.borderRadiusPx}px` : undefined;
  let clipPath: string | undefined;

  if (shape === 'rounded') borderRadius = '14px';
  else if (shape === 'pill') borderRadius = '999px';
  else if (shape === 'circle') borderRadius = '50%';
  else if (shape === 'arch') borderRadius = '999px 999px 8px 8px';
  else if (shape === 'bevel') {
    clipPath = 'polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0 calc(100% - 14px), 0 14px)';
  } else if (shape === 'octagon') {
    clipPath = 'polygon(22% 0%, 78% 0%, 100% 22%, 100% 78%, 78% 100%, 22% 100%, 0% 78%, 0% 22%)';
  }

  const effectiveBorderStyle = shape === 'double-frame' ? 'double' : el.borderStyle || 'solid';
  const effectiveBorderWidth =
    shape === 'double-frame'
      ? Math.max(4, el.borderWidthPx || 4)
      : el.borderWidthPx || 0;

  return {
    borderRadius,
    clipPath,
    borderStyle: effectiveBorderWidth > 0 ? effectiveBorderStyle : undefined,
    borderWidth: effectiveBorderWidth > 0 ? `${effectiveBorderWidth}px` : undefined,
    borderColor: effectiveBorderWidth > 0 ? el.borderColor || '#1E3A8A' : undefined,
    boxShadow: el.shadowEnabled ? '0 8px 20px rgba(15, 23, 42, 0.14)' : undefined,
  };
}

export interface OrnamentDef {
  id: string;
  name: string;
  theme: 'Editorial' | 'Sekolah & Prestasi' | 'Kreatif & Anak' | 'Islami & Karakter' | 'Alam & Adiwiyata';
  defaultW: number;
  defaultH: number;
  defaultColor: string;
  svgBody: (color: string) => string;
}

export const ORNAMENT_THEMES = [
  'Semua',
  'Editorial',
  'Sekolah & Prestasi',
  'Kreatif & Anak',
  'Islami & Karakter',
  'Alam & Adiwiyata',
] as const;

export const ORNAMENTS_LIBRARY: OrnamentDef[] = [
  {
    id: 'orn-divider-diamond',
    name: 'Pembatas Berlian Editorial',
    theme: 'Editorial',
    defaultW: 120,
    defaultH: 10,
    defaultColor: '#1D4ED8',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 30">
        <line x1="8" y1="15" x2="155" y2="15" stroke="${c}" stroke-width="2"/>
        <polygon points="180,4 192,15 180,26 168,15" fill="${c}"/>
        <line x1="205" y1="15" x2="352" y2="15" stroke="${c}" stroke-width="2"/>
      </svg>`,
  },
  {
    id: 'orn-quote-mark',
    name: 'Tanda Kutip Besar',
    theme: 'Editorial',
    defaultW: 24,
    defaultH: 18,
    defaultColor: '#1E3A8A',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90">
        <path d="M18 54 C18 30 30 16 50 10 L56 22 C43 27 38 35 37 45 H52 V78 H18 Z M68 54 C68 30 80 16 100 10 L106 22 C93 27 88 35 87 45 H102 V78 H68 Z" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'orn-corner-frame',
    name: 'Ornamen Sudut Klasik',
    theme: 'Editorial',
    defaultW: 32,
    defaultH: 32,
    defaultColor: '#0F172A',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <path d="M8 92 V8 H92 M18 76 V18 H76" fill="none" stroke="${c}" stroke-width="4"/>
        <rect x="14" y="14" width="12" height="12" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'orn-ribbon-banner',
    name: 'Pita Judul Rubrik',
    theme: 'Editorial',
    defaultW: 110,
    defaultH: 22,
    defaultColor: '#1D4ED8',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 64">
        <polygon points="0,12 28,12 18,32 28,52 0,52 12,32" fill="${c}" fill-opacity="0.72"/>
        <polygon points="320,12 292,12 302,32 292,52 320,52 308,32" fill="${c}" fill-opacity="0.72"/>
        <rect x="24" y="6" width="272" height="52" rx="4" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'orn-trophy',
    name: 'Ikon Piala Prestasi',
    theme: 'Sekolah & Prestasi',
    defaultW: 24,
    defaultH: 24,
    defaultColor: '#D97706',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <path d="M28 16 H72 V42 C72 56 62 66 50 66 C38 66 28 56 28 42 Z" fill="${c}"/>
        <path d="M28 24 H14 C14 40 20 46 28 46 M72 24 H86 C86 40 80 46 72 46" fill="none" stroke="${c}" stroke-width="6"/>
        <rect x="44" y="66" width="12" height="14" fill="${c}"/>
        <rect x="30" y="80" width="40" height="8" rx="3" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'orn-open-book',
    name: 'Ikon Buku Literasi',
    theme: 'Sekolah & Prestasi',
    defaultW: 28,
    defaultH: 22,
    defaultColor: '#047857',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90">
        <path d="M12 18 C32 14 48 18 60 28 C72 18 88 14 108 18 V76 C88 70 72 74 60 82 C48 74 32 70 12 76 Z" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>
        <line x1="60" y1="28" x2="60" y2="82" stroke="${c}" stroke-width="5"/>
      </svg>`,
  },
  {
    id: 'orn-grad-cap',
    name: 'Ikon Topi Pendidikan',
    theme: 'Sekolah & Prestasi',
    defaultW: 28,
    defaultH: 22,
    defaultColor: '#1E3A8A',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90">
        <polygon points="60,12 110,34 60,56 10,34" fill="${c}"/>
        <path d="M30 46 V66 C30 74 90 74 90 66 V46" fill="none" stroke="${c}" stroke-width="6"/>
        <line x1="102" y1="36" x2="102" y2="68" stroke="${c}" stroke-width="4"/>
        <circle cx="102" cy="70" r="5" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'orn-medal-star',
    name: 'Lencana Bintang Juara',
    theme: 'Sekolah & Prestasi',
    defaultW: 26,
    defaultH: 26,
    defaultColor: '#B45309',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <circle cx="50" cy="44" r="30" fill="none" stroke="${c}" stroke-width="6"/>
        <polygon points="50,23 56,37 71,39 60,49 63,64 50,57 37,64 40,49 29,39 44,37" fill="${c}"/>
        <path d="M34 70 L28 94 L44 86 M66 70 L72 94 L56 86" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'orn-stars-row',
    name: 'Barisan Bintang Kreatif',
    theme: 'Kreatif & Anak',
    defaultW: 90,
    defaultH: 18,
    defaultColor: '#0284C7',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 50">
        <polygon points="30,6 36,19 50,21 40,30 42,44 30,37 18,44 20,30 10,21 24,19" fill="${c}"/>
        <polygon points="120,4 127,18 142,20 131,30 134,45 120,38 106,45 109,30 98,20 113,18" fill="${c}"/>
        <polygon points="210,6 216,19 230,21 220,30 222,44 210,37 198,44 200,30 190,21 204,19" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'orn-paint-palette',
    name: 'Ikon Seni & Karya Anak',
    theme: 'Kreatif & Anak',
    defaultW: 26,
    defaultH: 26,
    defaultColor: '#2563EB',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <path d="M50 12 C26 12 10 30 10 52 C10 74 28 88 48 88 C55 88 60 82 58 75 C56 69 61 64 68 64 H78 C86 64 90 56 90 48 C90 28 72 12 50 12 Z" fill="none" stroke="${c}" stroke-width="6"/>
        <circle cx="34" cy="38" r="5" fill="${c}"/>
        <circle cx="52" cy="28" r="5" fill="${c}"/>
        <circle cx="70" cy="40" r="5" fill="${c}"/>
        <circle cx="30" cy="58" r="5" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'orn-speech-bubble',
    name: 'Gelembung Catatan / Kutipan',
    theme: 'Kreatif & Anak',
    defaultW: 54,
    defaultH: 40,
    defaultColor: '#0284C7',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
        <path d="M16 14 H144 A10 10 0 0 1 154 24 V82 A10 10 0 0 1 144 92 H58 L30 112 V92 H16 A10 10 0 0 1 6 82 V24 A10 10 0 0 1 16 14 Z" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>
      </svg>`,
  },
  {
    id: 'orn-islamic-star',
    name: 'Ornamen Bintang Segi 8',
    theme: 'Islami & Karakter',
    defaultW: 28,
    defaultH: 28,
    defaultColor: '#047857',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <rect x="20" y="20" width="60" height="60" fill="none" stroke="${c}" stroke-width="5"/>
        <rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)" fill="none" stroke="${c}" stroke-width="5"/>
        <circle cx="50" cy="50" r="10" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'orn-islamic-arch',
    name: 'Bingkai Lengkungan Kubah',
    theme: 'Islami & Karakter',
    defaultW: 60,
    defaultH: 80,
    defaultColor: '#064E3B',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">
        <path d="M12 152 V64 C12 36 36 18 60 8 C84 18 108 36 108 64 V152 Z" fill="none" stroke="${c}" stroke-width="5"/>
        <path d="M22 144 V68 C22 45 41 30 60 21 C79 30 98 45 98 68 V144 Z" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="4 4"/>
      </svg>`,
  },
  {
    id: 'orn-leaf-divider',
    name: 'Pembatas Daun Adiwiyata',
    theme: 'Alam & Adiwiyata',
    defaultW: 110,
    defaultH: 18,
    defaultColor: '#15803D',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 50">
        <line x1="10" y1="25" x2="128" y2="25" stroke="${c}" stroke-width="2"/>
        <path d="M160 25 C144 8 134 14 134 25 C134 36 144 42 160 25 Z" fill="${c}"/>
        <path d="M160 25 C176 8 186 14 186 25 C186 36 176 42 160 25 Z" fill="${c}" fill-opacity="0.7"/>
        <line x1="192" y1="25" x2="310" y2="25" stroke="${c}" stroke-width="2"/>
      </svg>`,
  },
  {
    id: 'orn-sprout',
    name: 'Ikon Tunas Ekologi',
    theme: 'Alam & Adiwiyata',
    defaultW: 24,
    defaultH: 24,
    defaultColor: '#16A34A',
    svgBody: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <path d="M50 86 V42" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
        <path d="M50 52 C26 52 16 36 18 18 C36 16 50 28 50 52 Z" fill="${c}"/>
        <path d="M50 44 C50 22 66 12 84 14 C86 34 74 44 50 44 Z" fill="${c}" fill-opacity="0.75"/>
      </svg>`,
  },
];

export function buildOrnamentDataUrl(ornamentId: string, color: string): string {
  const found = ORNAMENTS_LIBRARY.find((o) => o.id === ornamentId);
  if (!found) return '';
  const svg = found.svgBody(color || found.defaultColor);
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
