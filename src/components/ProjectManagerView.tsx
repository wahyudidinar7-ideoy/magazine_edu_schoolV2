import React, { useState } from 'react';
import { Archive, Check, Copy, FilePlus2, FolderOpen, Save, Trash2, Upload } from 'lucide-react';
import { MagazineProject, ProjectStatus } from '../types/magazine';
import { uid } from '../utils/pageLayoutGenerator';
import { DEFAULT_PROOFING_CHECKLIST, DEFAULT_WORKFLOW_STAGES } from '../data/constants';

interface ProjectManagerViewProps {
  projects: MagazineProject[];
  activeProject: MagazineProject;
  onSelectProject: (id: string) => void;
  onSaveProject: (project: MagazineProject) => void;
  onAddProject: (project: MagazineProject) => void;
  onDeleteProject: (id: string) => void;
  onOpenEditor: () => void;
}

export const ProjectManagerView: React.FC<ProjectManagerViewProps> = ({
  projects,
  activeProject,
  onSelectProject,
  onSaveProject,
  onAddProject,
  onDeleteProject,
  onOpenEditor,
}) => {
  const [form, setForm] = useState<MagazineProject>(activeProject);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string>('');

  React.useEffect(() => {
    setForm(activeProject);
  }, [activeProject]);

  const handleField = <K extends keyof MagazineProject>(key: K, val: MagazineProject[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: MagazineProject = {
      ...form,
      updatedAt: new Date().toISOString(),
      revisions: [
        {
          id: uid('rev'),
          timestamp: new Date().toISOString(),
          module: 'Manajemen Proyek',
          summary: `Memperbarui identitas proyek "${form.magazineName}" (${form.editionNumber}).`,
        },
        ...form.revisions,
      ],
    };
    onSaveProject(updated);
    setSavedNotice('Identitas proyek berhasil disimpan.');
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleCreateFresh = () => {
    const newId = uid('proj');
    const fresh: MagazineProject = {
      ...activeProject,
      id: newId,
      magazineName: 'MAJALAH SEKOLAH BARU',
      editionNumber: `Edisi ${String(projects.length + 1).padStart(2, '0')}`,
      mainTheme: 'Tema Baru Tahun Pelajaran Berjalan',
      status: 'Perencanaan',
      archived: false,
      proofingApproved: false,
      proofingApprovalNote: '',
      printSpec: { ...activeProject.printSpec, finalLocked: false },
      workflow: DEFAULT_WORKFLOW_STAGES.map((w, i) => ({
        ...w,
        id: uid('wf'),
        status: i === 0 ? 'Sedang dikerjakan' : 'Belum dimulai',
        progress: i === 0 ? 20 : 0,
        checklist: w.checklist.map((c) => ({ ...c, done: false })),
      })),
      proofingChecklist: DEFAULT_PROOFING_CHECKLIST.map((c) => ({ ...c, passed: false, note: '' })),
      revisions: [
        {
          id: uid('rev'),
          timestamp: new Date().toISOString(),
          module: 'Proyek Baru',
          summary: 'Membuat proyek majalah baru.',
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onAddProject(fresh);
    onSelectProject(newId);
  };

  const handleDuplicateAsTemplate = (source: MagazineProject, asTemplate: boolean) => {
    const newId = uid('proj');
    const cloned: MagazineProject = JSON.parse(JSON.stringify(source));
    cloned.id = newId;
    cloned.magazineName = asTemplate
      ? `${source.magazineName} (Edisi Berikutnya)`
      : `${source.magazineName} (Salinan)`;
    cloned.editionNumber = asTemplate
      ? `Edisi ${String(projects.length + 1).padStart(2, '0')}`
      : `${source.editionNumber}-Copy`;
    cloned.archived = false;
    cloned.status = 'Perencanaan';
    cloned.printSpec.finalLocked = false;
    cloned.createdAt = new Date().toISOString();
    cloned.updatedAt = new Date().toISOString();
    cloned.pages = cloned.pages.map((p) => ({ ...p, id: uid('pg'), projectId: newId }));
    cloned.sections = cloned.sections.map((s) => ({ ...s, id: uid('sec'), projectId: newId }));
    cloned.revisions = [
      {
        id: uid('rev'),
        timestamp: new Date().toISOString(),
        module: 'Proyek',
        summary: asTemplate
          ? `Menggunakan "${source.magazineName}" sebagai template edisi baru.`
          : `Menduplikasi proyek "${source.magazineName}".`,
      },
    ];
    onAddProject(cloned);
    onSelectProject(newId);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = reader.result;
      if (typeof rawUrl !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 800;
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
            finalUrl = canvas.toDataURL('image/png');
          }
        }
        setForm((prev) => ({
          ...prev,
          schoolLogoDataUrl: finalUrl,
          media: [
            {
              id: uid('med'),
              projectId: prev.id,
              name: `Logo ${prev.schoolName}`,
              category: 'Logo sekolah',
              folder: '01_Identitas',
              caption: `Logo resmi ${prev.schoolName}.`,
              photographer: 'Identitas Sekolah',
              dataUrl: finalUrl,
              widthPx: outW,
              heightPx: outH,
              sizeBytes: file.size,
              createdAt: new Date().toISOString(),
            },
            ...prev.media,
          ],
        }));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Project List Sidebar */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Semua Proyek</h2>
            <button
              onClick={handleCreateFresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              Proyek Baru
            </button>
          </div>

          <div className="space-y-2.5">
            {projects.map((p) => (
              <div
                key={p.id}
                className={`p-3.5 rounded-lg border transition-colors ${
                  p.id === activeProject.id
                    ? 'border-blue-600 bg-blue-50/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{p.magazineName}</p>
                    <p className="text-xs text-slate-600 truncate">
                      {p.editionNumber} · {p.schoolName}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {p.pages.length} hlm · {p.status} {p.archived ? '· Diarsipkan' : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => onSelectProject(p.id)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                      p.id === activeProject.id
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {p.id === activeProject.id ? 'Dibuka' : 'Buka'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-3 pt-2.5 border-t border-slate-100 text-xs">
                  <button
                    onClick={() => handleDuplicateAsTemplate(p, false)}
                    className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Duplikasi
                  </button>
                  <button
                    onClick={() => handleDuplicateAsTemplate(p, true)}
                    className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <FolderOpen className="w-3 h-3" /> Jadikan Template
                  </button>
                  <button
                    onClick={() => onSaveProject({ ...p, archived: !p.archived, status: !p.archived ? 'Diarsipkan' : 'Dalam Proses' })}
                    className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <Archive className="w-3 h-3" /> {p.archived ? 'Pulihkan' : 'Arsipkan'}
                  </button>
                  {projects.length > 1 && (
                    <button
                      onClick={() => setConfirmDeleteId(p.id)}
                      className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 ml-auto cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Hapus
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Active Project Identity Form */}
      <div className="lg:col-span-8">
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Identitas Proyek & Edisi Majalah</h2>
              <p className="text-xs text-slate-500">
                Data ini digunakan otomatis pada sampul, header/footer halaman, dan laporan produksi.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <Check className="w-3.5 h-3.5" /> {savedNotice}
                </span>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                <Save className="w-4 h-4" /> Simpan Proyek
              </button>
              <button
                type="button"
                onClick={onOpenEditor}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                Buka Editor
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Majalah</label>
              <input
                required
                value={form.magazineName}
                onChange={(e) => handleField('magazineName', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Sekolah</label>
              <input
                required
                value={form.schoolName}
                onChange={(e) => handleField('schoolName', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Sekolah</label>
              <input
                value={form.schoolAddress}
                onChange={(e) => handleField('schoolAddress', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jenjang Pendidikan</label>
              <select
                value={form.educationLevel}
                onChange={(e) => handleField('educationLevel', e.target.value as MagazineProject['educationLevel'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="PAUD/TK">PAUD/TK</option>
                <option value="SD/MI">SD/MI</option>
                <option value="SMP/MTs">SMP/MTs</option>
                <option value="SMA/SMK/MA">SMA/SMK/MA</option>
                <option value="Pesantren/Umum">Pesantren/Umum</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tahun Pelajaran</label>
              <input
                value={form.academicYear}
                onChange={(e) => handleField('academicYear', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Edisi</label>
              <input
                value={form.editionNumber}
                onChange={(e) => handleField('editionNumber', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bulan Penerbitan</label>
              <input
                value={form.publishMonth}
                onChange={(e) => handleField('publishMonth', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tema Utama</label>
              <input
                value={form.mainTheme}
                onChange={(e) => handleField('mainTheme', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
              <input
                value={form.tagline}
                onChange={(e) => handleField('tagline', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Penanggung Jawab</label>
              <input
                value={form.picName}
                onChange={(e) => handleField('picName', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tim Redaksi</label>
              <input
                value={form.editorialTeam}
                onChange={(e) => handleField('editorialTeam', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Mulai</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => handleField('startDate', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Selesai</label>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => handleField('targetDate', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status Proyek</label>
              <select
                value={form.status}
                onChange={(e) => handleField('status', e.target.value as ProjectStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Perencanaan">Perencanaan</option>
                <option value="Dalam Proses">Dalam Proses</option>
                <option value="Proofing">Proofing</option>
                <option value="Siap Cetak">Siap Cetak</option>
                <option value="Selesai">Selesai</option>
                <option value="Diarsipkan">Diarsipkan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Logo Sekolah</label>
              <div className="flex flex-wrap items-center gap-3">
                {form.schoolLogoDataUrl && (
                  <img
                    src={form.schoolLogoDataUrl}
                    alt="Logo Sekolah"
                    className="w-12 h-12 rounded border border-slate-200 object-contain p-1 bg-white"
                  />
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {form.schoolLogoDataUrl ? 'Ganti Logo Sekolah' : 'Unggah Logo Sekolah'}
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
                {form.schoolLogoDataUrl && (
                  <button
                    type="button"
                    onClick={() => handleField('schoolLogoDataUrl', '')}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Hapus Logo
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Logo otomatis tersimpan ke Perpustakaan Media (01_Identitas) dan siap dipasang di Editor.
              </p>
            </div>
          </div>
        </form>
      </div>

      {/* Confirm Delete Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Konfirmasi Penghapusan Proyek</h3>
            <p className="text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus proyek ini secara permanen? Sebaiknya arsipkan atau ekspor backup JSON terlebih dahulu.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  onDeleteProject(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Ya, Hapus Proyek
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
