import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  FileText,
  Grid,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MagazinePage, MagazineProject } from '../types/magazine';
import { getElementFrameStyle } from '../data/ornamentsLibrary';
import { getEffectivePageSizeMm } from '../utils/pageLayoutGenerator';
import { exportMagazinePdf } from '../utils/pdfGenerator';

interface MagazinePreviewViewProps {
  project: MagazineProject;
  onEditPage: (pageId: string) => void;
}

type PreviewMode = 'single' | 'spread' | 'imposition' | 'thumbnails';

export const MagazinePreviewView: React.FC<MagazinePreviewViewProps> = ({
  project,
  onEditPage,
}) => {
  const sortedPages = useMemo(
    () => [...project.pages].sort((a, b) => a.pageNumber - b.pageNumber),
    [project.pages]
  );

  const [mode, setMode] = useState<PreviewMode>('spread');
  const [pageIdx, setPageIdx] = useState<number>(0);
  const [sheetIdx, setSheetIdx] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(0.9);
  const [showPrintGuides, setShowPrintGuides] = useState<boolean>(true);
  const [exporting, setExporting] = useState<boolean>(false);

  const { widthMm, heightMm } = getEffectivePageSizeMm(project.pageSpec);
  const scale = 2.3 * zoom;

  // Build booklet spread pairs: Cover alone (0), then pairs (1-2, 3-4, ...), back cover alone
  const spreadPairs = useMemo(() => {
    const pairs: Array<{ left?: MagazinePage; right?: MagazinePage; label: string }> = [];
    if (sortedPages.length === 0) return pairs;
    pairs.push({ right: sortedPages[0], label: 'Sampul Depan (Hlm 1)' });
    for (let i = 1; i < sortedPages.length - 1; i += 2) {
      const left = sortedPages[i];
      const right = sortedPages[i + 1];
      pairs.push({
        left,
        right,
        label: right
          ? `Spread Hlm ${left.pageNumber} – ${right.pageNumber}`
          : `Halaman ${left.pageNumber}`,
      });
    }
    if (sortedPages.length > 1 && sortedPages.length % 2 === 0) {
      const last = sortedPages[sortedPages.length - 1];
      pairs.push({ left: last, label: `Sampul Belakang (Hlm ${last.pageNumber})` });
    }
    return pairs;
  }, [sortedPages]);

  const [spreadIdx, setSpreadIdx] = useState<number>(0);

  // Build saddle-stitch imposition sheets (e.g., [16,1], [2,15], [14,3], [4,13]...)
  const impositionSheets = useMemo(() => {
    const padded = [...sortedPages];
    while (padded.length % 4 !== 0) {
      padded.push({
        id: `blank-${padded.length + 1}`,
        projectId: project.id,
        pageNumber: padded.length + 1,
        title: 'Halaman Kosong',
        locked: true,
        backgroundColor: '#FFFFFF',
        elements: [],
        updatedAt: '',
      });
    }
    const n = padded.length;
    const isRtl = project.printSpec.bindingDirection === 'Kanan ke Kiri (RTL)';
    const sheets: Array<{ left: MagazinePage; right: MagazinePage; sideLabel: string }> = [];
    for (let i = 0; i < n / 2; i++) {
      const a = i % 2 === 0 ? padded[n - 1 - i] : padded[i];
      const b = i % 2 === 0 ? padded[i] : padded[n - 1 - i];
      const sheetNo = Math.floor(i / 2) + 1;
      const side = i % 2 === 0 ? 'Sisi Depan (Front)' : 'Sisi Belakang (Back)';
      sheets.push({
        left: isRtl ? b : a,
        right: isRtl ? a : b,
        sideLabel: `Lembar Cetak ${sheetNo} · ${side}`,
      });
    }
    return sheets;
  }, [sortedPages, project.id, project.printSpec.bindingDirection]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (mode === 'single') setPageIdx((i) => Math.min(sortedPages.length - 1, i + 1));
        if (mode === 'spread') setSpreadIdx((i) => Math.min(spreadPairs.length - 1, i + 1));
        if (mode === 'imposition') setSheetIdx((i) => Math.min(impositionSheets.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        if (mode === 'single') setPageIdx((i) => Math.max(0, i - 1));
        if (mode === 'spread') setSpreadIdx((i) => Math.max(0, i - 1));
        if (mode === 'imposition') setSheetIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, sortedPages.length, spreadPairs.length, impositionSheets.length]);

  const handleDownloadPdf = async (pdfMode: 'single' | 'proof' | 'booklet') => {
    setExporting(true);
    try {
      await exportMagazinePdf(project, pdfMode);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Preview Control Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              onClick={() => setMode('spread')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-md cursor-pointer ${
                mode === 'spread' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Pratinjau Buku (Spread)
            </button>
            <button
              onClick={() => setMode('single')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-md cursor-pointer ${
                mode === 'single' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Halaman Tunggal
            </button>
            <button
              onClick={() => setMode('imposition')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-md cursor-pointer ${
                mode === 'imposition' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Imposisi Buklet Cetak
            </button>
            <button
              onClick={() => setMode('thumbnails')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-md cursor-pointer ${
                mode === 'thumbnails' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Grid className="w-3.5 h-3.5" /> Semua Halaman ({sortedPages.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 px-2">
            <input
              type="checkbox"
              checked={showPrintGuides}
              onChange={(e) => setShowPrintGuides(e.target.checked)}
            />
            Garis Margin & Safe Area
          </label>

          {mode !== 'thumbnails' && (
            <div className="flex items-center gap-1 border border-slate-200 rounded-lg px-2 py-1">
              <button
                onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                className="p-1 hover:bg-slate-100 rounded cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-mono-tabular w-11 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
                className="p-1 hover:bg-slate-100 rounded cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            disabled={exporting}
            onClick={() => handleDownloadPdf(mode === 'imposition' ? 'booklet' : 'proof')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting
              ? 'Menyiapkan PDF...'
              : mode === 'imposition'
                ? 'Unduh PDF Booklet'
                : 'Unduh PDF Proof'}
          </button>
        </div>
      </div>

      {/* Mode 1: Spread Book Flipbook Preview */}
      {mode === 'spread' && spreadPairs[spreadIdx] && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSpreadIdx((i) => Math.max(0, i - 1))}
              disabled={spreadIdx === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Sebelumnya
            </button>
            <span className="text-xs font-bold text-slate-800 font-mono-tabular">
              {spreadPairs[spreadIdx].label} ({spreadIdx + 1} / {spreadPairs.length})
            </span>
            <button
              onClick={() => setSpreadIdx((i) => Math.min(spreadPairs.length - 1, i + 1))}
              disabled={spreadIdx >= spreadPairs.length - 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer"
            >
              Berikutnya <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="studio-desk-bg rounded-xl p-6 lg:p-10 overflow-x-auto flex justify-center">
            <div className="flex items-start shadow-xl">
              {spreadPairs[spreadIdx].left && (
                <PreviewPageSheet
                  page={spreadPairs[spreadIdx].left!}
                  project={project}
                  widthMm={widthMm}
                  heightMm={heightMm}
                  scale={scale}
                  showGuides={showPrintGuides}
                  onEdit={() => onEditPage(spreadPairs[spreadIdx].left!.id)}
                />
              )}
              {spreadPairs[spreadIdx].right && (
                <PreviewPageSheet
                  page={spreadPairs[spreadIdx].right!}
                  project={project}
                  widthMm={widthMm}
                  heightMm={heightMm}
                  scale={scale}
                  showGuides={showPrintGuides}
                  onEdit={() => onEditPage(spreadPairs[spreadIdx].right!.id)}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Single Page Preview */}
      {mode === 'single' && sortedPages[pageIdx] && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
              disabled={pageIdx === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Halaman Sebelumnya
            </button>
            <div className="flex items-center gap-2">
              <select
                value={pageIdx}
                onChange={(e) => setPageIdx(Number(e.target.value))}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
              >
                {sortedPages.map((p, idx) => (
                  <option key={p.id} value={idx}>
                    Halaman {p.pageNumber} — {p.title}
                  </option>
                ))}
              </select>
              <button
                onClick={() => onEditPage(sortedPages[pageIdx].id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" /> Sunting Halaman Ini
              </button>
            </div>
            <button
              onClick={() => setPageIdx((i) => Math.min(sortedPages.length - 1, i + 1))}
              disabled={pageIdx >= sortedPages.length - 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer"
            >
              Halaman Berikutnya <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="studio-desk-bg rounded-xl p-6 lg:p-10 overflow-x-auto flex justify-center">
            <PreviewPageSheet
              page={sortedPages[pageIdx]}
              project={project}
              widthMm={widthMm}
              heightMm={heightMm}
              scale={scale}
              showGuides={showPrintGuides}
              onEdit={() => onEditPage(sortedPages[pageIdx].id)}
            />
          </div>
        </div>
      )}

      {/* Mode 3: Saddle-Stitch Booklet Imposition Sheet Preview */}
      {mode === 'imposition' && impositionSheets[sheetIdx] && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setSheetIdx((i) => Math.max(0, i - 1))}
              disabled={sheetIdx === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Lembar Sebelumnya
            </button>
            <div className="text-center">
              <p className="text-xs font-bold text-slate-900 font-mono-tabular">
                {impositionSheets[sheetIdx].sideLabel}
              </p>
              <p className="text-[11px] text-slate-500 font-mono-tabular">
                Kiri: Hlm {impositionSheets[sheetIdx].left.pageNumber} | Kanan: Hlm{' '}
                {impositionSheets[sheetIdx].right.pageNumber} · Arah {project.printSpec.bindingDirection}
              </p>
            </div>
            <button
              onClick={() => setSheetIdx((i) => Math.min(impositionSheets.length - 1, i + 1))}
              disabled={sheetIdx >= impositionSheets.length - 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer"
            >
              Lembar Berikutnya <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="studio-desk-bg rounded-xl p-6 lg:p-10 overflow-x-auto flex justify-center">
            <div className="flex items-start shadow-xl relative">
              <PreviewPageSheet
                page={impositionSheets[sheetIdx].left}
                project={project}
                widthMm={widthMm}
                heightMm={heightMm}
                scale={scale}
                showGuides={showPrintGuides}
                onEdit={() => onEditPage(impositionSheets[sheetIdx].left.id)}
              />
              <div className="w-0.5 self-stretch bg-red-500/70 z-20" title="Garis Lipat Tengah (Spine)" />
              <PreviewPageSheet
                page={impositionSheets[sheetIdx].right}
                project={project}
                widthMm={widthMm}
                heightMm={heightMm}
                scale={scale}
                showGuides={showPrintGuides}
                onEdit={() => onEditPage(impositionSheets[sheetIdx].right.id)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Mode 4: Full Grid Overview */}
      {mode === 'thumbnails' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
            {sortedPages.map((pg, idx) => (
              <div key={pg.id} className="space-y-1.5">
                <div
                  onClick={() => {
                    setPageIdx(idx);
                    setMode('single');
                  }}
                  className="cursor-pointer rounded-lg border border-slate-200 hover:border-blue-600 overflow-hidden shadow-xs transition-colors"
                >
                  <PreviewPageSheet
                    page={pg}
                    project={project}
                    widthMm={widthMm}
                    heightMm={heightMm}
                    scale={0.85}
                    showGuides={false}
                    onEdit={() => {
                      setPageIdx(idx);
                      setMode('single');
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-800 truncate">
                    {pg.pageNumber}. {pg.title}
                  </span>
                  <button
                    onClick={() => onEditPage(pg.id)}
                    className="text-blue-700 hover:underline shrink-0 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const PreviewPageSheet: React.FC<{
  page: MagazinePage;
  project: MagazineProject;
  widthMm: number;
  heightMm: number;
  scale: number;
  showGuides: boolean;
  onEdit?: () => void;
}> = ({ page, project, widthMm, heightMm, scale, showGuides, onEdit }) => {
  const isCoverOrBack = page.pageNumber === 1 || page.pageNumber === project.pages.length;

  return (
    <div
      onDoubleClick={onEdit}
      className="relative bg-white border border-slate-300 overflow-hidden shrink-0 select-none"
      style={{
        width: `${widthMm * scale}px`,
        height: `${heightMm * scale}px`,
        backgroundColor: page.backgroundColor || '#FFFFFF',
      }}
    >
      {page.elements
        .slice()
        .sort((a, b) => a.zIndex - b.zIndex)
        .map((el) => (
          <div
            key={el.id}
            style={{
              position: 'absolute',
              left: `${el.xMm * scale}px`,
              top: `${el.yMm * scale}px`,
              width: `${el.widthMm * scale}px`,
              height: `${el.heightMm * scale}px`,
              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
              zIndex: el.zIndex,
              opacity: el.opacity,
              backgroundColor: el.backgroundColor || 'transparent',
              ...getElementFrameStyle(el),
              overflow: 'hidden',
            }}
          >
            {el.type === 'text' && (
              <div
                className="w-full h-full whitespace-pre-wrap"
                style={{
                  padding: `${(el.paddingMm ?? 1.5) * scale}px`,
                  fontFamily: el.fontFamily,
                  fontSize: `${(el.fontSizePt || 10.5) * 0.3528 * scale}px`,
                  fontWeight: el.fontWeight,
                  fontStyle: el.fontStyle,
                  textAlign: el.textAlign,
                  lineHeight: el.lineHeight || 1.5,
                  letterSpacing: el.letterSpacingEm ? `${el.letterSpacingEm}em` : undefined,
                  textTransform: el.textTransform || 'none',
                  color: el.color || '#0F172A',
                }}
              >
                {el.text}
              </div>
            )}
            {el.type === 'image' && el.imageUrl && (
              <img
                src={el.imageUrl}
                alt=""
                className="w-full h-full"
                style={{ objectFit: el.objectFit || 'cover' }}
              />
            )}
          </div>
        ))}

      {!isCoverOrBack && (
        <>
          {project.pageSpec.headerText && (
            <div
              className="pointer-events-none absolute text-slate-400"
              style={{
                left: `${project.pageSpec.marginLeftMm * scale}px`,
                top: `${6 * scale}px`,
                fontSize: `${8 * 0.3528 * scale}px`,
              }}
            >
              {project.pageSpec.headerText}
            </div>
          )}
          {project.pageSpec.footerText && (
            <div
              className="pointer-events-none absolute text-slate-400"
              style={{
                left: `${project.pageSpec.marginLeftMm * scale}px`,
                bottom: `${5 * scale}px`,
                fontSize: `${8 * 0.3528 * scale}px`,
              }}
            >
              {project.pageSpec.footerText}
            </div>
          )}
          {project.pageSpec.showPageNumbers && (
            <div
              className="pointer-events-none absolute text-slate-500 font-mono-tabular"
              style={{
                right: `${project.pageSpec.marginRightMm * scale}px`,
                bottom: `${5 * scale}px`,
                fontSize: `${8 * 0.3528 * scale}px`,
              }}
            >
              {page.pageNumber}
            </div>
          )}
        </>
      )}

      {showGuides && (
        <>
          <div
            className="pointer-events-none absolute border border-dashed border-blue-500/50"
            style={{
              left: `${project.pageSpec.marginLeftMm * scale}px`,
              top: `${project.pageSpec.marginTopMm * scale}px`,
              right: `${project.pageSpec.marginRightMm * scale}px`,
              bottom: `${project.pageSpec.marginBottomMm * scale}px`,
            }}
          />
          <div
            className="pointer-events-none absolute border border-dotted border-emerald-600/50"
            style={{
              left: `${project.pageSpec.safeAreaMm * scale}px`,
              top: `${project.pageSpec.safeAreaMm * scale}px`,
              right: `${project.pageSpec.safeAreaMm * scale}px`,
              bottom: `${project.pageSpec.safeAreaMm * scale}px`,
            }}
          />
        </>
      )}
    </div>
  );
};
