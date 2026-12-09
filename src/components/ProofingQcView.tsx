import React from 'react';
import { CheckCircle2, CheckSquare, ShieldCheck, Square } from 'lucide-react';
import { MagazineProject } from '../types/magazine';
import { uid } from '../utils/pageLayoutGenerator';

interface ProofingQcViewProps {
  project: MagazineProject;
  onUpdateProject: (updated: MagazineProject) => void;
}

export const ProofingQcView: React.FC<ProofingQcViewProps> = ({
  project,
  onUpdateProject,
}) => {
  const passedCount = project.proofingChecklist.filter((i) => i.passed).length;
  const totalCount = project.proofingChecklist.length;
  const allPassed = passedCount === totalCount;

  const toggleItem = (id: string) => {
    const next = project.proofingChecklist.map((c) =>
      c.id === id ? { ...c, passed: !c.passed } : c
    );
    onUpdateProject({ ...project, proofingChecklist: next, updatedAt: new Date().toISOString() });
  };

  const updateNote = (id: string, note: string) => {
    const next = project.proofingChecklist.map((c) =>
      c.id === id ? { ...c, note } : c
    );
    onUpdateProject({ ...project, proofingChecklist: next, updatedAt: new Date().toISOString() });
  };

  const handleToggleApproval = () => {
    const nextApproved = !project.proofingApproved;
    onUpdateProject({
      ...project,
      proofingApproved: nextApproved,
      status: nextApproved ? 'Siap Cetak' : 'Proofing',
      revisions: [
        {
          id: uid('rev'),
          timestamp: new Date().toISOString(),
          module: 'Proofing & QC',
          summary: nextApproved
            ? 'Proof cetak disetujui untuk produksi massal.'
            : 'Persetujuan proof dibuka kembali untuk revisi.',
        },
        ...project.revisions,
      ],
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">
            Proofing & Quality Control Sebelum Produksi Massal
          </h2>
          <p className="text-xs text-slate-600">
            {passedCount} dari {totalCount} poin pemeriksaan lulus · Status persetujuan:{' '}
            <strong className={project.proofingApproved ? 'text-emerald-700' : 'text-amber-700'}>
              {project.proofingApproved ? 'DISETUJUI SIAP CETAK' : 'MENUNGGU PEMERIKSAAN'}
            </strong>
          </p>
        </div>

        <button
          onClick={handleToggleApproval}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg cursor-pointer ${
            project.proofingApproved
              ? 'bg-emerald-700 text-white'
              : allPassed
                ? 'bg-blue-700 hover:bg-blue-800 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
          }`}
        >
          {project.proofingApproved ? <CheckCircle2 className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          {project.proofingApproved ? 'Proof Disetujui (Klik untuk Batalkan)' : 'Setujui Proof untuk Cetak Massal'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {project.proofingChecklist.map((item) => (
            <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex items-start gap-3 text-left cursor-pointer"
              >
                {item.passed ? (
                  <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-500">Kategori: {item.category}</p>
                </div>
              </button>
              <input
                value={item.note}
                onChange={(e) => updateNote(item.id, e.target.value)}
                placeholder="Catatan revisi..."
                className="sm:w-64 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md"
              />
            </div>
          ))}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit">
          <h3 className="text-sm font-bold text-slate-900">Catatan Persetujuan Redaksi & Kepala Sekolah</h3>
          <textarea
            rows={6}
            value={project.proofingApprovalNote}
            onChange={(e) =>
              onUpdateProject({ ...project, proofingApprovalNote: e.target.value })
            }
            placeholder="Catat hasil tinjauan dummy cetak fisik, koreksi warna, atau tanda persetujuan penanggung jawab..."
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
          <p className="text-xs text-slate-500">
            Disarankan untuk mencetak 1 eksemplar proof sebelum menyetujui cetak massal di percetakan.
          </p>
        </div>
      </div>
    </div>
  );
};
