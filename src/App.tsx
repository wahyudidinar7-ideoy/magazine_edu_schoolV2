import React, { useEffect, useState } from 'react';
import {
  Archive,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Eye,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  ListChecks,
  Menu,
  PenTool,
  Printer,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { DEFAULT_STUDIO_SETTINGS } from './data/constants';
import { SAMPLE_PROJECT } from './data/sampleProject';
import {
  ArticleItem,
  MagazineProject,
  MediaItem,
  StudioSettings,
  StudioView,
} from './types/magazine';
import { uid } from './utils/pageLayoutGenerator';
import { DashboardView } from './components/DashboardView';
import { ProjectManagerView } from './components/ProjectManagerView';
import { PageSettingsView } from './components/PageSettingsView';
import { RubricPlannerView } from './components/RubricPlannerView';
import { AiContentWriterView } from './components/AiContentWriterView';
import { MediaLibraryView } from './components/MediaLibraryView';
import { VisualEditorView } from './components/VisualEditorView';
import { MagazinePreviewView } from './components/MagazinePreviewView';
import { ProductionWorkflowView } from './components/ProductionWorkflowView';
import { PrepressPdfView } from './components/PrepressPdfView';
import { ProofingQcView } from './components/ProofingQcView';
import { CostCalculatorView } from './components/CostCalculatorView';
import { ArchiveBackupView } from './components/ArchiveBackupView';
import { DeploymentGuideView } from './components/DeploymentGuideView';
import { SettingsView } from './components/SettingsView';

const STORAGE_PROJECTS_KEY = 'mes_studio_projects_v1';
const STORAGE_ACTIVE_ID_KEY = 'mes_studio_active_project_v1';
const STORAGE_SETTINGS_KEY = 'mes_studio_settings_v1';

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ id: StudioView; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    title: 'Perencanaan Studio',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'projects', label: 'Proyek Majalah', icon: FolderKanban },
      { id: 'pages', label: 'Jumlah & Ukuran Halaman', icon: FileText },
      { id: 'rubrics', label: 'Perencanaan Rubrik', icon: ListChecks },
    ],
  },
  {
    title: 'Konten & Desain',
    items: [
      { id: 'ai-writer', label: 'Penulis AI & Artikel', icon: PenTool },
      { id: 'media', label: 'Media Library', icon: ImageIcon },
      { id: 'editor', label: 'Editor Majalah Visual', icon: Layers },
      { id: 'preview', label: 'Pratinjau Majalah & Buklet', icon: Eye },
    ],
  },
  {
    title: 'Produksi & Cetak Fisik',
    items: [
      { id: 'workflow', label: 'Alur Produksi (13 Tahap)', icon: BookOpen },
      { id: 'prepress', label: 'Prepress & Ekspor PDF', icon: Printer },
      { id: 'proofing', label: 'Proofing & Quality Control', icon: ClipboardCheck },
      { id: 'costs', label: 'Kalkulator Biaya Cetak', icon: Calculator },
    ],
  },
  {
    title: 'Arsip & Implementasi',
    items: [
      { id: 'archive', label: 'Arsip & Backup', icon: Archive },
      { id: 'deployment', label: 'Kit Blogger + Apps Script', icon: Code2 },
      { id: 'settings', label: 'Pengaturan', icon: Settings },
    ],
  },
];

export default function App() {
  const [projects, setProjects] = useState<MagazineProject[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROJECTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore corrupted localStorage
    }
    return [SAMPLE_PROJECT];
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_ACTIVE_ID_KEY) || SAMPLE_PROJECT.id;
  });

  const [settings, setSettings] = useState<StudioSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) return { ...DEFAULT_STUDIO_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_STUDIO_SETTINGS;
  });

  const [view, setView] = useState<StudioView>('dashboard');
  const [editorPageId, setEditorPageId] = useState<string | undefined>(undefined);
  const [aiAvailable, setAiAvailable] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [quickSearch, setQuickSearch] = useState<string>('');
  const [lastAutosaved, setLastAutosaved] = useState<string>('');

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0] || SAMPLE_PROJECT;

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : { aiAvailable: false }))
      .then((d) => setAiAvailable(Boolean(d?.aiAvailable)))
      .catch(() => setAiAvailable(false));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeProject.id);
  }, [activeProject.id]);

  // Persist projects immediately on update + optional periodic autosave stamp
  const persistProjects = (nextProjects: MagazineProject[]) => {
    setProjects(nextProjects);
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(nextProjects));
      setLastAutosaved(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
    } catch {
      // localStorage quota guard
    }
  };

  useEffect(() => {
    if (!settings.autosaveEnabled) return;
    const timer = setInterval(() => {
      try {
        localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
        setLastAutosaved(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
      } catch {
        // ignore
      }
    }, Math.max(5, settings.autosaveIntervalSec) * 1000);
    return () => clearInterval(timer);
  }, [projects, settings.autosaveEnabled, settings.autosaveIntervalSec]);

  const handleUpdateActiveProject = (updated: MagazineProject) => {
    const next = projects.map((p) => (p.id === updated.id ? updated : p));
    persistProjects(next);
  };

  const handleAddProject = (newProj: MagazineProject) => {
    persistProjects([newProj, ...projects]);
  };

  const handleDeleteProject = (id: string) => {
    const filtered = projects.filter((p) => p.id !== id);
    if (filtered.length === 0) return;
    persistProjects(filtered);
    if (activeProjectId === id) {
      setActiveProjectId(filtered[0].id);
    }
  };

  const handleInsertArticleToPage = (article: ArticleItem, pageId: string) => {
    const nextPages = activeProject.pages.map((p) => {
      if (p.id !== pageId) return p;
      const ml = activeProject.pageSpec.marginLeftMm;
      const mt = activeProject.pageSpec.marginTopMm;
      return {
        ...p,
        elements: [
          ...p.elements,
          {
            id: uid('el'),
            type: 'text' as const,
            xMm: ml,
            yMm: mt + 8,
            widthMm: 170,
            heightMm: 16,
            rotation: 0,
            zIndex: p.elements.length + 2,
            locked: false,
            opacity: 1,
            text: article.title,
            fontFamily: 'Playfair Display' as const,
            fontSizePt: 18,
            fontWeight: '700' as const,
            color: '#0F172A',
          },
          {
            id: uid('el'),
            type: 'text' as const,
            xMm: ml,
            yMm: mt + 26,
            widthMm: 170,
            heightMm: 140,
            rotation: 0,
            zIndex: p.elements.length + 3,
            locked: false,
            opacity: 1,
            text: article.content,
            fontFamily: 'Lora' as const,
            fontSizePt: 10.5,
            lineHeight: 1.65,
            color: '#1E293B',
          },
        ],
        updatedAt: new Date().toISOString(),
      };
    });
    handleUpdateActiveProject({
      ...activeProject,
      pages: nextPages,
      updatedAt: new Date().toISOString(),
    });
    setEditorPageId(pageId);
    setView('editor');
  };

  const handleInsertMediaToEditor = (media: MediaItem) => {
    const targetPage = activeProject.pages.find((p) => p.id === editorPageId) || activeProject.pages[0];
    if (!targetPage) return;
    const nextPages = activeProject.pages.map((p) => {
      if (p.id !== targetPage.id) return p;
      return {
        ...p,
        elements: [
          ...p.elements,
          {
            id: uid('el'),
            type: 'image' as const,
            xMm: activeProject.pageSpec.marginLeftMm,
            yMm: activeProject.pageSpec.marginTopMm + 20,
            widthMm: 85,
            heightMm: 60,
            rotation: 0,
            zIndex: p.elements.length + 2,
            locked: false,
            opacity: 1,
            mediaId: media.id,
            imageUrl: media.dataUrl,
            objectFit: 'cover' as const,
          },
        ],
      };
    });
    handleUpdateActiveProject({ ...activeProject, pages: nextPages });
    setEditorPageId(targetPage.id);
    setView('editor');
  };

  const searchResults = quickSearch.trim()
    ? [
        ...activeProject.pages
          .filter((p) => p.title.toLowerCase().includes(quickSearch.toLowerCase()))
          .map((p) => ({
            label: `Halaman ${p.pageNumber}: ${p.title}`,
            action: () => {
              setEditorPageId(p.id);
              setView('editor');
              setQuickSearch('');
            },
          })),
        ...activeProject.articles
          .filter((a) => a.title.toLowerCase().includes(quickSearch.toLowerCase()))
          .map((a) => ({
            label: `Artikel: ${a.title}`,
            action: () => {
              setView('ai-writer');
              setQuickSearch('');
            },
          })),
      ].slice(0, 6)
    : [];

  const currentNavLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === view)?.label || 'Dashboard';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
              MAGAZINE EDU SCHOOL
            </p>
            <p className="text-[11px] text-slate-500">From Ideas to Printed Magazine</p>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 text-[11px] font-semibold text-slate-400">{group.title}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-blue-800'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
          <p className="font-semibold text-slate-700 truncate">{activeProject.magazineName}</p>
          <p className="truncate">
            {activeProject.editionNumber} · {activeProject.pages.length} hlm
          </p>
          {lastAutosaved && (
            <p className="text-emerald-700 flex items-center gap-1 font-mono-tabular">
              <CheckCircle2 className="w-3 h-3" /> Tersimpan {lastAutosaved}
            </p>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Bar */}
        <header className="bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between gap-6 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 border border-slate-200 rounded-md cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="font-semibold text-slate-900 whitespace-nowrap">{activeProject.magazineName}</span>
              <span>/</span>
              <span className="whitespace-nowrap">{currentNavLabel}</span>
            </div>
          </div>

          <div className="relative hidden md:block w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Cari cepat halaman atau artikel..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50 divide-y divide-slate-100">
                {searchResults.map((r, i) => (
                  <button
                    key={i}
                    onClick={r.action}
                    className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 text-slate-800 cursor-pointer"
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setView('preview')}
              className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" /> Pratinjau Majalah
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-7 max-w-[1480px] w-full mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              projects={projects}
              activeProject={activeProject}
              onSelectProject={(id) => setActiveProjectId(id)}
              onNavigate={setView}
              onCreateNewProject={() => setView('projects')}
            />
          )}

          {view === 'projects' && (
            <ProjectManagerView
              projects={projects}
              activeProject={activeProject}
              onSelectProject={(id) => setActiveProjectId(id)}
              onSaveProject={handleUpdateActiveProject}
              onAddProject={handleAddProject}
              onDeleteProject={handleDeleteProject}
              onOpenEditor={() => setView('editor')}
            />
          )}

          {view === 'pages' && (
            <PageSettingsView
              project={activeProject}
              onUpdateProject={handleUpdateActiveProject}
              onOpenPageInEditor={(pageId) => {
                setEditorPageId(pageId);
                setView('editor');
              }}
            />
          )}

          {view === 'rubrics' && (
            <RubricPlannerView
              project={activeProject}
              aiAvailable={aiAvailable}
              onUpdateProject={handleUpdateActiveProject}
            />
          )}

          {view === 'ai-writer' && (
            <AiContentWriterView
              project={activeProject}
              aiAvailable={aiAvailable}
              onUpdateProject={handleUpdateActiveProject}
              onInsertArticleToPage={handleInsertArticleToPage}
            />
          )}

          {view === 'media' && (
            <MediaLibraryView
              project={activeProject}
              onUpdateProject={handleUpdateActiveProject}
              onInsertMediaToEditor={handleInsertMediaToEditor}
            />
          )}

          {view === 'editor' && (
            <VisualEditorView
              project={activeProject}
              initialPageId={editorPageId}
              onUpdateProject={handleUpdateActiveProject}
              onSaveProjectNow={handleUpdateActiveProject}
            />
          )}

          {view === 'preview' && (
            <MagazinePreviewView
              project={activeProject}
              onEditPage={(pageId) => {
                setEditorPageId(pageId);
                setView('editor');
              }}
            />
          )}

          {view === 'workflow' && (
            <ProductionWorkflowView
              project={activeProject}
              onUpdateProject={handleUpdateActiveProject}
            />
          )}

          {view === 'prepress' && (
            <PrepressPdfView
              project={activeProject}
              onUpdateProject={handleUpdateActiveProject}
            />
          )}

          {view === 'proofing' && (
            <ProofingQcView
              project={activeProject}
              onUpdateProject={handleUpdateActiveProject}
            />
          )}

          {view === 'costs' && (
            <CostCalculatorView
              project={activeProject}
              onUpdateProject={handleUpdateActiveProject}
            />
          )}

          {view === 'archive' && (
            <ArchiveBackupView
              projects={projects}
              onRestoreProject={(id) => {
                const target = projects.find((p) => p.id === id);
                if (target) {
                  handleUpdateActiveProject({ ...target, archived: false, status: 'Dalam Proses' });
                  setActiveProjectId(id);
                  setView('dashboard');
                }
              }}
              onImportFullBackup={(imported) => {
                persistProjects(imported);
                setActiveProjectId(imported[0].id);
              }}
            />
          )}

          {view === 'deployment' && <DeploymentGuideView />}

          {view === 'settings' && (
            <SettingsView
              settings={settings}
              activeProject={activeProject}
              onUpdateSettings={(next) => {
                setSettings(next);
                localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(next));
              }}
              onResetSampleProject={() => {
                const exists = projects.some((p) => p.id === SAMPLE_PROJECT.id);
                const next = exists
                  ? projects.map((p) => (p.id === SAMPLE_PROJECT.id ? SAMPLE_PROJECT : p))
                  : [SAMPLE_PROJECT, ...projects];
                persistProjects(next);
                setActiveProjectId(SAMPLE_PROJECT.id);
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
