import React, { useState } from 'react';
import { CheckCircle2, CloudUpload, RefreshCw, Save } from 'lucide-react';
import { MagazineProject, PaperSize, StudioSettings } from '../types/magazine';

interface SettingsViewProps {
  settings: StudioSettings;
  activeProject: MagazineProject;
  onUpdateSettings: (next: StudioSettings) => void;
  onResetSampleProject: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  activeProject,
  onUpdateSettings,
  onResetSampleProject,
}) => {
  const [form, setForm] = useState<StudioSettings>(settings);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [syncing, setSyncing] = useState<boolean>(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    setStatusMsg('Pengaturan studio berhasil disimpan.');
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleSyncToGas = async () => {
    if (!form.gasWebAppUrl.trim()) {
      setStatusMsg('Masukkan URL Google Apps Script Web App terlebih dahulu.');
      return;
    }
    setSyncing(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/gas-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gasUrl: form.gasWebAppUrl.trim(),
          payload: {
            action: 'saveProjectBundle',
            project: {
              ...activeProject,
              // Send lightweight media references during sheet sync to stay well under GAS payload limits
              media: activeProject.media.map((m) => ({ ...m, dataUrl: '' })),
            },
          },
        }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
      if (res.ok && data.ok) {
        setStatusMsg('Sinkronisasi berhasil! Data proyek & folder Google Drive telah diperbarui.');
      } else {
        setStatusMsg(`Sinkronisasi gagal: ${data.error || 'Periksa URL deployment Apps Script.'}`);
      }
    } catch {
      setStatusMsg('Gagal menghubungi endpoint proxy Google Apps Script.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">Pengaturan Studio & Koneksi Google Apps Script</h2>
          <p className="text-xs text-slate-500">
            Atur autosave lokal dan sambungkan ke Web App Google Apps Script pribadi Anda (tanpa Firebase).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">
              URL Google Apps Script Web App (Opsional untuk Sinkronisasi Sheets & Drive)
            </label>
            <input
              value={form.gasWebAppUrl}
              onChange={(e) => setForm({ ...form, gasWebAppUrl: e.target.value })}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nama Folder Induk Google Drive</label>
            <input
              value={form.driveRootFolderName}
              onChange={(e) => setForm({ ...form, driveRootFolderName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nama Pengguna Studio</label>
            <input
              value={form.userDisplayName}
              onChange={(e) => setForm({ ...form, userDisplayName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ukuran Kertas Bawaan</label>
            <select
              value={form.defaultPaperSize}
              onChange={(e) => setForm({ ...form, defaultPaperSize: e.target.value as PaperSize })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="A4">A4</option>
              <option value="A5">A5</option>
              <option value="B5">B5</option>
              <option value="Letter">Letter</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Interval Autosave (detik)</label>
            <input
              type="number"
              min={5}
              max={120}
              value={form.autosaveIntervalSec}
              onChange={(e) => setForm({ ...form, autosaveIntervalSec: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center gap-2 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.autosaveEnabled}
                onChange={(e) => setForm({ ...form, autosaveEnabled: e.target.checked })}
              />
              Aktifkan penyimpanan otomatis (Autosave) saat menyunting proyek
            </label>
          </div>
        </div>

        {statusMsg && (
          <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> {statusMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Save className="w-4 h-4" /> Simpan Pengaturan
          </button>
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncToGas}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
          >
            <CloudUpload className="w-4 h-4" /> {syncing ? 'Menyinkronkan...' : 'Sinkronkan Proyek ke Sheets/Drive'}
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Pulihkan Proyek Contoh Bawaan</h3>
          <p className="text-xs text-slate-500">
            Menambahkan ulang proyek contoh 16 halaman "Sekolahku, Kreativitas dan Prestasi" jika dibutuhkan.
          </p>
        </div>
        <button
          onClick={() => {
            onResetSampleProject();
            setStatusMsg('Proyek contoh 16 halaman berhasil dipulihkan.');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang Proyek Contoh
        </button>
      </div>
    </div>
  );
};
