import React from 'react';
import {
  Archive,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  FilePlus2,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  Newspaper,
  Printer,
  Settings,
} from 'lucide-react';
import { MagazineProject, StudioView } from '../types/magazine';
import { getEffectivePageSizeMm } from '../utils/pageLayoutGenerator';
import { PreviewPageSheet } from './MagazinePreviewView';

interface DashboardViewProps {
  projects: MagazineProject[];
  activeProject: MagazineProject;
  onSelectProject: (id: string) => void;
  onNavigate: (view: StudioView) => void;
  onCreateNewProject: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  projects,
  activeProject,
  onSelectProject,
  onNavigate,
  onCreateNewProject,
}) => {
  const activeProjects = projects.filter((p) => !p.archived);
  const completedProjects = projects.filter((p) => p.status === 'Selesai' || p.archived);
  const totalPages = projects.reduce((acc, p) => acc + p.pages.length, 0);
  const totalArticles = projects.reduce((acc, p) => acc + p.articles.length, 0);
  const totalMedia = projects.reduce((acc, p) => acc + p.media.length, 0);

  const workflowProgress = Math.round(
    activeProject.workflow.reduce((acc, w) => acc + w.progress, 0) /
      Math.max(1, activeProject.workflow.length)
  );

  const activeStage =
    activeProject.workflow.find((w) => w.status === 'Sedang dikerjakan' || w.status === 'Perlu revisi') ||
    activeProject.workflow[0];

  return (
    <div className="space-y-8">
      {/* Hero Studio Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-blue-700 tracking-wide">
            Studio Produksi Majalah Sekolah · From Ideas to Printed Magazine
          </p>
          <h1 className="text-2xl lg:text-3xl font-editorial-display font-bold text-slate-900 text-balance">
            {activeProject.magazineName} — {activeProject.mainTheme}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {activeProject.schoolName} · {activeProject.editionNumber} · {activeProject.publishMonth} ·{' '}
            {activeProject.pages.length} Halaman ({activeProject.pageSpec.paperSize})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={onCreateNewProject}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            BUAT MAJALAH BARU
          </button>
          <button
            onClick={() => onNavigate('editor')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            LANJUTKAN PROYEK
          </button>
          <button
            onClick={() => onNavigate('archive')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Archive className="w-4 h-4" />
            BUKA ARSIP
          </button>
          <button
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            PENGATURAN
          </button>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Total Proyek</span>
            <FolderKanban className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{projects.length}</p>
          <p className="text-xs text-slate-500 mt-1">Majalah sekolah</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Jumlah Edisi</span>
            <BookOpen className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{projects.length}</p>
          <p className="text-xs text-slate-500 mt-1">Edisi terdaftar</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Total Halaman</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{totalPages}</p>
          <p className="text-xs text-slate-500 mt-1">Kanvas siap cetak</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Jumlah Artikel</span>
            <Newspaper className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{totalArticles}</p>
          <p className="text-xs text-slate-500 mt-1">Naskah redaksi</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Jumlah Foto</span>
            <ImageIcon className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{totalMedia}</p>
          <p className="text-xs text-slate-500 mt-1">Aset media library</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Dikerjakan</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-blue-700 tabular-nums">{activeProjects.length}</p>
          <p className="text-xs text-slate-500 mt-1">Proyek berjalan</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Selesai</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums">{completedProjects.length}</p>
          <p className="text-xs text-slate-500 mt-1">Terbit / diarsip</p>
        </div>
      </div>

      {/* Main Split: Active Project Production Progress + Recent History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Status Produksi Cetak Aktif</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Proyek: {activeProject.magazineName} · Tahap saat ini: {activeStage?.name}
              </p>
            </div>
            <span className="text-lg font-bold text-blue-700 font-mono-tabular">
              {workflowProgress}%
            </span>
          </div>

          {/* Clean progress bar */}
          <div className="space-y-2">
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-700 transition-all duration-300"
                style={{ width: `${workflowProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Status Umum: {activeProject.status}</span>
              <span>Target Selesai: {activeProject.targetDate}</span>
            </div>
          </div>

          {/* Mini 13-stage breakdown */}
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {activeProject.workflow.slice(0, 6).map((stage) => (
              <div key={stage.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono-tabular text-slate-400 w-6">
                    {String(stage.stepNumber).padStart(2, '0')}.
                  </span>
                  <span className="font-medium text-slate-800">{stage.name}</span>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span
                    className={
                      stage.status === 'Selesai'
                        ? 'text-emerald-700 font-medium'
                        : stage.status === 'Sedang dikerjakan'
                          ? 'text-blue-700 font-medium'
                          : 'text-slate-500'
                    }
                  >
                    {stage.status}
                  </span>
                  <span className="font-mono-tabular text-slate-600 w-10 text-right">
                    {stage.progress}%
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              onClick={() => onNavigate('workflow')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              Lihat seluruh 13 tahap produksi <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('prepress')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Buka Prepress & Ekspor PDF
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Project Switcher */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Daftar Proyek Majalah</h2>
              <button
                onClick={() => onNavigate('projects')}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Kelola Semua
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {projects.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {p.magazineName} · {p.editionNumber}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {p.mainTheme} · {p.pages.length} hlm · {p.status}
                    </p>
                  </div>
                  <button
                    onClick={() => onSelectProject(p.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      p.id === activeProject.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {p.id === activeProject.id ? 'Aktif' : 'Buka'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Work History */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Riwayat Pekerjaan Terakhir</h2>
            <div className="divide-y divide-slate-100">
              {activeProject.revisions.slice(0, 5).map((rev) => (
                <div key={rev.id} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">{rev.module}</span>
                    <span className="font-mono-tabular">
                      {new Date(rev.timestamp).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{rev.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Visual Preview Strip of Active Magazine */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Pratinjau Halaman Majalah Aktif</h2>
            <p className="text-xs text-slate-500">
              Cuplikan langsung tata letak {activeProject.magazineName} ({activeProject.pages.length} halaman).
            </p>
          </div>
          <button
            onClick={() => onNavigate('preview')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> Buka Pratinjau Lengkap & Buklet
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          {(() => {
            const { widthMm, heightMm } = getEffectivePageSizeMm(activeProject.pageSpec);
            return [...activeProject.pages]
              .sort((a, b) => a.pageNumber - b.pageNumber)
              .slice(0, 6)
              .map((pg) => (
                <div key={pg.id} className="space-y-1.5">
                  <div
                    onClick={() => onNavigate('preview')}
                    className="rounded-lg border border-slate-200 hover:border-blue-600 overflow-hidden cursor-pointer shadow-xs flex justify-center bg-slate-100"
                  >
                    <PreviewPageSheet
                      page={pg}
                      project={activeProject}
                      widthMm={widthMm}
                      heightMm={heightMm}
                      scale={0.78}
                      showGuides={false}
                    />
                  </div>
                  <p className="text-[11px] font-semibold text-slate-700 truncate">
                    {pg.pageNumber}. {pg.title}
                  </p>
                </div>
              ));
          })()}
        </div>
      </div>
    </div>
  );
};
