import React from 'react';
import { CheckSquare, Square } from 'lucide-react';
import { MagazineProject, WorkflowStage, WorkflowStatus } from '../types/magazine';

interface ProductionWorkflowViewProps {
  project: MagazineProject;
  onUpdateProject: (updated: MagazineProject) => void;
}

const STATUS_OPTIONS: WorkflowStatus[] = [
  'Belum dimulai',
  'Sedang dikerjakan',
  'Perlu revisi',
  'Menunggu persetujuan',
  'Selesai',
];

export const ProductionWorkflowView: React.FC<ProductionWorkflowViewProps> = ({
  project,
  onUpdateProject,
}) => {
  const overallProgress = Math.round(
    project.workflow.reduce((acc, w) => acc + w.progress, 0) /
      Math.max(1, project.workflow.length)
  );
  const completedCount = project.workflow.filter((w) => w.status === 'Selesai').length;

  const updateStage = (stageId: string, patch: Partial<WorkflowStage>) => {
    const next = project.workflow.map((w) => (w.id === stageId ? { ...w, ...patch } : w));
    onUpdateProject({
      ...project,
      workflow: next,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleChecklist = (stage: WorkflowStage, itemId: string) => {
    const updatedChecklist = stage.checklist.map((c) =>
      c.id === itemId ? { ...c, done: !c.done } : c
    );
    const doneCount = updatedChecklist.filter((c) => c.done).length;
    const autoProgress = updatedChecklist.length
      ? Math.round((doneCount / updatedChecklist.length) * 100)
      : stage.progress;
    const autoStatus: WorkflowStatus =
      autoProgress === 100
        ? 'Selesai'
        : autoProgress > 0
          ? 'Sedang dikerjakan'
          : 'Belum dimulai';

    updateStage(stage.id, {
      checklist: updatedChecklist,
      progress: autoProgress,
      status: autoStatus,
    });
  };

  return (
    <div className="space-y-6">
      {/* Workflow Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">
            Alur Produksi Cetak (13 Tahap Terstruktur)
          </h2>
          <p className="text-xs text-slate-600">
            {completedCount} dari {project.workflow.length} tahap selesai · Proyek: {project.magazineName}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-48 h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-700" style={{ width: `${overallProgress}%` }} />
          </div>
          <span className="text-lg font-bold font-mono-tabular text-slate-900">
            {overallProgress}%
          </span>
        </div>
      </div>

      {/* 13 Stages Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {project.workflow.map((stage) => (
          <div key={stage.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono-tabular font-bold text-slate-400">
                  {String(stage.stepNumber).padStart(2, '0')}.
                </span>
                <h3 className="text-sm font-bold text-slate-900">{stage.name}</h3>
              </div>

              <select
                value={stage.status}
                onChange={(e) => {
                  const st = e.target.value as WorkflowStatus;
                  updateStage(stage.id, {
                    status: st,
                    progress: st === 'Selesai' ? 100 : st === 'Belum dimulai' ? 0 : stage.progress,
                  });
                }}
                className={`px-2.5 py-1 text-xs font-semibold border rounded-md bg-white ${
                  stage.status === 'Selesai'
                    ? 'border-emerald-300 text-emerald-800'
                    : stage.status === 'Perlu revisi'
                      ? 'border-red-300 text-red-700'
                      : 'border-slate-300 text-slate-700'
                }`}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Target Tanggal</label>
                <input
                  type="date"
                  value={stage.targetDate}
                  onChange={(e) => updateStage(stage.id, { targetDate: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Progres (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={stage.progress}
                  onChange={(e) =>
                    updateStage(stage.id, { progress: Math.min(100, Math.max(0, Number(e.target.value))) })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono-tabular"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              {stage.checklist.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleChecklist(stage, item.id)}
                  className="w-full flex items-center gap-2 text-left text-xs text-slate-700 hover:text-slate-900 py-0.5 cursor-pointer"
                >
                  {item.done ? (
                    <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className={item.done ? 'line-through text-slate-400' : ''}>{item.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs pt-1">
              <input
                value={stage.notes}
                onChange={(e) => updateStage(stage.id, { notes: e.target.value })}
                placeholder="Catatan tahap..."
                className="px-2.5 py-1.5 border border-slate-200 rounded"
              />
              <input
                value={stage.linkedFile}
                onChange={(e) => updateStage(stage.id, { linkedFile: e.target.value })}
                placeholder="File terkait (Drive path)..."
                className="px-2.5 py-1.5 border border-slate-200 rounded font-mono-tabular"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
