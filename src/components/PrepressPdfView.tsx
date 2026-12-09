import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  Info,
  Lock,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { MagazineProject } from '../types/magazine';
import { getEffectivePageSizeMm } from '../utils/pageLayoutGenerator';
import { PreviewPageSheet } from './MagazinePreviewView';
import {
  exportMagazinePdf,
  exportProductionReportPdf,
  runPreflightChecks,
} from '../utils/pdfGenerator';

interface PrepressPdfViewProps {
  project: MagazineProject;
  onUpdateProject: (updated: MagazineProject) => void;
}

export const PrepressPdfView: React.FC<PrepressPdfViewProps> = ({
  project,
  onUpdateProject,
}) => {
  const [exportingMode, setExportingMode] = useState<string | null>(null);
  const [lastExported, setLastExported] = useState<string>('');
  const [previewPageNum, setPreviewPageNum] = useState<number>(1);
  const { widthMm, heightMm } = getEffectivePageSizeMm(project.pageSpec);
  const previewPage = project.pages.find((p) => p.pageNumber === previewPageNum) || project.pages[0];

  const report = useMemo(() => runPreflightChecks(project), [project]);

  const updateSpec = (patch: Partial<MagazineProject['printSpec']>) => {
    if (project.printSpec.finalLocked && patch.finalLocked === undefined) return;
    onUpdateProject({
      ...project,
      printSpec: { ...project.printSpec, ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleExport = async (mode: 'single' | 'proof' | 'booklet' | 'final' | 'report') => {
    setExportingMode(mode);
    try {
      const fileName =
        mode === 'report'
          ? exportProductionReportPdf(project)
          : await exportMagazinePdf(project, mode);
      setLastExported(`File PDF berhasil dibuat dan diunduh: ${fileName}`);
    } finally {
      setExportingMode(null);
    }
  };

  return (
    <div className="space-y-6">
      {lastExported && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-900 flex items-center justify-between">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            {lastExported}
          </span>
          <button onClick={() => setLastExported('')} className="text-xs underline cursor-pointer">
            Tutup
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Prepress Settings & Protection */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Pengaturan Prepress & Cetak</h2>
                <p className="text-xs text-slate-500">
                  {project.pageSpec.paperSize} · {project.pageSpec.orientation} · Bleed {project.pageSpec.bleedMm} mm
                </p>
              </div>
              <button
                onClick={() => updateSpec({ finalLocked: !project.printSpec.finalLocked })}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  project.printSpec.finalLocked
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                {project.printSpec.finalLocked ? 'Spesifikasi Final Terkunci' : 'Kunci File Final'}
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Mode Warna</label>
                  <select
                    disabled={project.printSpec.finalLocked}
                    value={project.printSpec.colorMode}
                    onChange={(e) =>
                      updateSpec({ colorMode: e.target.value as MagazineProject['printSpec']['colorMode'] })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="CMYK Simulasi">CMYK (Konversi RIP Percetakan)</option>
                    <option value="RGB">RGB (Digital / Print Laser)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Arah Baca & Jilid Booklet</label>
                  <select
                    disabled={project.printSpec.finalLocked}
                    value={project.printSpec.bindingDirection}
                    onChange={(e) =>
                      updateSpec({
                        bindingDirection: e.target.value as MagazineProject['printSpec']['bindingDirection'],
                      })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Kiri ke Kanan (LTR)">Kiri ke Kanan (Umum/Latin)</option>
                    <option value="Kanan ke Kiri (RTL)">Kanan ke Kiri (Majalah Arab/RTL)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    disabled={project.printSpec.finalLocked}
                    checked={project.printSpec.includeCropMarks}
                    onChange={(e) => updateSpec({ includeCropMarks: e.target.checked })}
                  />
                  Sertakan Crop Marks (tanda potong sudut percetakan)
                </label>
                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    disabled={project.printSpec.finalLocked}
                    checked={project.printSpec.includeBleed}
                    onChange={(e) => updateSpec({ includeBleed: e.target.checked })}
                  />
                  Tambahkan area Bleed ({project.pageSpec.bleedMm} mm di setiap sisi)
                </label>
                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    disabled={project.printSpec.finalLocked}
                    checked={project.printSpec.coverSeparate}
                    onChange={(e) => updateSpec({ coverSeparate: e.target.checked })}
                  />
                  Pisahkan catatan produksi sampul (Cover Art Carton)
                </label>
              </div>
            </div>
          </div>

          {/* 5 Export Outputs */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900">Ekspor Dokumen PDF</h3>
            <p className="text-xs text-slate-500">
              Seluruh PDF mempertahankan dimensi milimeter, tata letak, dan posisi elemen dari editor visual.
            </p>

            <div className="space-y-2.5 pt-1">
              <button
                onClick={() => handleExport('single')}
                disabled={exportingMode !== null}
                className="w-full flex items-center justify-between px-4 py-3 border border-slate-200 hover:border-blue-600 rounded-lg text-left cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">1. PDF Single Pages</p>
                  <p className="text-xs text-slate-500">Urutan halaman 1 s.d. {project.pages.length} ukuran bersih</p>
                </div>
                <Download className="w-4 h-4 text-blue-700" />
              </button>

              <button
                onClick={() => handleExport('proof')}
                disabled={exportingMode !== null}
                className="w-full flex items-center justify-between px-4 py-3 border border-slate-200 hover:border-blue-600 rounded-lg text-left cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">2. PDF Print Proof</p>
                  <p className="text-xs text-slate-500">Dilengkapi garis margin, tanda potong & penanda proof</p>
                </div>
                <FileCheck2 className="w-4 h-4 text-blue-700" />
              </button>

              <button
                onClick={() => handleExport('booklet')}
                disabled={exportingMode !== null}
                className="w-full flex items-center justify-between px-4 py-3 border border-slate-200 hover:border-emerald-600 rounded-lg text-left cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    3. PDF Booklet (Imposisi Saddle-Stitch)
                  </p>
                  <p className="text-xs text-slate-500">
                    Pasangan cetak lipat tengah (mis. 16-1, 2-15, 14-3...) sesuai arah baca
                  </p>
                </div>
                <BookOpen className="w-4 h-4 text-emerald-700" />
              </button>

              <button
                onClick={() => handleExport('final')}
                disabled={exportingMode !== null || !report.readyForProof}
                className="w-full flex items-center justify-between px-4 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-left cursor-pointer disabled:opacity-40"
              >
                <div>
                  <p className="text-sm font-bold">4. PDF Final Siap Cetak</p>
                  <p className="text-xs text-blue-100">
                    Dengan bleed {project.pageSpec.bleedMm} mm & crop marks percetakan
                  </p>
                </div>
                <Printer className="w-4 h-4" />
              </button>

              <button
                onClick={() => handleExport('report')}
                disabled={exportingMode !== null}
                className="w-full flex items-center justify-between px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-left cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold">5. PDF Laporan Produksi</p>
                  <p className="text-xs text-slate-300">Ringkasan spesifikasi, 13 tahap & estimasi biaya</p>
                </div>
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Automated Preflight Validation */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pemeriksaan Otomatis Prepress (Preflight)</h2>
              <p className="text-xs text-slate-500">
                Validasi langsung elemen kanvas: teks terpotong, resolusi gambar, batas aman, halaman kosong, & imposisi.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono-tabular">
              <span className="text-red-700 font-bold">{report.errors} Error</span>
              <span className="text-amber-700 font-bold">{report.warnings} Peringatan</span>
              <span className="text-blue-700 font-bold">{report.infos} Catatan</span>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
            <strong>Kejujuran Standar Percetakan:</strong> {report.colorAndDpiNotice}
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {report.issues.map((issue) => (
              <div
                key={issue.id}
                className={`p-3.5 rounded-lg border flex items-start gap-3 ${
                  issue.severity === 'error'
                    ? 'bg-red-50/50 border-red-200'
                    : issue.severity === 'warning'
                      ? 'bg-amber-50/50 border-amber-200'
                      : 'bg-blue-50/40 border-blue-200'
                }`}
              >
                {issue.severity === 'error' ? (
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                ) : issue.severity === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900">{issue.title}</p>
                  <p className="text-xs text-slate-600">{issue.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Print & Bleed Visual Preview */}
      {previewPage && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-blue-700" />
              <h3 className="text-base font-bold text-slate-900">Pratinjau Halaman Siap Cetak & Garis Potong</h3>
            </div>
            <select
              value={previewPageNum}
              onChange={(e) => setPreviewPageNum(Number(e.target.value))}
              className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
            >
              {[...project.pages]
                .sort((a, b) => a.pageNumber - b.pageNumber)
                .map((p) => (
                  <option key={p.id} value={p.pageNumber}>
                    Halaman {p.pageNumber} — {p.title}
                  </option>
                ))}
            </select>
          </div>

          <div className="studio-desk-bg rounded-xl p-6 flex justify-center overflow-x-auto">
            <div className="relative p-4 bg-white/80 border border-dashed border-slate-400">
              {project.printSpec.includeCropMarks && (
                <span className="absolute top-1 left-2 text-[10px] font-mono-tabular text-slate-500">
                  BLEED {project.pageSpec.bleedMm}mm · CROP MARKS AKTIF
                </span>
              )}
              <PreviewPageSheet
                page={previewPage}
                project={project}
                widthMm={widthMm}
                heightMm={heightMm}
                scale={1.7}
                showGuides={true}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
