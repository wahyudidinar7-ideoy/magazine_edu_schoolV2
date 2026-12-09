import { jsPDF } from 'jspdf';
import { CanvasElement, MagazinePage, MagazineProject } from '../types/magazine';
import { getEffectivePageSizeMm } from './pageLayoutGenerator';

export interface PreflightIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  pageNumber?: number;
  title: string;
  detail: string;
}

export interface PreflightReport {
  checkedAt: string;
  totalPages: number;
  errors: number;
  warnings: number;
  infos: number;
  readyForProof: boolean;
  readyForBooklet: boolean;
  colorAndDpiNotice: string;
  issues: PreflightIssue[];
}

export function runPreflightChecks(project: MagazineProject): PreflightReport {
  const issues: PreflightIssue[] = [];
  const { widthMm, heightMm } = getEffectivePageSizeMm(project.pageSpec);
  const pages = [...project.pages].sort((a, b) => a.pageNumber - b.pageNumber);

  // 1. Page count multiple of 4 check for booklet imposition
  if (pages.length % 4 !== 0) {
    issues.push({
      id: 'pf-mult4',
      severity: 'warning',
      title: `Jumlah halaman (${pages.length}) bukan kelipatan 4`,
      detail: 'Penjilidan booklet saddle-stitch membutuhkan jumlah halaman kelipatan 4 (misal 12, 16, 20, 24). Tambahkan halaman atau pilih mode halaman tunggal.',
    });
  }

  // 2. Page numbering sequence check
  pages.forEach((p, idx) => {
    if (p.pageNumber !== idx + 1) {
      issues.push({
        id: `pf-num-${p.id}`,
        severity: 'error',
        pageNumber: p.pageNumber,
        title: `Urutan nomor halaman tidak konsisten pada indeks ${idx + 1}`,
        detail: `Halaman tercatat bernomor ${p.pageNumber}, seharusnya ${idx + 1}.`,
      });
    }

    // 3. Blank page check
    if (p.elements.length === 0) {
      issues.push({
        id: `pf-blank-${p.id}`,
        severity: 'warning',
        pageNumber: p.pageNumber,
        title: `Halaman ${p.pageNumber} (${p.title}) masih kosong`,
        detail: 'Pastikan halaman kosong memang disengaja atau isi dengan konten/layout terlebih dahulu.',
      });
    }

    // 4. Elements out of bounds / safe area & image resolution & clipped text
    const safeM = project.pageSpec.safeAreaMm;
    p.elements.forEach((el) => {
      if (
        el.type === 'text' &&
        (el.xMm < safeM ||
          el.yMm < safeM ||
          el.xMm + el.widthMm > widthMm - safeM ||
          el.yMm + el.heightMm > heightMm - safeM)
      ) {
        issues.push({
          id: `pf-safe-${el.id}`,
          severity: 'warning',
          pageNumber: p.pageNumber,
          title: `Elemen teks keluar dari batas aman (${safeM} mm) di Halaman ${p.pageNumber}`,
          detail: `Teks "${(el.text || '').slice(0, 32)}..." terlalu dekat ke tepi potong kertas.`,
        });
      }

      if (
        el.xMm < -project.pageSpec.bleedMm ||
        el.yMm < -project.pageSpec.bleedMm ||
        el.xMm + el.widthMm > widthMm + project.pageSpec.bleedMm ||
        el.yMm + el.heightMm > heightMm + project.pageSpec.bleedMm
      ) {
        issues.push({
          id: `pf-bleed-${el.id}`,
          severity: 'error',
          pageNumber: p.pageNumber,
          title: `Elemen keluar area bleed di Halaman ${p.pageNumber}`,
          detail: 'Posisi elemen melampaui batas maksimal bleed cetak.',
        });
      }

      // Check potential clipped text heuristic
      if (el.type === 'text' && el.text) {
        const pt = el.fontSizePt || 10.5;
        const lh = el.lineHeight || 1.5;
        const lineHeightMm = (pt * 0.3528) * lh;
        const approxCharsPerLine = Math.max(8, Math.floor((el.widthMm - 4) / (pt * 0.19)));
        const lines = el.text.split('\n').reduce((acc, line) => acc + Math.max(1, Math.ceil(line.length / approxCharsPerLine)), 0);
        const estimatedHeightMm = lines * lineHeightMm;
        if (estimatedHeightMm > el.heightMm + 6) {
          issues.push({
            id: `pf-clip-${el.id}`,
            severity: 'warning',
            pageNumber: p.pageNumber,
            title: `Potensi teks terpotong di Halaman ${p.pageNumber}`,
            detail: `Perkiraan tinggi teks (${Math.round(estimatedHeightMm)} mm) melebihi kotak (${Math.round(el.heightMm)} mm). Perbesar tinggi kotak atau ringkas tulisan.`,
          });
        }
      }

      // Check image resolution against physical print size
      if (el.type === 'image' && el.mediaId) {
        const media = project.media.find((m) => m.id === el.mediaId);
        if (media && !media.dataUrl.startsWith('data:image/svg')) {
          const widthInches = el.widthMm / 25.4;
          const heightInches = el.heightMm / 25.4;
          const dpiX = media.widthPx / Math.max(0.1, widthInches);
          const dpiY = media.heightPx / Math.max(0.1, heightInches);
          const effectiveDpi = Math.min(dpiX, dpiY);
          if (effectiveDpi < 150) {
            issues.push({
              id: `pf-dpi-${el.id}`,
              severity: 'warning',
              pageNumber: p.pageNumber,
              title: `Resolusi gambar rendah (~${Math.round(effectiveDpi)} DPI) di Halaman ${p.pageNumber}`,
              detail: `Gambar "${media.name}" (${media.widthPx}×${media.heightPx} px) dicetak pada ukuran ${Math.round(el.widthMm)}×${Math.round(el.heightMm)} mm. Disarankan >= 250 DPI untuk hasil cetak tajam.`,
            });
          }
        }
      }
    });
  });

  // 5. Honest Font & Color Space advisory
  issues.push({
    id: 'pf-font-info',
    severity: 'info',
    title: 'Pemetaan Font Standar PDF & Mode Warna Browser',
    detail:
      'Ekspor PDF berbasis browser menghasilkan dokumen RGB presisi dimensi (mm). Jika percetakan mewajibkan profil warna CMYK offset & embedded font TTF penuh, konfirmasikan konversi profil CMYK di mesin RIP percetakan saat menyerahkan PDF Final.',
  });

  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.filter((i) => i.severity === 'warning').length;
  const infos = issues.filter((i) => i.severity === 'info').length;

  return {
    checkedAt: new Date().toISOString(),
    totalPages: pages.length,
    errors,
    warnings,
    infos,
    readyForProof: errors === 0,
    readyForBooklet: errors === 0 && pages.length % 4 === 0,
    colorAndDpiNotice:
      'Validasi jujur: PDF diekspor dalam ruang warna RGB presisi milimeter. Status CMYK/300 DPI hanya ditandai valid apabila seluruh foto raster mencapai >= 250 DPI pada ukuran cetak aktual dan dikonversi di tahap RIP percetakan.',
    issues,
  };
}

// Rasterize SVG or DataURL image into PNG DataURL via canvas so jsPDF renders crisp images reliably
async function dataUrlToPng(dataUrl: string): Promise<{ png: string; w: number; h: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth || 800;
      const h = img.naturalHeight || 600;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      try {
        resolve({ png: canvas.toDataURL('image/png'), w, h });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [r, g, b];
  }
  return [15, 23, 42];
}

function mapFontToPdf(fontFamily?: string): 'helvetica' | 'times' | 'courier' {
  if (
    fontFamily === 'Playfair Display' ||
    fontFamily === 'Lora' ||
    fontFamily === 'Cormorant Garamond' ||
    fontFamily === 'Merriweather'
  ) {
    return 'times';
  }
  if (fontFamily === 'JetBrains Mono') return 'courier';
  return 'helvetica';
}

function drawElementFrameBox(
  doc: jsPDF,
  el: MagazinePage['elements'][number],
  x: number,
  y: number,
  drawFill: boolean
) {
  const w = el.widthMm;
  const h = el.heightMm;
  const shape = el.frameShape || 'rect';
  const hasFill = drawFill && Boolean(el.backgroundColor && el.backgroundColor !== 'transparent');
  const borderWidthPx = shape === 'double-frame' ? Math.max(4, el.borderWidthPx || 4) : el.borderWidthPx || 0;
  const hasStroke = borderWidthPx > 0;

  if (!hasFill && !hasStroke) return;

  if (hasFill && el.backgroundColor) {
    const [r, g, b] = hexToRgb(el.backgroundColor);
    doc.setFillColor(r, g, b);
  }
  if (hasStroke) {
    const [sr, sg, sb] = hexToRgb(el.borderColor || '#1E3A8A');
    doc.setDrawColor(sr, sg, sb);
    doc.setLineWidth(Math.max(0.25, borderWidthPx * 0.26458));
  }

  const styleFlag = hasFill && hasStroke ? 'FD' : hasFill ? 'F' : 'S';

  if (shape === 'circle') {
    doc.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, styleFlag);
  } else if (shape === 'rounded' || shape === 'pill' || shape === 'arch' || (el.borderRadiusPx && el.borderRadiusPx > 0)) {
    const rad =
      shape === 'pill' || shape === 'arch'
        ? Math.min(w, h) / 2
        : shape === 'rounded'
          ? Math.min(4.5, Math.min(w, h) / 3)
          : Math.min((el.borderRadiusPx || 0) * 0.26458, Math.min(w, h) / 2);
    doc.roundedRect(x, y, w, h, rad, rad, styleFlag);
  } else {
    doc.rect(x, y, w, h, styleFlag);
    if (shape === 'double-frame' && w > 4 && h > 4) {
      doc.setLineWidth(0.28);
      doc.rect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, 'S');
    }
  }
}

async function renderPageOntoPdf(
  doc: jsPDF,
  page: MagazinePage,
  project: MagazineProject,
  offsetXMm: number,
  offsetYMm: number,
  pageW: number,
  pageH: number,
  isProof: boolean,
  showCropMarks: boolean
) {
  // Background
  const [bgR, bgG, bgB] = hexToRgb(page.backgroundColor || '#FFFFFF');
  doc.setFillColor(bgR, bgG, bgB);
  doc.rect(offsetXMm, offsetYMm, pageW, pageH, 'F');

  // Elements sorted by zIndex
  const sorted = [...page.elements].sort((a, b) => a.zIndex - b.zIndex);
  for (const el of sorted) {
    const x = offsetXMm + el.xMm;
    const y = offsetYMm + el.yMm;
    if (el.type === 'shape') {
      drawElementFrameBox(doc, el, x, y, true);
    } else if (el.type === 'image' && el.imageUrl) {
      const converted = await dataUrlToPng(el.imageUrl);
      if (converted) {
        doc.addImage(converted.png, 'PNG', x, y, el.widthMm, el.heightMm);
      }
      drawElementFrameBox(doc, el, x, y, false);
    } else if (el.type === 'text' && el.text) {
      drawElementFrameBox(doc, el, x, y, true);
      const pdfFont = mapFontToPdf(el.fontFamily);
      const isBold = el.fontWeight === '700' || el.fontWeight === '600';
      const isItalic = el.fontStyle === 'italic';
      const styleStr = isBold && isItalic ? 'bolditalic' : isBold ? 'bold' : isItalic ? 'italic' : 'normal';
      doc.setFont(pdfFont, styleStr);
      const fontSize = el.fontSizePt || 10.5;
      doc.setFontSize(fontSize);
      const [tr, tg, tb] = hexToRgb(el.color || '#0F172A');
      doc.setTextColor(tr, tg, tb);
      const pad = el.paddingMm ?? 1.5;
      const maxWidth = Math.max(10, el.widthMm - pad * 2);
      const renderedText = el.textTransform === 'uppercase' ? el.text.toUpperCase() : el.text;
      const lines = doc.splitTextToSize(renderedText, maxWidth);
      const lineSpacing = el.lineHeight ? el.lineHeight * 0.78 : 1.15;
      doc.setLineHeightFactor(lineSpacing);
      const align = el.textAlign === 'justify' ? 'left' : el.textAlign || 'left';
      const textX =
        align === 'center'
          ? x + el.widthMm / 2
          : align === 'right'
            ? x + el.widthMm - pad
            : x + pad;
      doc.text(lines, textX, y + pad + fontSize * 0.35, {
        align,
        maxWidth,
      });
    }
  }

  // Running Header & Footer (skip cover page 1 and back cover last page)
  const isCoverOrBack = page.pageNumber === 1 || page.pageNumber === project.pages.length;
  if (!isCoverOrBack) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    if (project.pageSpec.headerText) {
      doc.text(project.pageSpec.headerText, offsetXMm + project.pageSpec.marginLeftMm, offsetYMm + 8);
    }
    if (project.pageSpec.footerText) {
      doc.text(
        project.pageSpec.footerText,
        offsetXMm + project.pageSpec.marginLeftMm,
        offsetYMm + pageH - 6
      );
    }
    if (project.pageSpec.showPageNumbers) {
      doc.text(
        String(page.pageNumber),
        offsetXMm + pageW - project.pageSpec.marginRightMm,
        offsetYMm + pageH - 6,
        { align: 'right' }
      );
    }
  }

  // Proof guides & watermark
  if (isProof) {
    const ml = project.pageSpec.marginLeftMm;
    const mt = project.pageSpec.marginTopMm;
    const mr = project.pageSpec.marginRightMm;
    const mb = project.pageSpec.marginBottomMm;
    doc.setDrawColor(59, 130, 246);
    doc.setLineWidth(0.2);
    doc.rect(offsetXMm + ml, offsetYMm + mt, pageW - ml - mr, pageH - mt - mb);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(220, 38, 38);
    doc.text(`PROOF CETAK · HLM ${page.pageNumber}`, offsetXMm + pageW / 2, offsetYMm + 5, {
      align: 'center',
    });
  }

  // Crop Marks
  if (showCropMarks) {
    const m = 4;
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);
    // Top-left
    doc.line(offsetXMm - m, offsetYMm, offsetXMm - 1, offsetYMm);
    doc.line(offsetXMm, offsetYMm - m, offsetXMm, offsetYMm - 1);
    // Top-right
    doc.line(offsetXMm + pageW + 1, offsetYMm, offsetXMm + pageW + m, offsetYMm);
    doc.line(offsetXMm + pageW, offsetYMm - m, offsetXMm + pageW, offsetYMm - 1);
    // Bottom-left
    doc.line(offsetXMm - m, offsetYMm + pageH, offsetXMm - 1, offsetYMm + pageH);
    doc.line(offsetXMm, offsetYMm + pageH + 1, offsetXMm, offsetYMm + pageH + m);
    // Bottom-right
    doc.line(offsetXMm + pageW + 1, offsetYMm + pageH, offsetXMm + pageW + m, offsetYMm + pageH);
    doc.line(offsetXMm + pageW, offsetYMm + pageH + 1, offsetXMm + pageW, offsetYMm + pageH + m);
  }
}

export async function exportMagazinePdf(
  project: MagazineProject,
  mode: 'single' | 'proof' | 'booklet' | 'final'
): Promise<string> {
  const { widthMm, heightMm } = getEffectivePageSizeMm(project.pageSpec);
  const pages = [...project.pages].sort((a, b) => a.pageNumber - b.pageNumber);
  const bleed = project.printSpec.includeBleed && mode !== 'single' ? project.pageSpec.bleedMm : 0;
  const cropExtra = project.printSpec.includeCropMarks && (mode === 'proof' || mode === 'final' || mode === 'booklet') ? 6 : 0;

  if (mode === 'booklet') {
    // Saddle-stitch imposition on double-width landscape sheets
    // Pad to multiple of 4 virtually if needed
    const padded = [...pages];
    while (padded.length % 4 !== 0) {
      padded.push({
        id: `blank-${padded.length + 1}`,
        projectId: project.id,
        pageNumber: padded.length + 1,
        title: 'Halaman Kosong Tambahan',
        locked: true,
        backgroundColor: '#FFFFFF',
        elements: [],
        updatedAt: new Date().toISOString(),
      });
    }
    const n = padded.length;
    const sheetW = widthMm * 2 + bleed * 2 + cropExtra * 2;
    const sheetH = heightMm + bleed * 2 + cropExtra * 2;
    const doc = new jsPDF({
      orientation: sheetW >= sheetH ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [sheetW, sheetH],
    });

    const isRtl = project.printSpec.bindingDirection === 'Kanan ke Kiri (RTL)';
    const pairs: Array<[MagazinePage, MagazinePage]> = [];
    for (let i = 0; i < n / 2; i++) {
      const leftIdx = i % 2 === 0 ? n - 1 - i : i;
      const rightIdx = i % 2 === 0 ? i : n - 1 - i;
      pairs.push(isRtl ? [padded[rightIdx], padded[leftIdx]] : [padded[leftIdx], padded[rightIdx]]);
    }

    for (let s = 0; s < pairs.length; s++) {
      if (s > 0) doc.addPage([sheetW, sheetH], sheetW >= sheetH ? 'landscape' : 'portrait');
      const [leftPage, rightPage] = pairs[s];
      const ox = bleed + cropExtra;
      const oy = bleed + cropExtra;
      await renderPageOntoPdf(doc, leftPage, project, ox, oy, widthMm, heightMm, false, project.printSpec.includeCropMarks);
      await renderPageOntoPdf(doc, rightPage, project, ox + widthMm, oy, widthMm, heightMm, false, project.printSpec.includeCropMarks);
      // Fold spine dashed indicator at center
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.2);
      doc.line(ox + widthMm, 0, ox + widthMm, sheetH);
    }

    const fileName = `${project.magazineName.replace(/\s+/g, '_')}_${project.editionNumber.replace(/\s+/g, '_')}_Booklet.pdf`;
    doc.save(fileName);
    return fileName;
  }

  // Single, Proof, or Final Print
  const docW = widthMm + bleed * 2 + cropExtra * 2;
  const docH = heightMm + bleed * 2 + cropExtra * 2;
  const doc = new jsPDF({
    orientation: docW >= docH ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [docW, docH],
  });

  for (let i = 0; i < pages.length; i++) {
    if (i > 0) doc.addPage([docW, docH], docW >= docH ? 'landscape' : 'portrait');
    await renderPageOntoPdf(
      doc,
      pages[i],
      project,
      bleed + cropExtra,
      bleed + cropExtra,
      widthMm,
      heightMm,
      mode === 'proof',
      (mode === 'proof' || mode === 'final') && project.printSpec.includeCropMarks
    );
  }

  const suffix = mode === 'proof' ? 'Proof' : mode === 'final' ? 'Final_Print' : 'Single_Pages';
  const fileName = `${project.magazineName.replace(/\s+/g, '_')}_${project.editionNumber.replace(/\s+/g, '_')}_${suffix}.pdf`;
  doc.save(fileName);
  return fileName;
}

export function exportProductionReportPdf(project: MagazineProject): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('LAPORAN PRODUKSI MAJALAH SEKOLAH', 15, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`${project.magazineName} · ${project.editionNumber} · ${project.schoolName}`, 15, y);
  y += 10;

  doc.setDrawColor(203, 213, 225);
  doc.line(15, y, 195, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Ringkasan Identitas & Spesifikasi Cetak', 15, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const specLines = [
    `Tema Utama: ${project.mainTheme}`,
    `Tahun Pelajaran: ${project.academicYear} | Bulan Terbit: ${project.publishMonth}`,
    `Penanggung Jawab: ${project.picName}`,
    `Ukuran Kertas: ${project.pageSpec.paperSize} (${project.pageSpec.orientation}) | Jumlah Halaman: ${project.pages.length}`,
    `Status Proofing: ${project.proofingApproved ? 'DISETUJUI' : 'Menunggu Persetujuan'}`,
  ];
  specLines.forEach((l) => {
    doc.text(l, 15, y);
    y += 5.5;
  });

  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Progres 13 Tahap Produksi Cetak', 15, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  project.workflow.forEach((w) => {
    doc.text(`${String(w.stepNumber).padStart(2, '0')}. ${w.name}`, 15, y);
    doc.text(`${w.status} (${w.progress}%)`, 130, y);
    y += 5;
  });

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Estimasi Biaya Produksi Cetak', 15, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const c = project.costConfig;
  const interiorTotal = c.copies * project.pages.length * c.interiorPricePerPage;
  const coverTotal = c.copies * c.coverPricePerCopy;
  const bindingTotal = c.copies * c.bindingCostPerCopy;
  const grandTotal = interiorTotal + coverTotal + bindingTotal + c.finishingCost + c.extraCost;
  const perCopy = Math.round(grandTotal / Math.max(1, c.copies));
  const fmt = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

  [
    `Oplah Cetak: ${c.copies} eksemplar (${c.bindingType})`,
    `Kertas Isi: ${c.interiorPaper} | Kertas Cover: ${c.coverPaper}`,
    `Biaya Cetak Isi: ${fmt(interiorTotal)} | Biaya Cover: ${fmt(coverTotal)}`,
    `Biaya Jilid: ${fmt(bindingTotal)} | Finishing & Tambahan: ${fmt(c.finishingCost + c.extraCost)}`,
    `TOTAL ESTIMASI PRODUKSI: ${fmt(grandTotal)} (${fmt(perCopy)} / eksemplar)`,
  ].forEach((l) => {
    doc.text(l, 15, y);
    y += 5.5;
  });

  const fileName = `Laporan_Produksi_${project.magazineName.replace(/\s+/g, '_')}.pdf`;
  doc.save(fileName);
  return fileName;
}
