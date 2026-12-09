import { DESIGN_TEMPLATES, PAPER_DIMENSIONS_MM, RUBRIC_CATEGORIES } from '../data/constants';
import {
  CanvasElement,
  DesignTemplateId,
  LayoutPresetId,
  MagazinePage,
  MagazineProject,
  PageSpec,
  RubricSection,
} from '../types/magazine';

export function getEffectivePageSizeMm(spec: PageSpec): { widthMm: number; heightMm: number } {
  const base =
    spec.paperSize === 'Custom'
      ? { width: Math.max(80, spec.customWidthMm || 210), height: Math.max(80, spec.customHeightMm || 297) }
      : PAPER_DIMENSIONS_MM[spec.paperSize];

  if (spec.orientation === 'landscape') {
    return {
      widthMm: Math.max(base.width, base.height),
      heightMm: Math.min(base.width, base.height),
    };
  }
  return {
    widthMm: Math.min(base.width, base.height),
    heightMm: Math.max(base.width, base.height),
  };
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function applyLayoutPresetToPage(
  page: MagazinePage,
  preset: LayoutPresetId,
  templateId: DesignTemplateId,
  project: MagazineProject
): MagazinePage {
  const tpl = DESIGN_TEMPLATES.find((t) => t.id === templateId) || DESIGN_TEMPLATES[0];
  const { widthMm, heightMm } = getEffectivePageSizeMm(project.pageSpec);
  const ml = project.pageSpec.marginLeftMm;
  const mr = project.pageSpec.marginRightMm;
  const mt = project.pageSpec.marginTopMm;
  const mb = project.pageSpec.marginBottomMm;
  const cw = Math.max(40, widthMm - ml - mr);
  const ch = Math.max(40, heightMm - mt - mb);
  const sampleImg = project.media[1]?.dataUrl || project.media[0]?.dataUrl || '';

  const text = (
    x: number,
    y: number,
    w: number,
    h: number,
    content: string,
    opts: Partial<CanvasElement> = {}
  ): CanvasElement => ({
    id: uid('el'),
    type: 'text',
    xMm: x,
    yMm: y,
    widthMm: w,
    heightMm: h,
    rotation: 0,
    zIndex: opts.zIndex ?? 2,
    locked: false,
    opacity: 1,
    text: content,
    fontFamily: opts.fontFamily ?? tpl.bodyFont,
    fontSizePt: opts.fontSizePt ?? 10.5,
    fontWeight: opts.fontWeight ?? '400',
    fontStyle: opts.fontStyle ?? 'normal',
    textAlign: opts.textAlign ?? 'left',
    lineHeight: opts.lineHeight ?? 1.6,
    color: opts.color ?? tpl.primaryColor,
    backgroundColor: opts.backgroundColor ?? 'transparent',
    borderColor: 'transparent',
    borderWidthPx: 0,
    borderRadiusPx: 0,
    paddingMm: opts.paddingMm ?? 1.5,
  });

  const shape = (x: number, y: number, w: number, h: number, bg: string, z = 1): CanvasElement => ({
    id: uid('el'),
    type: 'shape',
    shapeKind: 'rect',
    xMm: x,
    yMm: y,
    widthMm: w,
    heightMm: h,
    rotation: 0,
    zIndex: z,
    locked: false,
    opacity: 1,
    backgroundColor: bg,
    borderColor: 'transparent',
    borderWidthPx: 0,
    borderRadiusPx: 0,
  });

  const img = (x: number, y: number, w: number, h: number, url = sampleImg): CanvasElement => ({
    id: uid('el'),
    type: 'image',
    xMm: x,
    yMm: y,
    widthMm: w,
    heightMm: h,
    rotation: 0,
    zIndex: 2,
    locked: false,
    opacity: 1,
    imageUrl: url,
    objectFit: 'cover',
    borderRadiusPx: 0,
  });

  let elements: CanvasElement[] = [];
  let bg = tpl.bgColor;

  switch (preset) {
    case 'cover': {
      bg = tpl.primaryColor;
      elements = [
        shape(0, 0, widthMm, 38, tpl.accentColor, 1),
        text(ml, 9, cw, 16, project.magazineName.toUpperCase(), {
          fontFamily: tpl.headingFont,
          fontSizePt: 26,
          fontWeight: '700',
          color: '#FFFFFF',
        }),
        text(ml, 24, cw, 10, `${project.editionNumber} · ${project.publishMonth} · ${project.schoolName}`, {
          fontSizePt: 9,
          fontWeight: '600',
          color: '#E2E8F0',
        }),
        ...(sampleImg ? [img(ml, 46, cw, ch * 0.44)] : []),
        text(ml, 52 + ch * 0.44, cw, 32, project.mainTheme, {
          fontFamily: tpl.headingFont,
          fontSizePt: 26,
          fontWeight: '700',
          color: '#FFFFFF',
          lineHeight: 1.2,
        }),
        text(ml, 88 + ch * 0.44, cw, 18, project.tagline, {
          fontSizePt: 11,
          color: '#CBD5E1',
        }),
      ];
      break;
    }
    case 'daftar-isi': {
      const tocLines = project.pages
        .map((p) => `${String(p.pageNumber).padStart(2, '0')}   ${p.title}`)
        .join('\n');
      elements = [
        text(ml, mt, cw, 16, 'DAFTAR ISI', {
          fontFamily: tpl.headingFont,
          fontSizePt: 22,
          fontWeight: '700',
          color: tpl.accentColor,
        }),
        shape(ml, mt + 15, 42, 1.2, tpl.accentColor, 2),
        text(ml, mt + 24, cw, ch - 26, tocLines, {
          fontSizePt: 10.5,
          lineHeight: 1.9,
        }),
      ];
      break;
    }
    case 'artikel-1-kolom': {
      elements = [
        text(ml, mt, cw, 18, 'Judul Artikel Utama Satu Kolom', {
          fontFamily: tpl.headingFont,
          fontSizePt: 22,
          fontWeight: '700',
        }),
        text(ml, mt + 18, cw, 10, 'Ditulis oleh Tim Redaksi Sekolah · Rubrik Utama', {
          fontSizePt: 9.5,
          fontStyle: 'italic',
          color: tpl.accentColor,
        }),
        text(
          ml,
          mt + 34,
          cw,
          ch - 36,
          'Paragraf pembuka artikel satu kolom memberikan ruang baca yang tenang untuk sambutan, esai reflektif guru, atau laporan mendalam kegiatan sekolah.\n\nAnda dapat mengganti seluruh teks ini secara langsung atau menyisipkan naskah dari modul Penulis AI dan Bank Artikel.',
          { fontSizePt: 11, lineHeight: 1.7 }
        ),
      ];
      break;
    }
    case 'artikel-2-kolom': {
      const colW = (cw - 8) / 2;
      elements = [
        text(ml, mt, cw, 18, 'Berita Sekolah Dua Kolom Seimbang', {
          fontFamily: tpl.headingFont,
          fontSizePt: 20,
          fontWeight: '700',
        }),
        shape(ml, mt + 18, cw, 0.8, tpl.accentColor, 2),
        text(
          ml,
          mt + 26,
          colW,
          ch - 28,
          'Kolom pertama memuat teras berita dan latar belakang kegiatan. Pastikan unsur 5W+1H tertulis jelas dan akurat sesuai catatan panitia.',
          { fontSizePt: 10.5, lineHeight: 1.65 }
        ),
        text(
          ml + colW + 8,
          mt + 26,
          colW,
          ch - 28,
          'Kolom kedua melanjutkan kutipan narasumber sekolah serta dampak kegiatan bagi peserta didik dan lingkungan belajar.',
          { fontSizePt: 10.5, lineHeight: 1.65 }
        ),
      ];
      break;
    }
    case 'artikel-3-kolom': {
      const colW = (cw - 12) / 3;
      elements = [
        text(ml, mt, cw, 16, 'Rubrik Editorial Tiga Kolom', {
          fontFamily: tpl.headingFont,
          fontSizePt: 20,
          fontWeight: '700',
          color: tpl.accentColor,
        }),
        text(ml, mt + 24, colW, ch - 26, 'Kolom 1: Pengantar topik dan konteks pembelajaran di sekolah.', { fontSizePt: 9.5 }),
        text(ml + colW + 6, mt + 24, colW, ch - 26, 'Kolom 2: Pelaksanaan kegiatan serta keterlibatan aktif siswa.', { fontSizePt: 9.5 }),
        text(ml + (colW + 6) * 2, mt + 24, colW, ch - 26, 'Kolom 3: Kesimpulan dan rencana tindak lanjut semester berjalan.', { fontSizePt: 9.5 }),
      ];
      break;
    }
    case 'foto-full-page': {
      elements = [
        ...(sampleImg ? [img(ml, mt, cw, ch - 24)] : []),
        text(ml, mt + ch - 20, cw, 18, 'Keterangan Foto: Dokumentasi kegiatan utama sekolah. Kredit Fotografer: Tim Dokumentasi Sekolah.', {
          fontSizePt: 9,
          fontStyle: 'italic',
          color: '#475569',
        }),
      ];
      break;
    }
    case 'foto-dan-artikel': {
      const colW = (cw - 8) / 2;
      elements = [
        text(ml, mt, cw, 15, 'Liputan Khusus & Dokumentasi', {
          fontFamily: tpl.headingFont,
          fontSizePt: 20,
          fontWeight: '700',
        }),
        ...(sampleImg ? [img(ml, mt + 18, cw, ch * 0.38)] : []),
        text(ml, mt + 24 + ch * 0.38, colW, ch * 0.5, 'Isi berita bagian kiri mendeskripsikan jalannya acara sejak pembukaan hingga penutupan.', { fontSizePt: 10 }),
        text(ml + colW + 8, mt + 24 + ch * 0.38, colW, ch * 0.5, 'Isi berita bagian kanan mengulas pesan pembina dan kesan peserta didik.', { fontSizePt: 10 }),
      ];
      break;
    }
    case 'galeri-foto': {
      const boxW = (cw - 8) / 2;
      const boxH = (ch - 44) / 2;
      elements = [
        text(ml, mt, cw, 14, 'GALERI DOKUMENTASI KEGIATAN', {
          fontFamily: tpl.headingFont,
          fontSizePt: 19,
          fontWeight: '700',
          color: tpl.accentColor,
        }),
        ...(sampleImg
          ? [
              img(ml, mt + 20, boxW, boxH - 12),
              img(ml + boxW + 8, mt + 20, boxW, boxH - 12),
              img(ml, mt + 26 + boxH, boxW, boxH - 12),
              img(ml + boxW + 8, mt + 26 + boxH, boxW, boxH - 12),
            ]
          : []),
        text(ml, mt + 10 + boxH, boxW, 10, 'Caption Foto 1', { fontSizePt: 8.5 }),
        text(ml + boxW + 8, mt + 10 + boxH, boxW, 10, 'Caption Foto 2', { fontSizePt: 8.5 }),
        text(ml, mt + ch - 10, boxW, 10, 'Caption Foto 3', { fontSizePt: 8.5 }),
        text(ml + boxW + 8, mt + ch - 10, boxW, 10, 'Caption Foto 4', { fontSizePt: 8.5 }),
      ];
      break;
    }
    case 'wawancara': {
      elements = [
        text(ml, mt, cw, 15, 'WAWANCARA WARGA SEKOLAH', {
          fontFamily: tpl.headingFont,
          fontSizePt: 20,
          fontWeight: '700',
          color: tpl.accentColor,
        }),
        shape(ml, mt + 20, cw, 34, '#F1F5F9', 1),
        text(ml + 4, mt + 24, cw - 8, 26, '“Kutipan kunci narasumber yang menginspirasi pembaca diletakkan di kotak sorotan ini.”\n— [Nama Narasumber], [Jabatan/Kelas]', {
          fontFamily: 'Playfair Display',
          fontSizePt: 11.5,
          fontStyle: 'italic',
        }),
        text(ml, mt + 62, cw, ch - 64, 'Redaksi: Pertanyaan pembuka mengenai peran atau prestasi?\n\nNarasumber: Jawaban lengkap hasil wawancara langsung.\n\nRedaksi: Harapan untuk warga sekolah ke depan?\n\nNarasumber: Pesan penutup untuk siswa dan guru.', {
          fontSizePt: 10.5,
          lineHeight: 1.65,
        }),
      ];
      break;
    }
    case 'infografis': {
      const cardW = (cw - 8) / 2;
      elements = [
        text(ml, mt, cw, 16, 'INFOGRAFIS DATA SEKOLAH', {
          fontFamily: tpl.headingFont,
          fontSizePt: 20,
          fontWeight: '700',
        }),
        shape(ml, mt + 24, cardW, 44, '#EFF6FF', 1),
        text(ml + 4, mt + 28, cardW - 8, 36, '100%\nPartisipasi Gerakan Literasi', { fontSizePt: 12, fontWeight: '700', color: tpl.accentColor }),
        shape(ml + cardW + 8, mt + 24, cardW, 44, '#ECFDF5', 1),
        text(ml + cardW + 12, mt + 28, cardW - 8, 36, '24\nJudul Karya Siswa Terbit', { fontSizePt: 12, fontWeight: '700', color: '#047857' }),
        text(ml, mt + 78, cw, ch - 80, 'Catatan Sumber Data: Lengkapi angka statistik di atas hanya berdasarkan data resmi sekolah (Dapodik, perpustakaan, atau kesiswaan).', {
          fontSizePt: 10,
          lineHeight: 1.6,
        }),
      ];
      break;
    }
    case 'timeline': {
      elements = [
        text(ml, mt, cw, 16, 'LINIMASA KEGIATAN SEMESTER', {
          fontFamily: tpl.headingFont,
          fontSizePt: 20,
          fontWeight: '700',
          color: tpl.accentColor,
        }),
        shape(ml + 6, mt + 24, 1.5, ch - 30, tpl.accentColor, 1),
        text(ml + 14, mt + 24, cw - 14, 34, '01 · AGUSTUS 2026\nMasa Pengenalan Lingkungan Sekolah & Pembentukan Tim Redaksi', { fontSizePt: 10.5 }),
        text(ml + 14, mt + 68, cw - 14, 34, '02 · SEPTEMBER 2026\nPekan Kreativitas Pelajar & Penerbitan Majalah Edisi 01', { fontSizePt: 10.5 }),
        text(ml + 14, mt + 112, cw - 14, 34, '03 · OKTOBER 2026\nPeringatan Bulan Bahasa & Pameran Literasi Kelas', { fontSizePt: 10.5 }),
      ];
      break;
    }
    case 'karya-anak': {
      elements = [
        text(ml, mt, cw, 16, 'RUANG KARYA PESERTA DIDIK', {
          fontFamily: tpl.headingFont,
          fontSizePt: 20,
          fontWeight: '700',
          color: tpl.accentColor,
        }),
        text(ml, mt + 22, cw * 0.52, ch - 26, 'Judul Puisi / Cerpen Karya Siswa\nOleh: [Nama Siswa, Kelas]\n\nTuliskan karya asli siswa di sini tanpa mengubah gaya bahasa khas penulisnya...', {
          fontFamily: 'Lora',
          fontSizePt: 10.5,
          fontStyle: 'italic',
          lineHeight: 1.7,
        }),
        ...(sampleImg ? [img(ml + cw * 0.56, mt + 22, cw * 0.44, ch * 0.5)] : []),
      ];
      break;
    }
    case 'prestasi': {
      elements = [
        text(ml, mt, cw, 16, 'PRESTASI WARGA SEKOLAH', {
          fontFamily: tpl.headingFont,
          fontSizePt: 21,
          fontWeight: '700',
          color: tpl.accentColor,
        }),
        shape(ml, mt + 22, cw, 2, tpl.accentColor, 2),
        text(ml, mt + 30, cw, ch - 34, '1. [Nama Siswa / Tim] — [Cabang Lomba & Tingkat Kejuaraan]\n2. [Nama Siswa / Tim] — [Cabang Lomba & Tingkat Kejuaraan]\n3. [Nama Guru / Sekolah] — [Penghargaan Resmi]\n\nVerifikasi data prestasi berdasarkan sertifikat/SK resmi sekolah.', {
          fontSizePt: 10.5,
          lineHeight: 1.8,
        }),
      ];
      break;
    }
  }

  return {
    ...page,
    backgroundColor: bg,
    elements,
    updatedAt: new Date().toISOString(),
  };
}

export function resizeProjectPageCount(project: MagazineProject, targetCount: number): MagazinePage[] {
  const safeTarget = Math.max(4, Math.min(128, Math.round(targetCount)));
  const current = [...project.pages].sort((a, b) => a.pageNumber - b.pageNumber);

  if (safeTarget === current.length) return current;

  if (safeTarget > current.length) {
    const added: MagazinePage[] = [];
    for (let i = current.length + 1; i <= safeTarget; i++) {
      added.push({
        id: uid('pg'),
        projectId: project.id,
        pageNumber: i,
        title: i === safeTarget ? 'Sampul Belakang / Halaman Tambahan' : `Halaman ${i}`,
        locked: false,
        backgroundColor: '#FFFFFF',
        elements: [
          {
            id: uid('el'),
            type: 'text',
            xMm: project.pageSpec.marginLeftMm,
            yMm: project.pageSpec.marginTopMm,
            widthMm: 160,
            heightMm: 18,
            rotation: 0,
            zIndex: 2,
            locked: false,
            opacity: 1,
            text: `Halaman ${i} — Siap Diisi Konten`,
            fontFamily: 'Playfair Display',
            fontSizePt: 18,
            fontWeight: '700',
            color: '#0F172A',
          },
        ],
        updatedAt: new Date().toISOString(),
      });
    }
    return [...current, ...added];
  }

  // When reducing page count, preserve pages with user content first from the front and re-number
  return current.slice(0, safeTarget).map((p, idx) => ({
    ...p,
    pageNumber: idx + 1,
  }));
}

export function generateOfflinePagePlan(
  projectId: string,
  totalPages: number,
  theme: string
): RubricSection[] {
  const count = Math.max(8, Math.min(96, totalPages));
  const core: Array<{ category: string; title: string; pages: number; desc: string; target: string }> = [
    { category: 'Sampul depan', title: 'Sampul Depan', pages: 1, desc: `Visual utama tema "${theme}".`, target: 'Logo sekolah & foto unggulan' },
    { category: 'Salam redaksi', title: 'Salam Redaksi', pages: 1, desc: 'Pengantar tim redaksi & susunan pengurus.', target: 'Naskah editorial pembuka' },
    { category: 'Sambutan kepala sekolah', title: 'Sambutan Kepala Sekolah', pages: 1, desc: 'Pesan dan arahan kepala sekolah.', target: 'Sambutan resmi kepala sekolah' },
    { category: 'Daftar isi', title: 'Daftar Isi', pages: 1, desc: 'Navigasi seluruh halaman majalah.', target: 'Daftar rubrik & nomor halaman' },
    { category: 'Sampul belakang', title: 'Sampul Belakang', pages: 1, desc: 'Identitas sekolah & kutipan penutup.', target: 'Identitas sekolah & logo' },
  ];

  const remaining = count - 5;
  const middlePool = [
    { category: 'Profil sekolah', title: 'Profil, Visi & Misi Sekolah', desc: 'Identitas, sejarah singkat, dan visi misi.', target: 'Dokumen profil sekolah' },
    { category: 'Berita sekolah', title: 'Berita Utama Sekolah', desc: 'Liputan kegiatan unggulan semester berjalan.', target: 'Artikel berita 2 kolom' },
    { category: 'Program unggulan', title: 'Program Unggulan & Pembiasaan', desc: 'Program literasi, numerasi, dan karakter.', target: 'Artikel & foto program' },
    { category: 'Kegiatan pembelajaran', title: 'Pembelajaran & Proyek Siswa', desc: 'Dokumentasi praktik baik pembelajaran di kelas.', target: 'Laporan proyek kelas' },
    { category: 'Wawancara warga sekolah', title: 'Wawancara Inspiratif', desc: 'Bincang hangat bersama siswa/guru berprestasi.', target: 'Teks tanya jawab' },
    { category: 'Galeri foto', title: 'Galeri Dokumentasi Sekolah', desc: 'Foto-foto kegiatan warga sekolah.', target: '4 foto dokumentasi beresolusi baik' },
    { category: 'Karya peserta didik', title: 'Karya Peserta Didik', desc: 'Puisi, cerpen, dan karya seni siswa.', target: 'Naskah asli peserta didik' },
    { category: 'Karya guru', title: 'Karya & Opini Guru', desc: 'Refleksi dan inovasi pembelajaran guru.', target: 'Esai guru' },
    { category: 'Prestasi sekolah', title: 'Prestasi Sekolah & Siswa', desc: 'Daftar kejuaraan resmi semester ini.', target: 'Data SK prestasi' },
    { category: 'Informasi dan agenda', title: 'Informasi & Kalender Pendidikan', desc: 'Agenda semester dan pengumuman redaksi.', target: 'Kalender akademik' },
    { category: 'Literasi dan numerasi', title: 'Pojok Literasi & Numerasi', desc: 'Tantangan logika dan resensi buku perpustakaan.', target: 'Resensi buku & teka-teki' },
    { category: 'Pendidikan karakter', title: 'Pendidikan Karakter & Ekologi', desc: 'Budaya positif dan kepedulian lingkungan.', target: 'Kisah praktik baik' },
  ];

  const allocatedMiddle: Array<{ category: string; title: string; pages: number; desc: string; target: string }> = [];
  let left = remaining;
  let idx = 0;
  while (left > 0) {
    const template = middlePool[idx % middlePool.length];
    const existing = allocatedMiddle.find((m) => m.category === template.category);
    if (existing) {
      existing.pages += 1;
    } else {
      allocatedMiddle.push({
        category: template.category,
        title: template.title,
        pages: 1,
        desc: template.desc,
        target: template.target,
      });
    }
    left -= 1;
    idx += 1;
  }

  const ordered = [...core.slice(0, 4), ...allocatedMiddle, core[4]];
  return ordered.map((item, i) => ({
    id: uid('sec'),
    projectId,
    order: i + 1,
    category: RUBRIC_CATEGORIES.includes(item.category) ? item.category : item.category,
    title: item.title,
    pageCount: item.pages,
    description: item.desc,
    targetMaterial: item.target,
    linkedArticleIds: [],
  }));
}
