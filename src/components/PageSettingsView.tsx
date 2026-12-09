import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  FileText,
  Lock,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import { PAGE_COUNT_PRESETS, PAPER_DIMENSIONS_MM } from '../data/constants';
import { getElementFrameStyle } from '../data/ornamentsLibrary';
import { MagazinePage, MagazineProject, Orientation, PaperSize } from '../types/magazine';
import { getEffectivePageSizeMm, resizeProjectPageCount, uid } from '../utils/pageLayoutGenerator';

interface PageSettingsViewProps {
  project: MagazineProject;
  onUpdateProject: (updated: MagazineProject) => void;
  onOpenPageInEditor: (pageId: string) => void;
}

export const PageSettingsView: React.FC<PageSettingsViewProps> = ({
  project,
  onUpdateProject,
  onOpenPageInEditor,
}) => {
  const [customCount, setCustomCount] = useState<number>(project.pages.length);
  const [resizeNotice, setResizeNotice] = useState<string>('');
  const [previewMode, setPreviewMode] = useState<'grid' | 'single' | 'spread'>('grid');
  const [previewIndex, setPreviewIndex] = useState<number>(0);

  const sortedPages = [...project.pages].sort((a, b) => a.pageNumber - b.pageNumber);
  const { widthMm, heightMm } = getEffectivePageSizeMm(project.pageSpec);

  const updateSpec = (patch: Partial<MagazineProject['pageSpec']>) => {
    onUpdateProject({
      ...project,
      pageSpec: { ...project.pageSpec, ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleApplyPageCount = (target: number) => {
    const safe = Math.max(4, Math.min(128, Math.round(target)));
    if (safe === sortedPages.length) return;
    const prevLen = sortedPages.length;
    const nextPages = resizeProjectPageCount(project, safe);
    setCustomCount(safe);
    onUpdateProject({
      ...project,
      pages: nextPages,
      updatedAt: new Date().toISOString(),
      revisions: [
        {
          id: uid('rev'),
          timestamp: new Date().toISOString(),
          module: 'Pengaturan Halaman',
          summary: `Mengubah jumlah halaman dari ${prevLen} menjadi ${safe} halaman.`,
        },
        ...project.revisions,
      ],
    });

    if (safe < prevLen) {
      setResizeNotice(
        `Jumlah halaman disesuaikan dari ${prevLen} ke ${safe}. Materi pada halaman 1–${safe} tetap dipertahankan tanpa hilang.`
      );
    } else {
      setResizeNotice(
        `Berhasil menambah ${safe - prevLen} halaman baru. Seluruh konten halaman sebelumnya tetap terjaga.`
      );
    }
  };

  const handleAddPage = () => handleApplyPageCount(sortedPages.length + 1);

  const handleDeletePage = (pageId: string) => {
    if (sortedPages.length <= 4) {
      setResizeNotice('Minimal majalah memiliki 4 halaman.');
      return;
    }
    const filtered = sortedPages
      .filter((p) => p.id !== pageId)
      .map((p, idx) => ({ ...p, pageNumber: idx + 1 }));
    onUpdateProject({ ...project, pages: filtered, updatedAt: new Date().toISOString() });
    setResizeNotice('Halaman dihapus dan nomor halaman otomatis diperbarui.');
  };

  const handleDuplicatePage = (page: MagazinePage) => {
    const clone: MagazinePage = {
      ...JSON.parse(JSON.stringify(page)),
      id: uid('pg'),
      title: `${page.title} (Salinan)`,
      locked: false,
      updatedAt: new Date().toISOString(),
    };
    const idx = sortedPages.findIndex((p) => p.id === page.id);
    const next = [...sortedPages];
    next.splice(idx + 1, 0, clone);
    const renumbered = next.map((p, i) => ({ ...p, pageNumber: i + 1 }));
    onUpdateProject({ ...project, pages: renumbered, updatedAt: new Date().toISOString() });
  };

  const handleMovePage = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= sortedPages.length) return;
    const next = [...sortedPages];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    const renumbered = next.map((p, i) => ({ ...p, pageNumber: i + 1 }));
    onUpdateProject({ ...project, pages: renumbered, updatedAt: new Date().toISOString() });
  };

  const toggleLockPage = (pageId: string) => {
    const next = sortedPages.map((p) => (p.id === pageId ? { ...p, locked: !p.locked } : p));
    onUpdateProject({ ...project, pages: next, updatedAt: new Date().toISOString() });
  };

  return (
    <div className="space-y-6">
      {resizeNotice && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-blue-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-blue-700 shrink-0" />
            <span>{resizeNotice}</span>
          </div>
          <button onClick={() => setResizeNotice('')} className="text-xs font-semibold underline cursor-pointer">
            Tutup
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Technical Paper & Page Count Settings */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Pengaturan Jumlah Halaman</h2>
            <p className="text-xs text-slate-500">
              Pilih jumlah halaman bebas. Materi halaman yang sudah ada tetap dipertahankan.
            </p>
            <div className="grid grid-cols-4 gap-2">
              {PAGE_COUNT_PRESETS.map((num) => (
                <button
                  key={num}
                  onClick={() => handleApplyPageCount(num)}
                  className={`py-2 text-xs font-semibold rounded-lg border font-mono-tabular cursor-pointer transition-colors ${
                    sortedPages.length === num
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min={4}
                max={128}
                value={customCount}
                onChange={(e) => setCustomCount(Number(e.target.value))}
                className="w-24 px-3 py-1.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
              />
              <button
                onClick={() => handleApplyPageCount(customCount)}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Terapkan Custom
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Spesifikasi Kertas & Margin</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ukuran Kertas</label>
                <select
                  value={project.pageSpec.paperSize}
                  onChange={(e) => updateSpec({ paperSize: e.target.value as PaperSize })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {Object.entries(PAPER_DIMENSIONS_MM).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                  <option value="Custom">Custom Size (mm)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Orientasi</label>
                <select
                  value={project.pageSpec.orientation}
                  onChange={(e) => updateSpec({ orientation: e.target.value as Orientation })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="portrait">Portrait (Tegak)</option>
                  <option value="landscape">Landscape (Mendatar)</option>
                </select>
              </div>

              {project.pageSpec.paperSize === 'Custom' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Lebar (mm)</label>
                    <input
                      type="number"
                      value={project.pageSpec.customWidthMm}
                      onChange={(e) => updateSpec({ customWidthMm: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tinggi (mm)</label>
                    <input
                      type="number"
                      value={project.pageSpec.customHeightMm}
                      onChange={(e) => updateSpec({ customHeightMm: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Margin Atas (mm)</label>
                <input
                  type="number"
                  value={project.pageSpec.marginTopMm}
                  onChange={(e) => updateSpec({ marginTopMm: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Margin Bawah (mm)</label>
                <input
                  type="number"
                  value={project.pageSpec.marginBottomMm}
                  onChange={(e) => updateSpec({ marginBottomMm: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Margin Kiri (mm)</label>
                <input
                  type="number"
                  value={project.pageSpec.marginLeftMm}
                  onChange={(e) => updateSpec({ marginLeftMm: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Margin Kanan (mm)</label>
                <input
                  type="number"
                  value={project.pageSpec.marginRightMm}
                  onChange={(e) => updateSpec({ marginRightMm: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bleed (mm)</label>
                <input
                  type="number"
                  value={project.pageSpec.bleedMm}
                  onChange={(e) => updateSpec({ bleedMm: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Safe Area (mm)</label>
                <input
                  type="number"
                  value={project.pageSpec.safeAreaMm}
                  onChange={(e) => updateSpec({ safeAreaMm: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={project.pageSpec.showPageNumbers}
                  onChange={(e) => updateSpec({ showPageNumbers: e.target.checked })}
                />
                Tampilkan nomor halaman otomatis (kecuali sampul)
              </label>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Teks Header</label>
                <input
                  value={project.pageSpec.headerText}
                  onChange={(e) => updateSpec({ headerText: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Teks Footer</label>
                <input
                  value={project.pageSpec.footerText}
                  onChange={(e) => updateSpec({ footerText: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <p className="text-xs text-slate-500 font-mono-tabular">
              Dimensi aktif: {widthMm} × {heightMm} mm · Total {sortedPages.length} halaman
            </p>
          </div>
        </div>

        {/* Page Organizer & Previews */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Peta & Urutan Seluruh Halaman</h2>
              <p className="text-xs text-slate-500">
                Atur urutan, duplikasi, kunci halaman, atau pratinjau spread dua halaman.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  onClick={() => setPreviewMode('grid')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    previewMode === 'grid' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Thumbnail
                </button>
                <button
                  onClick={() => setPreviewMode('single')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    previewMode === 'single' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Halaman Tunggal
                </button>
                <button
                  onClick={() => setPreviewMode('spread')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    previewMode === 'spread' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Spread 2 Halaman
                </button>
              </div>
              <button
                onClick={handleAddPage}
                className="inline-flex items-center gap-1 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Halaman
              </button>
            </div>
          </div>

          {previewMode === 'grid' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {sortedPages.map((pg, idx) => (
                <div
                  key={pg.id}
                  className="border border-slate-200 rounded-lg p-3 flex flex-col justify-between bg-slate-50/40"
                >
                  <div
                    onClick={() => onOpenPageInEditor(pg.id)}
                    className="aspect-[210/297] rounded border border-slate-200 overflow-hidden cursor-pointer relative mb-2.5 hover:border-blue-600 transition-colors"
                    style={{ backgroundColor: pg.backgroundColor }}
                  >
                    <div className="p-2 space-y-1">
                      {pg.elements.slice(0, 4).map((el) => (
                        <div
                          key={el.id}
                          className="text-[8px] leading-tight truncate"
                          style={{ color: el.color || '#0F172A' }}
                        >
                          {el.type === 'text' ? el.text : el.type === 'image' ? '[Gambar]' : ''}
                        </div>
                      ))}
                    </div>
                    <span className="absolute bottom-1.5 right-1.5 text-[10px] font-mono-tabular px-1.5 py-0.5 bg-slate-900/75 text-white rounded">
                      {pg.pageNumber}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {pg.pageNumber}. {pg.title}
                    </p>
                    <div className="flex items-center justify-between text-slate-500">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleMovePage(idx, -1)}
                          disabled={idx === 0}
                          title="Pindah Naik"
                          className="p-1 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMovePage(idx, 1)}
                          disabled={idx === sortedPages.length - 1}
                          title="Pindah Turun"
                          className="p-1 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDuplicatePage(pg)}
                          title="Duplikasi Halaman"
                          className="p-1 hover:text-blue-700 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleLockPage(pg.id)}
                          title={pg.locked ? 'Buka Kunci' : 'Kunci Halaman'}
                          className="p-1 hover:text-amber-700 cursor-pointer"
                        >
                          {pg.locked ? <Lock className="w-3.5 h-3.5 text-amber-600" /> : <Unlock className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <button
                        onClick={() => handleDeletePage(pg.id)}
                        title="Hapus Halaman"
                        className="p-1 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {previewMode === 'single' && sortedPages[previewIndex] && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setPreviewIndex(Math.max(0, previewIndex - 1))}
                  disabled={previewIndex === 0}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  Halaman Sebelumnya
                </button>
                <span className="text-xs font-semibold text-slate-700 font-mono-tabular">
                  Halaman {sortedPages[previewIndex].pageNumber} / {sortedPages.length} — {sortedPages[previewIndex].title}
                </span>
                <button
                  onClick={() => setPreviewIndex(Math.min(sortedPages.length - 1, previewIndex + 1))}
                  disabled={previewIndex === sortedPages.length - 1}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  Halaman Berikutnya
                </button>
              </div>
              <div className="studio-desk-bg p-6 rounded-xl flex justify-center">
                <MiniPageRender page={sortedPages[previewIndex]} widthMm={widthMm} heightMm={heightMm} scale={1.9} />
              </div>
            </div>
          )}

          {previewMode === 'spread' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setPreviewIndex(Math.max(0, previewIndex - 2))}
                  disabled={previewIndex === 0}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  Spread Sebelumnya
                </button>
                <span className="text-xs font-semibold text-slate-700 font-mono-tabular flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Spread Halaman {previewIndex + 1} – {Math.min(sortedPages.length, previewIndex + 2)}
                </span>
                <button
                  onClick={() => setPreviewIndex(Math.min(sortedPages.length - 2, previewIndex + 2))}
                  disabled={previewIndex >= sortedPages.length - 2}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  Spread Berikutnya
                </button>
              </div>
              <div className="studio-desk-bg p-6 rounded-xl flex justify-center gap-1 overflow-x-auto">
                {sortedPages[previewIndex] && (
                  <MiniPageRender page={sortedPages[previewIndex]} widthMm={widthMm} heightMm={heightMm} scale={1.45} />
                )}
                {sortedPages[previewIndex + 1] && (
                  <MiniPageRender page={sortedPages[previewIndex + 1]} widthMm={widthMm} heightMm={heightMm} scale={1.45} />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MiniPageRender: React.FC<{ page: MagazinePage; widthMm: number; heightMm: number; scale: number }> = ({
  page,
  widthMm,
  heightMm,
  scale,
}) => (
  <div
    className="relative shadow-md border border-slate-300 shrink-0 overflow-hidden"
    style={{
      width: `${widthMm * scale}px`,
      height: `${heightMm * scale}px`,
      backgroundColor: page.backgroundColor,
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
            color: el.color,
            fontFamily: el.fontFamily,
            fontSize: el.fontSizePt ? `${el.fontSizePt * 0.3528 * scale}px` : undefined,
            fontWeight: el.fontWeight,
            fontStyle: el.fontStyle,
            lineHeight: el.lineHeight,
            letterSpacing: el.letterSpacingEm ? `${el.letterSpacingEm}em` : undefined,
            textTransform: el.textTransform || 'none',
            textAlign: el.textAlign,
            padding: el.type === 'text' ? `${(el.paddingMm ?? 1.5) * scale}px` : undefined,
            overflow: 'hidden',
            whiteSpace: 'pre-wrap',
          }}
        >
          {el.type === 'text' ? el.text : null}
          {el.type === 'image' && el.imageUrl ? (
            <img
              src={el.imageUrl}
              alt=""
              className="w-full h-full"
              style={{ objectFit: el.objectFit || 'cover' }}
            />
          ) : null}
        </div>
      ))}
    <div className="absolute bottom-1 right-2 text-[10px] font-mono-tabular text-slate-400 flex items-center gap-1">
      <FileText className="w-2.5 h-2.5" />
      {page.pageNumber}
    </div>
  </div>
);
