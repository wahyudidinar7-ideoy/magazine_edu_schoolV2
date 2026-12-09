import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Cpu, Link2, Plus, Trash2, Wand2 } from 'lucide-react';
import { RUBRIC_CATEGORIES } from '../data/constants';
import { MagazineProject, RubricSection } from '../types/magazine';
import { generateOfflinePagePlan, uid } from '../utils/pageLayoutGenerator';

interface RubricPlannerViewProps {
  project: MagazineProject;
  aiAvailable: boolean;
  onUpdateProject: (updated: MagazineProject) => void;
}

export const RubricPlannerView: React.FC<RubricPlannerViewProps> = ({
  project,
  aiAvailable,
  onUpdateProject,
}) => {
  const [newCat, setNewCat] = useState<string>(RUBRIC_CATEGORIES[0]);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newPages, setNewPages] = useState<number>(1);
  const [plannerLoading, setPlannerLoading] = useState(false);
  const [plannerNote, setPlannerNote] = useState<string>('');

  const sections = [...project.sections].sort((a, b) => a.order - b.order);
  const allocatedPages = sections.reduce((acc, s) => acc + s.pageCount, 0);

  const saveSections = (next: RubricSection[], summary: string) => {
    const normalized = next.map((s, idx) => ({ ...s, order: idx + 1 }));
    onUpdateProject({
      ...project,
      sections: normalized,
      updatedAt: new Date().toISOString(),
      revisions: [
        { id: uid('rev'), timestamp: new Date().toISOString(), module: 'Rubrik', summary },
        ...project.revisions,
      ],
    });
  };

  const handleAddRubric = (e: React.FormEvent) => {
    e.preventDefault();
    const item: RubricSection = {
      id: uid('sec'),
      projectId: project.id,
      order: sections.length + 1,
      category: newCat,
      title: newTitle.trim() || newCat,
      pageCount: Math.max(1, newPages),
      description: 'Deskripsi rencana isi rubrik.',
      targetMaterial: 'Naskah & dokumentasi foto.',
      linkedArticleIds: [],
    };
    saveSections([...sections, item], `Menambahkan rubrik "${item.title}".`);
    setNewTitle('');
  };

  const handleUpdateSection = (id: string, patch: Partial<RubricSection>) => {
    const next = sections.map((s) => (s.id === id ? { ...s, ...patch } : s));
    saveSections(next, 'Memperbarui rincian rubrik majalah.');
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    saveSections(next, 'Mengubah urutan rubrik majalah.');
  };

  const handleDelete = (id: string) => {
    saveSections(
      sections.filter((s) => s.id !== id),
      'Menghapus satu rubrik dari perencanaan.'
    );
  };

  const handleToggleArticleLink = (sectionId: string, articleId: string) => {
    const next = sections.map((s) => {
      if (s.id !== sectionId) return s;
      const exists = s.linkedArticleIds.includes(articleId);
      return {
        ...s,
        linkedArticleIds: exists
          ? s.linkedArticleIds.filter((id) => id !== articleId)
          : [...s.linkedArticleIds, articleId],
      };
    });
    saveSections(next, 'Menghubungkan artikel dengan rubrik.');
  };

  const handleRunPagePlanner = async (useAi: boolean) => {
    setPlannerLoading(true);
    setPlannerNote('');
    try {
      if (useAi && aiAvailable) {
        const res = await fetch('/api/ai/plan-pages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            totalPages: project.pages.length,
            theme: project.mainTheme,
            educationLevel: project.educationLevel,
            magazineName: project.magazineName,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.plan) && data.plan.length > 0) {
            const mapped: RubricSection[] = data.plan.map(
              (
                item: { title: string; category: string; pageCount: number; description: string; targetMaterial: string },
                i: number
              ) => ({
                id: uid('sec'),
                projectId: project.id,
                order: i + 1,
                category: item.category || 'Berita sekolah',
                title: item.title || item.category,
                pageCount: Math.max(1, Number(item.pageCount) || 1),
                description: item.description || '',
                targetMaterial: item.targetMaterial || '',
                linkedArticleIds: [],
              })
            );
            saveSections(mapped, `AI Page Planner membagi ${project.pages.length} halaman berdasarkan tema.`);
            setPlannerNote(`AI Page Planner selesai menyusun ${mapped.length} rubrik untuk ${project.pages.length} halaman.`);
            setPlannerLoading(false);
            return;
          }
        }
      }
      // Offline smart page planner
      const offlinePlan = generateOfflinePagePlan(project.id, project.pages.length, project.mainTheme);
      saveSections(offlinePlan, `Perencana halaman otomatis membagi ${project.pages.length} halaman.`);
      setPlannerNote(`Pembagian ${project.pages.length} halaman selesai disusun otomatis (Mode Tanpa AI).`);
    } catch {
      const offlinePlan = generateOfflinePagePlan(project.id, project.pages.length, project.mainTheme);
      saveSections(offlinePlan, `Perencana halaman otomatis membagi ${project.pages.length} halaman.`);
      setPlannerNote('Menggunakan perencana halaman offline karena server AI tidak tersedia.');
    } finally {
      setPlannerLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* AI Page Planner Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">Perencanaan Rubrik & AI Page Planner</h2>
          <p className="text-xs text-slate-600">
            Total alokasi rubrik saat ini:{' '}
            <strong className="font-mono-tabular text-slate-900">{allocatedPages} halaman</strong> dari target{' '}
            <strong className="font-mono-tabular text-slate-900">{project.pages.length} halaman</strong> proyek.
            {allocatedPages !== project.pages.length && (
              <span className="text-amber-700 font-semibold ml-2">
                (Selisih {Math.abs(project.pages.length - allocatedPages)} halaman)
              </span>
            )}
          </p>
          {plannerNote && <p className="text-xs text-emerald-700 font-medium">{plannerNote}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {aiAvailable && (
            <button
              onClick={() => handleRunPagePlanner(true)}
              disabled={plannerLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
            >
              <Wand2 className="w-3.5 h-3.5" />
              {plannerLoading ? 'Menyusun...' : 'AI Page Planner (Gemini)'}
            </button>
          )}
          <button
            onClick={() => handleRunPagePlanner(false)}
            disabled={plannerLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5" />
            Bagi Halaman Otomatis (Offline)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Rubric Form */}
        <form onSubmit={handleAddRubric} className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit">
          <h3 className="text-sm font-bold text-slate-900">Tambah Rubrik Baru (28 Kategori)</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Rubrik</label>
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {RUBRIC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Rubrik di Majalah</label>
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Kosongkan untuk memakai nama kategori"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Halaman</label>
            <input
              type="number"
              min={1}
              max={20}
              value={newPages}
              onChange={(e) => setNewPages(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tambahkan ke Daftar Rubrik
          </button>
        </form>

        {/* Rubric List */}
        <div className="lg:col-span-8 space-y-3">
          {sections.map((sec, idx) => (
            <div key={sec.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="text-xs font-mono-tabular font-bold text-slate-400">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <input
                    value={sec.title}
                    onChange={(e) => handleUpdateSection(sec.id, { title: e.target.value })}
                    className="font-bold text-sm text-slate-900 border-b border-transparent hover:border-slate-300 focus:border-blue-600 focus:outline-none px-1 py-0.5 flex-1 min-w-[180px]"
                  />
                  <span className="text-xs text-slate-500 whitespace-nowrap">{sec.category}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label className="text-xs text-slate-500">Halaman:</label>
                  <input
                    type="number"
                    min={1}
                    max={32}
                    value={sec.pageCount}
                    onChange={(e) => handleUpdateSection(sec.id, { pageCount: Math.max(1, Number(e.target.value)) })}
                    className="w-14 px-2 py-1 text-xs font-mono-tabular border border-slate-300 rounded"
                  />
                  <button
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === sections.length - 1}
                    className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(sec.id)}
                    className="p-1 text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-500 mb-1">Deskripsi Rubrik</label>
                  <input
                    value={sec.description}
                    onChange={(e) => handleUpdateSection(sec.id, { description: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Target Materi</label>
                  <input
                    value={sec.targetMaterial}
                    onChange={(e) => handleUpdateSection(sec.id, { targetMaterial: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md"
                  />
                </div>
              </div>

              {project.articles.length > 0 && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Link2 className="w-3.5 h-3.5" /> Hubungkan Artikel:
                  </span>
                  {project.articles.map((art) => {
                    const linked = sec.linkedArticleIds.includes(art.id);
                    return (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => handleToggleArticleLink(sec.id, art.id)}
                        className={`px-2 py-1 rounded border text-xs cursor-pointer transition-colors ${
                          linked
                            ? 'bg-blue-50 border-blue-300 text-blue-800 font-semibold'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {art.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
