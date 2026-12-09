import React, { useState } from 'react';
import { Crop, Folder, Search, Trash2, Upload, ZoomIn } from 'lucide-react';
import { MEDIA_CATEGORIES } from '../data/constants';
import { MagazineProject, MediaCategory, MediaItem } from '../types/magazine';
import { uid } from '../utils/pageLayoutGenerator';

interface MediaLibraryViewProps {
  project: MagazineProject;
  onUpdateProject: (updated: MagazineProject) => void;
  onInsertMediaToEditor: (media: MediaItem) => void;
}

const FOLDERS = ['01_Identitas', '03_Foto', '04_Ilustrasi', '05_Desain'];

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  project,
  onUpdateProject,
  onInsertMediaToEditor,
}) => {
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('Semua');
  const [uploadCat, setUploadCat] = useState<MediaCategory>('Foto kegiatan');
  const [uploadFolder, setUploadFolder] = useState<string>('03_Foto');
  const [uploadError, setUploadError] = useState<string>('');
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);
  const [cropItem, setCropItem] = useState<MediaItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MediaItem | null>(null);

  const [isDraggingFiles, setIsDraggingFiles] = useState<boolean>(false);

  // Crop & Resize states
  const [cropX, setCropX] = useState<number>(0);
  const [cropY, setCropY] = useState<number>(0);
  const [cropW, setCropW] = useState<number>(100);
  const [cropH, setCropH] = useState<number>(100);
  const [resizeScale, setResizeScale] = useState<number>(100);

  const filtered = project.media.filter((m) => {
    const matchCat = filterCat === 'Semua' || m.category === filterCat;
    const matchSearch =
      !search.trim() ||
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.caption.toLowerCase().includes(search.toLowerCase()) ||
      m.photographer.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const applyImportPreset = (preset: 'foto' | 'logo' | 'tokoh' | 'ilustrasi' | 'bg') => {
    if (preset === 'logo') {
      setUploadCat('Logo sekolah');
      setUploadFolder('01_Identitas');
    } else if (preset === 'tokoh') {
      setUploadCat('Foto peserta didik');
      setUploadFolder('03_Foto');
    } else if (preset === 'ilustrasi') {
      setUploadCat('Ilustrasi');
      setUploadFolder('04_Ilustrasi');
    } else if (preset === 'bg') {
      setUploadCat('Background');
      setUploadFolder('05_Desain');
    } else {
      setUploadCat('Foto kegiatan');
      setUploadFolder('03_Foto');
    }
  };

  const processFiles = (files: FileList | File[]) => {
    setUploadError('');
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setUploadError(`File "${file.name}" bukan format gambar yang didukung.`);
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setUploadError(`File "${file.name}" melebihi batas 10 MB.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const rawUrl = reader.result;
        if (typeof rawUrl !== 'string') return;
        const img = new Image();
        img.onload = () => {
          const isLogoOrOrnament =
            uploadCat === 'Logo sekolah' || uploadCat === 'Ornamen' || uploadCat === 'Ikon';
          const maxDim = isLogoOrOrnament ? 800 : 1800;
          let finalUrl = rawUrl;
          let outW = img.naturalWidth;
          let outH = img.naturalHeight;

          if (file.type !== 'image/svg+xml' && (img.naturalWidth > maxDim || img.naturalHeight > maxDim)) {
            const ratio = maxDim / Math.max(img.naturalWidth, img.naturalHeight);
            outW = Math.round(img.naturalWidth * ratio);
            outH = Math.round(img.naturalHeight * ratio);
            const canvas = document.createElement('canvas');
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, outW, outH);
              const keepPng = file.type === 'image/png' || isLogoOrOrnament;
              finalUrl = canvas.toDataURL(keepPng ? 'image/png' : 'image/jpeg', 0.9);
            }
          }

          const item: MediaItem = {
            id: uid('med'),
            projectId: project.id,
            name: file.name.replace(/\.[^.]+$/, ''),
            category: uploadCat,
            folder: uploadFolder,
            caption:
              uploadCat === 'Logo sekolah'
                ? `Logo resmi ${project.schoolName}.`
                : 'Tambahkan keterangan foto dokumentasi sekolah.',
            photographer: 'Tim Dokumentasi Sekolah',
            dataUrl: finalUrl,
            widthPx: outW,
            heightPx: outH,
            sizeBytes: file.size,
            createdAt: new Date().toISOString(),
          };
          onUpdateProject({
            ...project,
            media: [item, ...project.media],
            schoolLogoDataUrl:
              uploadCat === 'Logo sekolah' && !project.schoolLogoDataUrl
                ? finalUrl
                : project.schoolLogoDataUrl,
            updatedAt: new Date().toISOString(),
          });
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
    e.target.value = '';
  };

  const handleUpdateMeta = (id: string, patch: Partial<MediaItem>) => {
    onUpdateProject({
      ...project,
      media: project.media.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleApplyCropResize = () => {
    if (!cropItem) return;
    const img = new Image();
    img.onload = () => {
      const sx = Math.round((cropX / 100) * img.naturalWidth);
      const sy = Math.round((cropY / 100) * img.naturalHeight);
      const sw = Math.max(20, Math.round((cropW / 100) * img.naturalWidth));
      const sh = Math.max(20, Math.round((cropH / 100) * img.naturalHeight));
      const outW = Math.max(20, Math.round((sw * resizeScale) / 100));
      const outH = Math.max(20, Math.round((sh * resizeScale) / 100));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      const newUrl = canvas.toDataURL('image/png');
      handleUpdateMeta(cropItem.id, {
        dataUrl: newUrl,
        widthPx: outW,
        heightPx: outH,
      });
      setCropItem(null);
    };
    img.src = cropItem.dataUrl;
  };

  return (
    <div className="space-y-6">
      {/* Top Upload & Search Bar */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFiles(true);
        }}
        onDragLeave={() => setIsDraggingFiles(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFiles(false);
          if (e.dataTransfer.files?.length) processFiles(e.dataTransfer.files);
        }}
        className={`bg-white border rounded-xl p-5 space-y-4 transition-colors ${
          isDraggingFiles ? 'border-blue-600 ring-4 ring-blue-500/20 bg-blue-50/20' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Perpustakaan Media & Logo Sekolah</h2>
            <p className="text-xs text-slate-500">
              Pilih jenis kebutuhan impor atau tarik langsung file gambar/logo ke area ini. Foto besar dioptimalkan otomatis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={uploadCat}
              onChange={(e) => setUploadCat(e.target.value as MediaCategory)}
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {MEDIA_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {FOLDERS.map((f) => (
                <option key={f} value={f}>
                  Folder {f}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Impor Gambar / Logo
              <input type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Preset Kebutuhan Impor Cepat */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Mode Cepat Kebutuhan:</span>
          {[
            { id: 'foto', label: 'Foto Kegiatan', active: uploadCat === 'Foto kegiatan' },
            { id: 'logo', label: 'Logo Sekolah (Utuh / PNG)', active: uploadCat === 'Logo sekolah' },
            { id: 'tokoh', label: 'Foto Guru / Siswa', active: uploadCat === 'Foto peserta didik' },
            { id: 'ilustrasi', label: 'Ilustrasi / Karya Anak', active: uploadCat === 'Ilustrasi' },
            { id: 'bg', label: 'Latar Halaman', active: uploadCat === 'Background' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => applyImportPreset(btn.id as 'foto' | 'logo' | 'tokoh' | 'ilustrasi' | 'bg')}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                btn.active
                  ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}

        <div className="flex flex-col md:flex-row gap-3 pt-2 border-t border-slate-100">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama file, caption, atau fotografer..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="Semua">Semua Kategori ({project.media.length})</option>
            {MEDIA_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((m) => {
          const isLogoStyle = m.category === 'Logo sekolah' || m.category === 'Ornamen' || m.category === 'Ikon';
          return (
          <div key={m.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="relative h-44 bg-slate-100 group">
              <img
                src={m.dataUrl}
                alt={m.name}
                className={`w-full h-full ${isLogoStyle ? 'object-contain p-3 bg-white' : 'object-cover'}`}
              />
              <div className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => setPreviewItem(m)}
                  title="Pratinjau"
                  className="p-2 bg-white text-slate-900 rounded-lg cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setCropItem(m);
                    setCropX(0);
                    setCropY(0);
                    setCropW(100);
                    setCropH(100);
                    setResizeScale(100);
                  }}
                  title="Crop & Resize"
                  className="p-2 bg-white text-slate-900 rounded-lg cursor-pointer"
                >
                  <Crop className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <input
                  value={m.name}
                  onChange={(e) => handleUpdateMeta(m.id, { name: e.target.value })}
                  className="w-full text-sm font-bold text-slate-900 border-b border-transparent hover:border-slate-300 focus:border-blue-600 focus:outline-none"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono-tabular">
                  <span className="inline-flex items-center gap-1">
                    <Folder className="w-3 h-3" /> {m.folder}
                  </span>
                  <span>
                    {m.widthPx}×{m.heightPx} px
                  </span>
                </div>
                <input
                  value={m.caption}
                  onChange={(e) => handleUpdateMeta(m.id, { caption: e.target.value })}
                  placeholder="Caption foto..."
                  className="w-full text-xs text-slate-600 px-2 py-1 border border-slate-200 rounded"
                />
                <input
                  value={m.photographer}
                  onChange={(e) => handleUpdateMeta(m.id, { photographer: e.target.value })}
                  placeholder="Kredit fotografer..."
                  className="w-full text-xs text-slate-500 px-2 py-1 border border-slate-200 rounded"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onInsertMediaToEditor(m)}
                    className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    + Pakai di Editor
                  </button>
                  {isLogoStyle && (
                    <button
                      onClick={() =>
                        onUpdateProject({
                          ...project,
                          schoolLogoDataUrl: m.dataUrl,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                    >
                      · Logo Proyek
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setConfirmDelete(m)}
                  className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
          );
        })}
      </div>

      {/* Preview Modal */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 bg-slate-900/75 z-50 flex items-center justify-center p-6"
        >
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl max-w-2xl w-full p-5 space-y-3">
            <img src={previewItem.dataUrl} alt={previewItem.name} className="w-full max-h-[65vh] object-contain bg-slate-100 rounded" />
            <div className="flex items-center justify-between text-xs text-slate-600">
              <div>
                <p className="font-bold text-slate-900 text-sm">{previewItem.name}</p>
                <p>{previewItem.caption} · Kredit: {previewItem.photographer}</p>
              </div>
              <button onClick={() => setPreviewItem(null)} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg cursor-pointer">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Crop & Resize Modal with Live Crop Frame Overlay */}
      {cropItem && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Crop & Resize Media: {cropItem.name}</h3>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-500">Preset Rasio:</span>
              <button
                type="button"
                onClick={() => {
                  setCropX(0);
                  setCropY(0);
                  setCropW(100);
                  setCropH(100);
                }}
                className="px-2 py-1 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
              >
                Utuh (Reset)
              </button>
              <button
                type="button"
                onClick={() => {
                  setCropX(15);
                  setCropY(10);
                  setCropW(70);
                  setCropH(80);
                }}
                className="px-2 py-1 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
              >
                Fokus Tengah
              </button>
              <button
                type="button"
                onClick={() => {
                  setCropX(10);
                  setCropY(20);
                  setCropW(80);
                  setCropH(55);
                }}
                className="px-2 py-1 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
              >
                Banner Lebar
              </button>
              <button
                type="button"
                onClick={() => {
                  setCropX(20);
                  setCropY(15);
                  setCropW(60);
                  setCropH(70);
                }}
                className="px-2 py-1 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
              >
                Potret / Profil
              </button>
            </div>

            <div className="h-52 bg-slate-900 rounded flex items-center justify-center overflow-hidden p-2">
              <div className="relative inline-block max-h-full max-w-full">
                <img src={cropItem.dataUrl} alt={cropItem.name} className="max-h-48 object-contain block" />
                <div
                  className="absolute border-2 border-blue-400 bg-blue-500/15 pointer-events-none"
                  style={{
                    left: `${cropX}%`,
                    top: `${cropY}%`,
                    width: `${cropW}%`,
                    height: `${cropH}%`,
                  }}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">Potong X Mulai (%): {cropX}%</label>
                <input type="range" min={0} max={80} value={cropX} onChange={(e) => setCropX(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Potong Y Mulai (%): {cropY}%</label>
                <input type="range" min={0} max={80} value={cropY} onChange={(e) => setCropY(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Lebar Area (%): {cropW}%</label>
                <input type="range" min={20} max={100 - cropX} value={cropW} onChange={(e) => setCropW(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Tinggi Area (%): {cropH}%</label>
                <input type="range" min={20} max={100 - cropY} value={cropH} onChange={(e) => setCropH(Number(e.target.value))} className="w-full" />
              </div>
              <div className="col-span-2">
                <label className="block text-slate-600 mb-1">Skala Resize Akhir: {resizeScale}%</label>
                <input type="range" min={25} max={150} value={resizeScale} onChange={(e) => setResizeScale(Number(e.target.value))} className="w-full" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setCropItem(null)} className="px-4 py-2 text-xs font-semibold bg-slate-100 rounded-lg cursor-pointer">
                Batal
              </button>
              <button onClick={handleApplyCropResize} className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg cursor-pointer">
                Terapkan Crop & Resize
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Hapus Media?</h3>
            <p className="text-xs text-slate-600">
              Media "{confirmDelete.name}" akan dihapus dari perpustakaan proyek ini.
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setConfirmDelete(null)} className="px-3 py-1.5 text-xs bg-slate-100 rounded-lg cursor-pointer">
                Batal
              </button>
              <button
                onClick={() => {
                  onUpdateProject({
                    ...project,
                    media: project.media.filter((m) => m.id !== confirmDelete.id),
                  });
                  setConfirmDelete(null);
                }}
                className="px-3 py-1.5 text-xs bg-red-600 text-white rounded-lg cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
