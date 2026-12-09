import React from 'react';
import { Download } from 'lucide-react';
import { MagazineProject, PrintCostConfig } from '../types/magazine';
import { exportProductionReportPdf } from '../utils/pdfGenerator';

interface CostCalculatorViewProps {
  project: MagazineProject;
  onUpdateProject: (updated: MagazineProject) => void;
}

export const CostCalculatorView: React.FC<CostCalculatorViewProps> = ({
  project,
  onUpdateProject,
}) => {
  const c = project.costConfig;
  const pageCount = project.pages.length;

  const updateCost = (patch: Partial<PrintCostConfig>) => {
    onUpdateProject({
      ...project,
      costConfig: { ...project.costConfig, ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const interiorTotal = c.copies * pageCount * c.interiorPricePerPage;
  const coverTotal = c.copies * c.coverPricePerCopy;
  const bindingTotal = c.copies * c.bindingCostPerCopy;
  const estimatedTotal = interiorTotal + coverTotal + bindingTotal + c.finishingCost + c.extraCost;
  const perCopy = Math.round(estimatedTotal / Math.max(1, c.copies));
  const variance = c.actualTotalCost > 0 ? c.actualTotalCost - estimatedTotal : 0;

  const fmt = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">Kalkulator Biaya Cetak Majalah Fisik</h2>
          <p className="text-xs text-slate-500">
            Hitung otomatis biaya berdasarkan {pageCount} halaman aktual proyek.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Jumlah Eksemplar (Oplah)</label>
            <input
              type="number"
              min={1}
              value={c.copies}
              onChange={(e) => updateCost({ copies: Math.max(1, Number(e.target.value)) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nama Percetakan / Vendor</label>
            <input
              value={c.printerVendor}
              onChange={(e) => updateCost({ printerVendor: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Jenis Kertas Isi</label>
            <input
              value={c.interiorPaper}
              onChange={(e) => updateCost({ interiorPaper: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Harga Cetak Isi / Halaman (Rp)</label>
            <input
              type="number"
              min={0}
              value={c.interiorPricePerPage}
              onChange={(e) => updateCost({ interiorPricePerPage: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Jenis Kertas Cover</label>
            <input
              value={c.coverPaper}
              onChange={(e) => updateCost({ coverPaper: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Harga Cover / Eksemplar (Rp)</label>
            <input
              type="number"
              min={0}
              value={c.coverPricePerCopy}
              onChange={(e) => updateCost({ coverPricePerCopy: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Metode Jilid</label>
            <select
              value={c.bindingType}
              onChange={(e) => updateCost({ bindingType: e.target.value as PrintCostConfig['bindingType'] })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Jilid Kawat (Saddle Stitch)">Jilid Kawat (Saddle Stitch)</option>
              <option value="Lem Panas (Perfect Binding)">Lem Panas (Perfect Binding)</option>
              <option value="Spiral">Spiral</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Biaya Jilid / Eksemplar (Rp)</label>
            <input
              type="number"
              min={0}
              value={c.bindingCostPerCopy}
              onChange={(e) => updateCost({ bindingCostPerCopy: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Biaya Finishing (Laminasi/Potong) (Rp)</label>
            <input
              type="number"
              min={0}
              value={c.finishingCost}
              onChange={(e) => updateCost({ finishingCost: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Biaya Tambahan / Pengiriman (Rp)</label>
            <input
              type="number"
              min={0}
              value={c.extraCost}
              onChange={(e) => updateCost({ extraCost: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>
          <div className="md:col-span-2 pt-2 border-t border-slate-100">
            <label className="block font-semibold text-slate-700 mb-1">
              Realisasi Biaya Aktual dari Nota Percetakan (Rp — isi setelah cetak selesai)
            </label>
            <input
              type="number"
              min={0}
              value={c.actualTotalCost}
              onChange={(e) => updateCost({ actualTotalCost: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>
        </div>
      </div>

      {/* Summary & Variance Report */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">Ringkasan Estimasi & Realisasi</h3>
          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Cetak Isi ({c.copies} × {pageCount} hlm)</span>
              <span className="font-mono-tabular font-semibold">{fmt(interiorTotal)}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Cetak Cover ({c.copies} eks)</span>
              <span className="font-mono-tabular font-semibold">{fmt(coverTotal)}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Biaya Jilid</span>
              <span className="font-mono-tabular font-semibold">{fmt(bindingTotal)}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Finishing & Tambahan</span>
              <span className="font-mono-tabular font-semibold">{fmt(c.finishingCost + c.extraCost)}</span>
            </div>
            <div className="py-3 flex justify-between text-base font-bold text-blue-800">
              <span>Total Estimasi Produksi</span>
              <span className="font-mono-tabular">{fmt(estimatedTotal)}</span>
            </div>
            <div className="py-2.5 flex justify-between text-sm font-bold text-emerald-800">
              <span>Biaya per Eksemplar</span>
              <span className="font-mono-tabular">{fmt(perCopy)}</span>
            </div>
            {c.actualTotalCost > 0 && (
              <div className="py-2.5 flex justify-between text-xs">
                <span className="text-slate-600">Selisih Realisasi vs Estimasi</span>
                <span className={`font-mono-tabular font-bold ${variance > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                  {variance > 0 ? '+' : ''}
                  {fmt(variance)}
                </span>
              </div>
            )}
          </div>

          <button
            onClick={() => exportProductionReportPdf(project)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" /> Unduh Laporan Biaya & Produksi (PDF)
          </button>
        </div>
      </div>
    </div>
  );
};
