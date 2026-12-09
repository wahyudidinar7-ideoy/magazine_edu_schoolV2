import React, { useState } from 'react';
import { ArchiveRestore, Download, Search, Upload } from 'lucide-react';
import { MagazineProject } from '../types/magazine';

interface ArchiveBackupViewProps {
  projects: MagazineProject[];
  onRestoreProject: (id: string) => void;
  onImportFullBackup: (imported: MagazineProject[]) => void;
}

export const ArchiveBackupView: React.FC<ArchiveBackupViewProps> = ({
  projects,
  onRestoreProject,
  onImportFullBackup,
}) => {
  const [search, setSearch] = useState('');
  const [backupMsg, setBackupMsg] = useState('');

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase();
    return (
      !q ||
      p.magazineName.toLowerCase().includes(q) ||
      p.academicYear.toLowerCase().includes(q) ||
      p.editionNumber.toLowerCase().includes(q) ||
      p.mainTheme.toLowerCase().includes(q)
    );
  });

  const handleDownloadJsonBackup = () => {
    const payload = {
      app: 'MAGAZINE EDU SCHOOL',
      exportedAt: new Date().toISOString(),
      projects,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup_MAGAZINE_EDU_SCHOOL_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('File backup JSON lengkap berhasil diunduh.');
  };

  const handleRestoreJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          onImportFullBackup(parsed.projects);
          setBackupMsg(`Berhasil memulihkan ${parsed.projects.length} proyek dari file backup.`);
        } else {
          setBackupMsg('Format file backup tidak valid.');
        }
      } catch {
        setBackupMsg('Gagal membaca file JSON backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Backup & Restore Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">Arsip Majalah, Backup & Pemulihan Data</h2>
          <p className="text-xs text-slate-600">
            Simpan seluruh identitas, halaman, artikel, media, spesifikasi cetak, dan laporan biaya secara aman.
          </p>
          {backupMsg && <p className="text-xs font-semibold text-emerald-700">{backupMsg}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleDownloadJsonBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" /> Ekspor Backup Lengkap (.json)
          </button>
          <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer">
            <Upload className="w-4 h-4" /> Pulihkan dari Backup
            <input type="file" accept="application/json" onChange={handleRestoreJsonBackup} className="hidden" />
          </label>
        </div>
      </div>

      {/* Search & Archive Grouping */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama majalah, tahun, nomor edisi, atau tema..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Nama Majalah</th>
                <th className="py-2.5 px-4 font-semibold">Tahun / Bulan</th>
                <th className="py-2.5 px-4 font-semibold">Edisi</th>
                <th className="py-2.5 px-4 font-semibold">Tema Utama</th>
                <th className="py-2.5 px-4 font-semibold text-right">Halaman</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 pl-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 font-bold text-slate-900">{p.magazineName}</td>
                  <td className="py-3 px-4 text-slate-600">{p.academicYear} · {p.publishMonth}</td>
                  <td className="py-3 px-4 font-mono-tabular">{p.editionNumber}</td>
                  <td className="py-3 px-4 text-slate-700">{p.mainTheme}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular">{p.pages.length}</td>
                  <td className="py-3 px-4">{p.archived ? 'Diarsipkan' : p.status}</td>
                  <td className="py-3 pl-4 text-right">
                    <button
                      onClick={() => onRestoreProject(p.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-semibold cursor-pointer"
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" /> Buka / Pulihkan
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
