import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  ArrowDownToLine,
  ArrowUpToLine,
  BookOpen,
  Clipboard,
  Copy,
  Edit3,
  Eye,
  Grid,
  Group,
  Image as ImageIcon,
  Layers,
  Lock,
  Magnet,
  Palette,
  Redo2,
  RotateCw,
  Ruler,
  Save,
  Shapes,
  Square,
  Trash2,
  Type,
  Undo2,
  Ungroup,
  Unlock,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DESIGN_TEMPLATES, LAYOUT_PRESETS } from '../data/constants';
import {
  FRAME_SHAPE_OPTIONS,
  MAGAZINE_FONT_OPTIONS,
  ORNAMENTS_LIBRARY,
  ORNAMENT_THEMES,
  OrnamentDef,
  PAGE_BACKGROUND_SWATCHES,
  buildOrnamentDataUrl,
  getElementFrameStyle,
} from '../data/ornamentsLibrary';
import {
  CanvasElement,
  DesignTemplateId,
  FrameShape,
  LayoutPresetId,
  MagazinePage,
  MagazineProject,
  MediaCategory,
  MediaItem,
} from '../types/magazine';
import {
  applyLayoutPresetToPage,
  getEffectivePageSizeMm,
  uid,
} from '../utils/pageLayoutGenerator';

interface VisualEditorViewProps {
  project: MagazineProject;
  initialPageId?: string;
  onUpdateProject: (updated: MagazineProject) => void;
  onSaveProjectNow: (updated: MagazineProject) => void;
}

type LeftTab = 'pages' | 'rubrics' | 'media' | 'ornaments' | 'layouts' | 'templates';
type ResizeDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
type ImportNeedMode = 'foto' | 'logo' | 'banner' | 'square' | 'bg';

const MM_TO_PX_BASE = 2.6; // Base scale at 100% zoom so A4 (210x297mm) fits comfortably (~546x772px)

const IMPORT_NEED_OPTIONS: Array<{ value: ImportNeedMode; label: string; hint: string }> = [
  { value: 'foto', label: 'Foto Artikel (Proporsional)', hint: 'Ukuran mengikuti rasio asli foto' },
  { value: 'logo', label: 'Logo Sekolah / Lencana', hint: 'Utuh tanpa terpotong (contain)' },
  { value: 'banner', label: 'Banner / Header Penuh', hint: 'Lebar penuh area margin' },
  { value: 'square', label: 'Bingkai Persegi 1:1', hint: 'Cocok untuk frame bulat / profil' },
  { value: 'bg', label: 'Latar Halaman Penuh', hint: 'Menutup penuh kanvas (lapisan belakang)' },
];

export const VisualEditorView: React.FC<VisualEditorViewProps> = ({
  project,
  initialPageId,
  onUpdateProject,
  onSaveProjectNow,
}) => {
  const sortedPages = useMemo(
    () => [...project.pages].sort((a, b) => a.pageNumber - b.pageNumber),
    [project.pages]
  );

  const [selectedPageId, setSelectedPageId] = useState<string>(
    initialPageId && sortedPages.some((p) => p.id === initialPageId)
      ? initialPageId
      : sortedPages[0]?.id || ''
  );
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [leftTab, setLeftTab] = useState<LeftTab>('pages');
  const [zoom, setZoom] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showRuler, setShowRuler] = useState<boolean>(true);
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [spreadMode, setSpreadMode] = useState<boolean>(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [clipboard, setClipboard] = useState<CanvasElement[]>([]);
  const [history, setHistory] = useState<MagazinePage[][]>([]);
  const [redoStack, setRedoStack] = useState<MagazinePage[][]>([]);
  const [saveToast, setSaveToast] = useState<string>('');
  const [ornamentTheme, setOrnamentTheme] = useState<string>('Semua');
  const [importNeed, setImportNeed] = useState<ImportNeedMode>('foto');
  const [isCanvasDragOver, setIsCanvasDragOver] = useState<boolean>(false);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetElIdRef = useRef<string | null>(null);

  const dragStateRef = useRef<{
    mode: 'move' | 'resize';
    resizeDir?: ResizeDir;
    elementId: string;
    startX: number;
    startY: number;
    origXMm: number;
    origYMm: number;
    origWMm: number;
    origHMm: number;
  } | null>(null);

  useEffect(() => {
    if (initialPageId && sortedPages.some((p) => p.id === initialPageId)) {
      setSelectedPageId(initialPageId);
      setSelectedElementIds([]);
    }
  }, [initialPageId, sortedPages]);

  const activePage =
    sortedPages.find((p) => p.id === selectedPageId) || sortedPages[0];
  const activePageIndex = sortedPages.findIndex((p) => p.id === activePage?.id);
  const partnerSpreadPage =
    spreadMode && activePageIndex >= 0
      ? sortedPages[activePageIndex % 2 === 0 ? activePageIndex + 1 : activePageIndex - 1]
      : undefined;

  const { widthMm, heightMm } = getEffectivePageSizeMm(project.pageSpec);
  const scale = MM_TO_PX_BASE * zoom;

  const pushHistory = useCallback(
    (prevPages: MagazinePage[]) => {
      setHistory((h) => [...h.slice(-24), JSON.parse(JSON.stringify(prevPages))]);
      setRedoStack([]);
    },
    []
  );

  const commitPages = useCallback(
    (nextPages: MagazinePage[], recordHistory = true) => {
      if (recordHistory) pushHistory(project.pages);
      onUpdateProject({
        ...project,
        pages: nextPages,
        updatedAt: new Date().toISOString(),
      });
    },
    [project, onUpdateProject, pushHistory]
  );

  const updateActivePage = useCallback(
    (updater: (page: MagazinePage) => MagazinePage, recordHistory = true) => {
      if (!activePage || activePage.locked) return;
      const nextPages = project.pages.map((p) =>
        p.id === activePage.id ? updater(p) : p
      );
      commitPages(nextPages, recordHistory);
    },
    [activePage, project.pages, commitPages]
  );

  const primarySelected = activePage?.elements.find(
    (e) => e.id === selectedElementIds[0]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(project.pages))]);
    setHistory((h) => h.slice(0, -1));
    onUpdateProject({ ...project, pages: prev, updatedAt: new Date().toISOString() });
  }, [history, project, onUpdateProject]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory((h) => [...h, JSON.parse(JSON.stringify(project.pages))]);
    setRedoStack((r) => r.slice(0, -1));
    onUpdateProject({ ...project, pages: next, updatedAt: new Date().toISOString() });
  }, [redoStack, project, onUpdateProject]);

  const handleAddText = (borderless = true) => {
    if (!activePage || activePage.locked) return;
    const el: CanvasElement = {
      id: uid('el'),
      type: 'text',
      xMm: project.pageSpec.marginLeftMm,
      yMm: project.pageSpec.marginTopMm + 10,
      widthMm: Math.max(60, widthMm - project.pageSpec.marginLeftMm - project.pageSpec.marginRightMm),
      heightMm: borderless ? 18 : 30,
      rotation: 0,
      zIndex: (activePage.elements.length || 0) + 2,
      locked: false,
      opacity: 1,
      text: borderless ? 'Ketik teks langsung tanpa kotak...' : 'Ketik isi kotak teks atau kutipan...',
      fontFamily: borderless ? 'Playfair Display' : 'Lora',
      fontSizePt: borderless ? 16 : 11,
      fontWeight: borderless ? '700' : '400',
      fontStyle: 'normal',
      textAlign: 'left',
      lineHeight: borderless ? 1.35 : 1.6,
      color: '#0F172A',
      backgroundColor: borderless ? 'transparent' : '#FFFFFF',
      borderWidthPx: borderless ? 0 : 1,
      borderColor: borderless ? undefined : '#CBD5E1',
      frameShape: borderless ? 'rect' : 'rounded',
      shadowEnabled: false,
      paddingMm: borderless ? 0 : 3,
    };
    updateActivePage((p) => ({ ...p, elements: [...p.elements, el] }));
    setSelectedElementIds([el.id]);
    setEditingTextId(el.id);
  };

  const handleAddShape = () => {
    if (!activePage || activePage.locked) return;
    const el: CanvasElement = {
      id: uid('el'),
      type: 'shape',
      shapeKind: 'rect',
      xMm: project.pageSpec.marginLeftMm,
      yMm: project.pageSpec.marginTopMm + 15,
      widthMm: 70,
      heightMm: 40,
      rotation: 0,
      zIndex: 1,
      locked: false,
      opacity: 1,
      backgroundColor: '#EFF6FF',
      borderColor: '#BFDBFE',
      borderWidthPx: 1,
      borderRadiusPx: 4,
    };
    updateActivePage((p) => ({ ...p, elements: [...p.elements, el] }));
    setSelectedElementIds([el.id]);
  };

  const computeBoxForNeed = useCallback(
    (need: ImportNeedMode, natW = 800, natH = 600) => {
      const ratio = natW > 0 && natH > 0 ? natH / natW : 0.75;
      const ml = project.pageSpec.marginLeftMm;
      const mr = project.pageSpec.marginRightMm;
      const mt = project.pageSpec.marginTopMm;
      const printableW = Math.max(40, widthMm - ml - mr);

      if (need === 'logo') {
        const maxSide = 32;
        const w = ratio <= 1 ? maxSide : Math.max(12, Number((maxSide / ratio).toFixed(1)));
        const h = ratio <= 1 ? Math.max(12, Number((maxSide * ratio).toFixed(1))) : maxSide;
        return {
          xMm: ml,
          yMm: mt,
          widthMm: w,
          heightMm: h,
          zIndex: (activePage?.elements.length || 0) + 4,
          objectFit: 'contain' as const,
          frameShape: 'rect' as FrameShape,
          backgroundColor: 'transparent',
        };
      }
      if (need === 'banner') {
        const w = printableW;
        const h = Math.min(85, Math.max(24, Number((w * ratio).toFixed(1))));
        return {
          xMm: ml,
          yMm: mt,
          widthMm: w,
          heightMm: h,
          zIndex: (activePage?.elements.length || 0) + 2,
          objectFit: 'cover' as const,
          frameShape: 'rect' as FrameShape,
          backgroundColor: 'transparent',
        };
      }
      if (need === 'square') {
        return {
          xMm: ml,
          yMm: mt + 16,
          widthMm: 52,
          heightMm: 52,
          zIndex: (activePage?.elements.length || 0) + 2,
          objectFit: 'cover' as const,
          frameShape: 'rounded' as FrameShape,
          backgroundColor: 'transparent',
        };
      }
      if (need === 'bg') {
        return {
          xMm: 0,
          yMm: 0,
          widthMm,
          heightMm,
          zIndex: 0,
          objectFit: 'cover' as const,
          frameShape: 'rect' as FrameShape,
          backgroundColor: 'transparent',
        };
      }
      const w = Math.min(92, printableW);
      const h = Math.min(130, Math.max(20, Number((w * ratio).toFixed(1))));
      return {
        xMm: ml,
        yMm: mt + 18,
        widthMm: w,
        heightMm: h,
        zIndex: (activePage?.elements.length || 0) + 2,
        objectFit: 'cover' as const,
        frameShape: 'rect' as FrameShape,
        backgroundColor: 'transparent',
      };
    },
    [activePage?.elements.length, heightMm, project.pageSpec, widthMm]
  );

  const handleAddImageFromMedia = (
    mediaId: string,
    dataUrl: string,
    natW?: number,
    natH?: number,
    overrideNeed?: ImportNeedMode
  ) => {
    if (!activePage || activePage.locked) return;
    const need = overrideNeed || importNeed;
    const box = computeBoxForNeed(need, natW, natH);
    const el: CanvasElement = {
      id: uid('el'),
      type: 'image',
      xMm: box.xMm,
      yMm: box.yMm,
      widthMm: box.widthMm,
      heightMm: box.heightMm,
      rotation: 0,
      zIndex: box.zIndex,
      locked: false,
      opacity: 1,
      mediaId,
      imageUrl: dataUrl,
      objectFit: box.objectFit,
      frameShape: box.frameShape,
      backgroundColor: box.backgroundColor,
      borderRadiusPx: 0,
    };
    updateActivePage((p) => ({ ...p, elements: [...p.elements, el] }));
    setSelectedElementIds([el.id]);
  };

  const handleImportImageFile = useCallback(
    (file: File, need: ImportNeedMode, replaceElId?: string | null) => {
      if (!activePage || activePage.locked) return;
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const rawUrl = reader.result;
        if (typeof rawUrl !== 'string') return;
        const img = new Image();
        img.onload = () => {
          const maxDim = need === 'logo' ? 800 : 1600;
          let finalUrl = rawUrl;
          let outW = img.naturalWidth;
          let outH = img.naturalHeight;

          if (file.type !== 'image/svg+xml' && (img.naturalWidth > maxDim || img.naturalHeight > maxDim)) {
            const scaleRatio = maxDim / Math.max(img.naturalWidth, img.naturalHeight);
            outW = Math.round(img.naturalWidth * scaleRatio);
            outH = Math.round(img.naturalHeight * scaleRatio);
            const c = document.createElement('canvas');
            c.width = outW;
            c.height = outH;
            const ctx = c.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, outW, outH);
              const keepPng = file.type === 'image/png' || need === 'logo';
              finalUrl = c.toDataURL(keepPng ? 'image/png' : 'image/jpeg', 0.88);
            }
          }

          const category: MediaCategory =
            need === 'logo' ? 'Logo sekolah' : need === 'bg' ? 'Background' : 'Foto kegiatan';
          const folder = need === 'logo' ? '01_Identitas' : need === 'bg' ? '05_Desain' : '03_Foto';

          const newMedia: MediaItem = {
            id: uid('med'),
            projectId: project.id,
            name: file.name.replace(/\.[^.]+$/, ''),
            category,
            folder,
            caption: need === 'logo' ? `Logo ${project.schoolName}` : 'Dokumentasi proyek majalah.',
            photographer: 'Tim Redaksi Sekolah',
            dataUrl: finalUrl,
            widthPx: outW,
            heightPx: outH,
            sizeBytes: file.size,
            createdAt: new Date().toISOString(),
          };

          if (replaceElId) {
            const ratio = outW > 0 && outH > 0 ? outH / outW : 0.75;
            const updatedPages = project.pages.map((p) => {
              if (p.id !== activePage.id) return p;
              return {
                ...p,
                elements: p.elements.map((el) => {
                  if (el.id !== replaceElId) return el;
                  const nextH =
                    el.objectFit === 'contain' || need === 'logo'
                      ? Math.max(8, Number((el.widthMm * ratio).toFixed(1)))
                      : el.heightMm;
                  return {
                    ...el,
                    mediaId: newMedia.id,
                    imageUrl: finalUrl,
                    heightMm: nextH,
                  };
                }),
              };
            });
            pushHistory(project.pages);
            onUpdateProject({
              ...project,
              media: [newMedia, ...project.media],
              schoolLogoDataUrl: need === 'logo' ? finalUrl : project.schoolLogoDataUrl,
              pages: updatedPages,
              updatedAt: new Date().toISOString(),
            });
            return;
          }

          const box = computeBoxForNeed(need, outW, outH);
          const el: CanvasElement = {
            id: uid('el'),
            type: 'image',
            xMm: box.xMm,
            yMm: box.yMm,
            widthMm: box.widthMm,
            heightMm: box.heightMm,
            rotation: 0,
            zIndex: box.zIndex,
            locked: false,
            opacity: 1,
            mediaId: newMedia.id,
            imageUrl: finalUrl,
            objectFit: box.objectFit,
            frameShape: box.frameShape,
            backgroundColor: box.backgroundColor,
            borderRadiusPx: 0,
          };

          pushHistory(project.pages);
          onUpdateProject({
            ...project,
            media: [newMedia, ...project.media],
            schoolLogoDataUrl: need === 'logo' && !project.schoolLogoDataUrl ? finalUrl : project.schoolLogoDataUrl,
            pages: project.pages.map((p) =>
              p.id === activePage.id ? { ...p, elements: [...p.elements, el] } : p
            ),
            updatedAt: new Date().toISOString(),
          });
          setSelectedElementIds([el.id]);
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    },
    [activePage, computeBoxForNeed, onUpdateProject, project, pushHistory]
  );

  const handleAddOrnament = (orn: OrnamentDef) => {
    if (!activePage || activePage.locked) return;
    const dataUrl = buildOrnamentDataUrl(orn.id, orn.defaultColor);
    const el: CanvasElement = {
      id: uid('el'),
      type: 'image',
      xMm: (widthMm - orn.defaultW) / 2,
      yMm: project.pageSpec.marginTopMm + 16,
      widthMm: orn.defaultW,
      heightMm: orn.defaultH,
      rotation: 0,
      zIndex: (activePage.elements.length || 0) + 3,
      locked: false,
      opacity: 1,
      ornamentId: orn.id,
      color: orn.defaultColor,
      imageUrl: dataUrl,
      objectFit: 'contain',
      borderRadiusPx: 0,
    };
    updateActivePage((p) => ({ ...p, elements: [...p.elements, el] }));
    setSelectedElementIds([el.id]);
  };

  const handleDeleteSelected = useCallback(() => {
    if (!activePage || activePage.locked || selectedElementIds.length === 0) return;
    updateActivePage((p) => ({
      ...p,
      elements: p.elements.filter((el) => !selectedElementIds.includes(el.id) || el.locked),
    }));
    setSelectedElementIds([]);
  }, [activePage, selectedElementIds, updateActivePage]);

  const handleDuplicateSelected = useCallback(() => {
    if (!activePage || activePage.locked || selectedElementIds.length === 0) return;
    const clones = activePage.elements
      .filter((e) => selectedElementIds.includes(e.id))
      .map((e) => ({
        ...JSON.parse(JSON.stringify(e)),
        id: uid('el'),
        xMm: e.xMm + 6,
        yMm: e.yMm + 6,
        locked: false,
      }));
    updateActivePage((p) => ({ ...p, elements: [...p.elements, ...clones] }));
    setSelectedElementIds(clones.map((c) => c.id));
  }, [activePage, selectedElementIds, updateActivePage]);

  const handleCopy = useCallback(() => {
    if (!activePage) return;
    const picked = activePage.elements.filter((e) => selectedElementIds.includes(e.id));
    if (picked.length > 0) setClipboard(JSON.parse(JSON.stringify(picked)));
  }, [activePage, selectedElementIds]);

  const handlePaste = useCallback(() => {
    if (!activePage || activePage.locked || clipboard.length === 0) return;
    const pasted = clipboard.map((e) => ({
      ...JSON.parse(JSON.stringify(e)),
      id: uid('el'),
      xMm: e.xMm + 8,
      yMm: e.yMm + 8,
    }));
    updateActivePage((p) => ({ ...p, elements: [...p.elements, ...pasted] }));
    setSelectedElementIds(pasted.map((c) => c.id));
  }, [activePage, clipboard, updateActivePage]);

  const handleGroupToggle = () => {
    if (!activePage || selectedElementIds.length < 2) return;
    const selected = activePage.elements.filter((e) => selectedElementIds.includes(e.id));
    const allGrouped = selected.every((e) => e.groupId && e.groupId === selected[0].groupId);
    const gid = allGrouped ? undefined : uid('grp');
    updateActivePage((p) => ({
      ...p,
      elements: p.elements.map((el) =>
        selectedElementIds.includes(el.id) ? { ...el, groupId: gid } : el
      ),
    }));
  };

  const handleAlign = (mode: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (!activePage || selectedElementIds.length === 0) return;
    const ml = project.pageSpec.marginLeftMm;
    const mr = project.pageSpec.marginRightMm;
    const mt = project.pageSpec.marginTopMm;
    const mb = project.pageSpec.marginBottomMm;
    updateActivePage((p) => ({
      ...p,
      elements: p.elements.map((el) => {
        if (!selectedElementIds.includes(el.id) || el.locked) return el;
        if (mode === 'left') return { ...el, xMm: ml };
        if (mode === 'center') return { ...el, xMm: (widthMm - el.widthMm) / 2 };
        if (mode === 'right') return { ...el, xMm: widthMm - mr - el.widthMm };
        if (mode === 'top') return { ...el, yMm: mt };
        if (mode === 'middle') return { ...el, yMm: (heightMm - el.heightMm) / 2 };
        if (mode === 'bottom') return { ...el, yMm: heightMm - mb - el.heightMm };
        return el;
      }),
    }));
  };

  const handleDistributeVertical = () => {
    if (!activePage || selectedElementIds.length < 3) return;
    const picked = activePage.elements
      .filter((e) => selectedElementIds.includes(e.id))
      .sort((a, b) => a.yMm - b.yMm);
    const first = picked[0];
    const last = picked[picked.length - 1];
    const span = last.yMm - first.yMm;
    const step = span / (picked.length - 1);
    const mapY = new Map(picked.map((el, i) => [el.id, first.yMm + i * step]));
    updateActivePage((p) => ({
      ...p,
      elements: p.elements.map((el) => (mapY.has(el.id) ? { ...el, yMm: mapY.get(el.id)! } : el)),
    }));
  };

  const handleLayerOrder = (dir: 'front' | 'back') => {
    if (!activePage || selectedElementIds.length === 0) return;
    const maxZ = Math.max(1, ...activePage.elements.map((e) => e.zIndex));
    const minZ = Math.min(1, ...activePage.elements.map((e) => e.zIndex));
    updateActivePage((p) => ({
      ...p,
      elements: p.elements.map((el) =>
        selectedElementIds.includes(el.id)
          ? { ...el, zIndex: dir === 'front' ? maxZ + 1 : Math.max(0, minZ - 1) }
          : el
      ),
    }));
  };

  const handleApplyLayout = (preset: LayoutPresetId) => {
    if (!activePage || activePage.locked) return;
    pushHistory(project.pages);
    const updatedPage = applyLayoutPresetToPage(activePage, preset, project.designTemplate, project);
    const nextPages = project.pages.map((p) => (p.id === activePage.id ? updatedPage : p));
    onUpdateProject({ ...project, pages: nextPages, updatedAt: new Date().toISOString() });
    setSelectedElementIds([]);
  };

  const handleSwitchTemplate = (tplId: DesignTemplateId) => {
    const tpl = DESIGN_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl || !activePage) return;
    pushHistory(project.pages);
    const nextPages = project.pages.map((p) => {
      if (p.id !== activePage.id || p.locked) return p;
      return {
        ...p,
        backgroundColor: p.pageNumber === 1 ? tpl.primaryColor : tpl.bgColor,
        elements: p.elements.map((el) =>
          el.type === 'text'
            ? {
                ...el,
                fontFamily: (el.fontSizePt || 10) >= 16 ? tpl.headingFont : tpl.bodyFont,
                color: p.pageNumber === 1 ? '#FFFFFF' : tpl.primaryColor,
              }
            : el
        ),
      };
    });
    onUpdateProject({
      ...project,
      designTemplate: tplId,
      pages: nextPages,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateSelectedProp = (patch: Partial<CanvasElement>) => {
    if (!activePage || activePage.locked || selectedElementIds.length === 0) return;
    updateActivePage(
      (p) => ({
        ...p,
        elements: p.elements.map((el) =>
          selectedElementIds.includes(el.id) ? { ...el, ...patch } : el
        ),
      }),
      false
    );
  };

  // Mouse drag & 8-direction resize handling on canvas
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const st = dragStateRef.current;
      if (!st || !activePage) return;
      const dxMm = (e.clientX - st.startX) / scale;
      const dyMm = (e.clientY - st.startY) / scale;
      // Smooth 1mm snap when active (or 0.2mm free movement when Alt is held or snap is off)
      const step = e.altKey || !snapEnabled ? 0.2 : 1;
      const snap = (v: number) => Number((Math.round(v / step) * step).toFixed(1));

      const nextPages = project.pages.map((p) => {
        if (p.id !== activePage.id) return p;
        return {
          ...p,
          elements: p.elements.map((el) => {
            if (el.id !== st.elementId || el.locked) return el;
            if (st.mode === 'move') {
              return { ...el, xMm: snap(st.origXMm + dxMm), yMm: snap(st.origYMm + dyMm) };
            }

            const dir = st.resizeDir || 'se';
            let nextX = st.origXMm;
            let nextY = st.origYMm;
            let nextW = st.origWMm;
            let nextH = st.origHMm;

            if (dir.includes('e')) {
              nextW = Math.max(6, snap(st.origWMm + dxMm));
            }
            if (dir.includes('w')) {
              const candW = Math.max(6, snap(st.origWMm - dxMm));
              nextX = Number((st.origXMm + (st.origWMm - candW)).toFixed(1));
              nextW = candW;
            }
            if (dir.includes('s')) {
              nextH = Math.max(5, snap(st.origHMm + dyMm));
            }
            if (dir.includes('n')) {
              const candH = Math.max(5, snap(st.origHMm - dyMm));
              nextY = Number((st.origYMm + (st.origHMm - candH)).toFixed(1));
              nextH = candH;
            }

            // Hold Shift on corner resize to keep proportional aspect ratio
            if (e.shiftKey && dir.length === 2 && st.origWMm > 0 && st.origHMm > 0) {
              const ratio = st.origHMm / st.origWMm;
              nextH = Math.max(5, Number((nextW * ratio).toFixed(1)));
              if (dir.includes('n')) {
                nextY = Number((st.origYMm + (st.origHMm - nextH)).toFixed(1));
              }
            }

            return { ...el, xMm: nextX, yMm: nextY, widthMm: nextW, heightMm: nextH };
          }),
        };
      });
      onUpdateProject({ ...project, pages: nextPages });
    };

    const onUp = () => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [activePage, project, scale, snapEnabled, onUpdateProject]);

  // Keyboard shortcuts + arrow nudging
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        onSaveProjectNow(project);
        setSaveToast('Tersimpan');
        setTimeout(() => setSaveToast(''), 2000);
        return;
      }
      if (e.key === 'Escape' && editingTextId) {
        setEditingTextId(null);
        return;
      }
      if (isInput) return;

      if (
        selectedElementIds.length > 0 &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        e.preventDefault();
        const delta = e.shiftKey ? 2 : 0.5;
        const dx = e.key === 'ArrowLeft' ? -delta : e.key === 'ArrowRight' ? delta : 0;
        const dy = e.key === 'ArrowUp' ? -delta : e.key === 'ArrowDown' ? delta : 0;
        updateActivePage(
          (p) => ({
            ...p,
            elements: p.elements.map((el) =>
              selectedElementIds.includes(el.id) && !el.locked
                ? {
                    ...el,
                    xMm: Number((el.xMm + dx).toFixed(1)),
                    yMm: Number((el.yMm + dy).toFixed(1)),
                  }
                : el
            ),
          }),
          false
        );
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopy();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePaste();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    project,
    editingTextId,
    selectedElementIds,
    updateActivePage,
    onSaveProjectNow,
    handleUndo,
    handleRedo,
    handleCopy,
    handlePaste,
    handleDuplicateSelected,
    handleDeleteSelected,
  ]);

  if (!activePage) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-118px)] min-h-[640px] bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Top Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 bg-slate-50">
        <div className="flex flex-wrap items-center gap-1">
          <button
            onClick={() => handleAddText(true)}
            title="Tambah teks bebas langsung di halaman tanpa bingkai atau kotak latar"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
          >
            <Type className="w-3.5 h-3.5" /> + Teks Tanpa Kotak
          </button>
          <button
            onClick={() => handleAddText(false)}
            title="Tambah kotak teks dengan bingkai atau latar"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 rounded cursor-pointer"
          >
            <Type className="w-3.5 h-3.5 text-blue-700" /> + Kotak Teks
          </button>
          <button onClick={handleAddShape} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 rounded cursor-pointer">
            <Square className="w-3.5 h-3.5" /> + Blok
          </button>
          <button onClick={() => setLeftTab('media')} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 rounded cursor-pointer">
            <ImageIcon className="w-3.5 h-3.5" /> + Gambar
          </button>
          <button onClick={() => setLeftTab('ornaments')} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 rounded cursor-pointer">
            <Shapes className="w-3.5 h-3.5 text-emerald-700" /> + Ornamen & Ikon
          </button>

          <span className="h-5 w-px bg-slate-300 mx-1" />

          <button onClick={handleUndo} disabled={history.length === 0} title="Undo (Ctrl+Z)" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            <Undo2 className="w-4 h-4" />
          </button>
          <button onClick={handleRedo} disabled={redoStack.length === 0} title="Redo (Ctrl+Y)" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            <Redo2 className="w-4 h-4" />
          </button>
          <button onClick={handleCopy} disabled={selectedElementIds.length === 0} title="Copy (Ctrl+C)" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            <Copy className="w-4 h-4" />
          </button>
          <button onClick={handlePaste} disabled={clipboard.length === 0} title="Paste (Ctrl+V)" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            <Clipboard className="w-4 h-4" />
          </button>
          <button onClick={handleDuplicateSelected} disabled={selectedElementIds.length === 0} title="Duplikasi (Ctrl+D)" className="px-2 py-1 text-xs font-medium hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            Duplikat
          </button>
          <button onClick={handleDeleteSelected} disabled={selectedElementIds.length === 0} title="Hapus (Del)" className="p-1.5 text-red-600 hover:bg-red-50 rounded disabled:opacity-30 cursor-pointer">
            <Trash2 className="w-4 h-4" />
          </button>

          <span className="h-5 w-px bg-slate-300 mx-1" />

          <button onClick={() => handleLayerOrder('front')} disabled={selectedElementIds.length === 0} title="Bawa ke Depan" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            <ArrowUpToLine className="w-4 h-4" />
          </button>
          <button onClick={() => handleLayerOrder('back')} disabled={selectedElementIds.length === 0} title="Kirim ke Belakang" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            <ArrowDownToLine className="w-4 h-4" />
          </button>
          <button onClick={handleGroupToggle} disabled={selectedElementIds.length < 2} title="Group / Ungroup (Shift+Klik untuk pilih banyak)" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            {primarySelected?.groupId ? <Ungroup className="w-4 h-4" /> : <Group className="w-4 h-4" />}
          </button>
          <button onClick={() => handleAlign('left')} disabled={selectedElementIds.length === 0} title="Rata Kiri Margin" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            <AlignHorizontalJustifyCenter className="w-4 h-4" />
          </button>
          <button onClick={() => handleAlign('center')} disabled={selectedElementIds.length === 0} title="Tengah Horizontal" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            <AlignCenter className="w-4 h-4" />
          </button>
          <button onClick={handleDistributeVertical} disabled={selectedElementIds.length < 3} title="Distribusi Vertikal (min 3 elemen)" className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer">
            <AlignVerticalJustifyCenter className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button onClick={() => setShowGrid(!showGrid)} title="Grid" className={`p-1.5 rounded cursor-pointer ${showGrid ? 'bg-blue-100 text-blue-800' : 'hover:bg-slate-200'}`}>
            <Grid className="w-4 h-4" />
          </button>
          <button onClick={() => setShowRuler(!showRuler)} title="Ruler" className={`p-1.5 rounded cursor-pointer ${showRuler ? 'bg-blue-100 text-blue-800' : 'hover:bg-slate-200'}`}>
            <Ruler className="w-4 h-4" />
          </button>
          <button onClick={() => setShowGuides(!showGuides)} title="Margin & Bleed Guide" className={`p-1.5 rounded cursor-pointer ${showGuides ? 'bg-blue-100 text-blue-800' : 'hover:bg-slate-200'}`}>
            <Eye className="w-4 h-4" />
          </button>
          <button onClick={() => setSnapEnabled(!snapEnabled)} title="Snap Grid 2.5mm" className={`p-1.5 rounded cursor-pointer ${snapEnabled ? 'bg-blue-100 text-blue-800' : 'hover:bg-slate-200'}`}>
            <Magnet className="w-4 h-4" />
          </button>
          <button onClick={() => setSpreadMode(!spreadMode)} title="Mode Spread 2 Halaman" className={`px-2 py-1 text-xs font-semibold rounded cursor-pointer flex items-center gap-1 ${spreadMode ? 'bg-slate-900 text-white' : 'bg-white border border-slate-300'}`}>
            <BookOpen className="w-3.5 h-3.5" /> Spread
          </button>

          <span className="h-5 w-px bg-slate-300 mx-1" />

          <button onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))} className="p-1.5 hover:bg-slate-200 rounded cursor-pointer">
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono-tabular w-11 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))} className="p-1.5 hover:bg-slate-200 rounded cursor-pointer">
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              onSaveProjectNow(project);
              setSaveToast('Tersimpan');
              setTimeout(() => setSaveToast(''), 2000);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded ml-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> {saveToast || 'Simpan'}
          </button>
        </div>
      </div>

      {/* 3-Column Studio Body */}
      <div className="flex-1 grid grid-cols-12 min-h-0">
        {/* LEFT PANEL */}
        <div className="col-span-3 border-r border-slate-200 flex flex-col min-h-0 bg-white">
          <div className="grid grid-cols-6 border-b border-slate-200 text-[10px] font-semibold">
            {(
              [
                ['pages', 'Halaman'],
                ['rubrics', 'Rubrik'],
                ['media', 'Media'],
                ['ornaments', 'Ornamen'],
                ['layouts', 'Layout'],
                ['templates', 'Tema'],
              ] as Array<[LeftTab, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setLeftTab(k)}
                className={`py-2.5 text-center border-b-2 cursor-pointer truncate px-0.5 ${
                  leftTab === k
                    ? 'border-blue-700 text-blue-700 bg-blue-50/40'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {leftTab === 'pages' &&
              sortedPages.map((pg) => (
                <div
                  key={pg.id}
                  onClick={() => {
                    setSelectedPageId(pg.id);
                    setSelectedElementIds([]);
                  }}
                  className={`p-2 rounded-lg border cursor-pointer flex items-center gap-3 ${
                    pg.id === activePage.id
                      ? 'border-blue-600 bg-blue-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div
                    className="w-10 h-14 border border-slate-300 rounded shrink-0 flex items-center justify-center text-[10px] font-mono-tabular font-bold"
                    style={{
                      backgroundColor: pg.backgroundColor,
                      color: pg.backgroundColor === '#0F172A' ? '#FFF' : '#0F172A',
                    }}
                  >
                    {pg.pageNumber}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{pg.title}</p>
                    <p className="text-[11px] text-slate-500 font-mono-tabular">
                      {pg.elements.length} elemen {pg.locked ? '· Terkunci' : ''}
                    </p>
                  </div>
                </div>
              ))}

            {leftTab === 'rubrics' &&
              project.sections.map((sec) => (
                <div key={sec.id} className="p-2.5 border border-slate-200 rounded-lg space-y-1">
                  <p className="text-xs font-bold text-slate-900">{sec.order}. {sec.title}</p>
                  <p className="text-[11px] text-slate-500">{sec.category} · {sec.pageCount} hlm</p>
                  <p className="text-[11px] text-slate-600">{sec.targetMaterial}</p>
                </div>
              ))}

            {leftTab === 'media' && (
              <div className="space-y-3">
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <label className="block text-[11px] font-bold text-slate-800">
                    Kebutuhan Pemasangan Gambar / Logo
                  </label>
                  <select
                    value={importNeed}
                    onChange={(e) => setImportNeed(e.target.value as ImportNeedMode)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    {IMPORT_NEED_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-500">
                    {IMPORT_NEED_OPTIONS.find((o) => o.value === importNeed)?.hint}
                  </p>
                  <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Impor File Gambar / Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImportImageFile(f, importNeed);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                {project.schoolLogoDataUrl && (
                  <button
                    type="button"
                    onClick={() => handleAddImageFromMedia('school-logo', project.schoolLogoDataUrl!, 400, 400, 'logo')}
                    className="w-full flex items-center gap-2.5 p-2 border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 rounded-lg text-left cursor-pointer"
                  >
                    <img
                      src={project.schoolLogoDataUrl}
                      alt="Logo Sekolah"
                      className="w-9 h-9 object-contain bg-white rounded border border-emerald-200 p-0.5 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-900">Pasang Logo Sekolah</p>
                      <p className="text-[10px] text-emerald-700 truncate">{project.schoolName} (Utuh / Contain)</p>
                    </div>
                  </button>
                )}

                <p className="text-[11px] text-slate-500">
                  Klik media tersimpan untuk memasang sesuai mode di atas, atau tarik file langsung ke kanvas.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {project.media.map((m) => (
                    <button
                      key={m.id}
                      onClick={() =>
                        handleAddImageFromMedia(
                          m.id,
                          m.dataUrl,
                          m.widthPx,
                          m.heightPx,
                          m.category === 'Logo sekolah' ? 'logo' : importNeed
                        )
                      }
                      className="border border-slate-200 rounded-lg p-1.5 text-left hover:border-blue-600 cursor-pointer"
                    >
                      <img
                        src={m.dataUrl}
                        alt={m.name}
                        className={`w-full h-20 rounded bg-slate-100 ${
                          m.category === 'Logo sekolah' ? 'object-contain p-1' : 'object-cover'
                        }`}
                      />
                      <p className="text-[11px] font-semibold text-slate-800 truncate mt-1">{m.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{m.category}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTab === 'ornaments' && (
              <div className="space-y-3">
                <p className="text-[11px] text-slate-500">
                  Pilih ikon, pita judul, pembatas, atau ornamen sesuai tema naskah untuk ditambahkan ke halaman.
                </p>
                <select
                  value={ornamentTheme}
                  onChange={(e) => setOrnamentTheme(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {ORNAMENT_THEMES.map((t) => (
                    <option key={t} value={t}>
                      Tema: {t}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  {ORNAMENTS_LIBRARY.filter(
                    (o) => ornamentTheme === 'Semua' || o.theme === ornamentTheme
                  ).map((orn) => (
                    <button
                      key={orn.id}
                      onClick={() => handleAddOrnament(orn)}
                      className="border border-slate-200 hover:border-blue-600 hover:bg-blue-50/30 rounded-lg p-2 text-left cursor-pointer space-y-1.5"
                    >
                      <div className="h-12 flex items-center justify-center bg-slate-50 rounded p-1">
                        <img
                          src={buildOrnamentDataUrl(orn.id, orn.defaultColor)}
                          alt={orn.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-slate-800 leading-tight">
                        {orn.name}
                      </p>
                      <p className="text-[10px] text-slate-500">{orn.theme}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTab === 'layouts' && (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500">Terapkan struktur layout siap pakai ke halaman aktif (dapat diedit penuh):</p>
                {LAYOUT_PRESETS.map((lp) => (
                  <button
                    key={lp.id}
                    onClick={() => handleApplyLayout(lp.id)}
                    className="w-full text-left p-2.5 border border-slate-200 hover:border-blue-600 hover:bg-blue-50/30 rounded-lg cursor-pointer"
                  >
                    <p className="text-xs font-bold text-slate-900">{lp.name}</p>
                    <p className="text-[11px] text-slate-500">{lp.summary}</p>
                  </button>
                ))}
              </div>
            )}

            {leftTab === 'templates' && (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500">Pilih tema gaya desain majalah untuk halaman aktif:</p>
                {DESIGN_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => handleSwitchTemplate(tpl.id)}
                    className={`w-full text-left p-2.5 border rounded-lg cursor-pointer ${
                      project.designTemplate === tpl.id
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{tpl.name}</span>
                      <span className="flex gap-1">
                        <span className="w-3 h-3 rounded-sm border border-slate-300" style={{ backgroundColor: tpl.primaryColor }} />
                        <span className="w-3 h-3 rounded-sm border border-slate-300" style={{ backgroundColor: tpl.accentColor }} />
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{tpl.description}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CENTER CANVAS WORKSPACE */}
        <div className="col-span-6 flex flex-col min-h-0">
          {/* Dedicated Non-Overlapping Contextual Edit Bar (always above the canvas, never covering any image or object) */}
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="shrink-0 bg-slate-900 text-white px-3 py-1.5 border-b border-slate-700 flex flex-wrap items-center gap-1.5 text-[11px] min-h-[42px]"
          >
            {primarySelected && !activePage.locked ? (
              <>
                {primarySelected.type === 'text' && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTextId(editingTextId === primarySelected.id ? null : primarySelected.id)
                      }
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded font-semibold cursor-pointer ${
                        editingTextId === primarySelected.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      <Edit3 className="w-3 h-3" />
                      {editingTextId === primarySelected.id ? 'Selesai' : 'Ketik'}
                    </button>
                    <select
                      value={primarySelected.fontFamily || 'Plus Jakarta Sans'}
                      onChange={(e) =>
                        updateSelectedProp({ fontFamily: e.target.value as CanvasElement['fontFamily'] })
                      }
                      className="bg-slate-800 border border-slate-600 rounded px-1.5 py-1 text-[11px] text-white max-w-[135px]"
                    >
                      {MAGAZINE_FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
                          {f.value}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center bg-slate-800 border border-slate-600 rounded">
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            fontSizePt: Math.max(6, Number(((primarySelected.fontSizePt || 10.5) - 1).toFixed(1))),
                          })
                        }
                        className="px-1.5 py-1 hover:bg-slate-700 font-bold cursor-pointer"
                      >
                        A-
                      </button>
                      <span className="px-1.5 font-mono-tabular text-[11px]">
                        {primarySelected.fontSizePt || 10.5}pt
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            fontSizePt: Math.min(72, Number(((primarySelected.fontSizePt || 10.5) + 1).toFixed(1))),
                          })
                        }
                        className="px-1.5 py-1 hover:bg-slate-700 font-bold cursor-pointer"
                      >
                        A+
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedProp({
                          fontWeight: primarySelected.fontWeight === '700' ? '400' : '700',
                        })
                      }
                      className={`px-2 py-1 rounded font-bold cursor-pointer ${
                        primarySelected.fontWeight === '700' ? 'bg-white text-slate-900' : 'hover:bg-slate-700'
                      }`}
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedProp({
                          fontStyle: primarySelected.fontStyle === 'italic' ? 'normal' : 'italic',
                        })
                      }
                      className={`px-2 py-1 rounded italic cursor-pointer ${
                        primarySelected.fontStyle === 'italic' ? 'bg-white text-slate-900' : 'hover:bg-slate-700'
                      }`}
                    >
                      I
                    </button>
                    <button
                      type="button"
                      title="Rata Kiri / Tengah / Kanan"
                      onClick={() => {
                        const order: Array<CanvasElement['textAlign']> = ['left', 'center', 'right', 'justify'];
                        const idx = order.indexOf(primarySelected.textAlign || 'left');
                        updateSelectedProp({ textAlign: order[(idx + 1) % order.length] });
                      }}
                      className="p-1 hover:bg-slate-700 rounded cursor-pointer"
                    >
                      {primarySelected.textAlign === 'center' ? (
                        <AlignCenter className="w-3.5 h-3.5" />
                      ) : primarySelected.textAlign === 'right' ? (
                        <AlignRight className="w-3.5 h-3.5" />
                      ) : primarySelected.textAlign === 'justify' ? (
                        <AlignJustify className="w-3.5 h-3.5" />
                      ) : (
                        <AlignLeft className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <label title="Warna Teks" className="inline-flex items-center gap-1 cursor-pointer px-1">
                      <span className="text-[10px] text-slate-300">Teks</span>
                      <input
                        type="color"
                        value={primarySelected.color || '#0F172A'}
                        onChange={(e) => updateSelectedProp({ color: e.target.value })}
                        className="w-5 h-5 rounded border border-slate-500 bg-transparent cursor-pointer"
                      />
                    </label>
                    <button
                      type="button"
                      title="Pilih apakah teks tampil polos tanpa kotak atau memakai kotak/bingkai"
                      onClick={() => {
                        const isCurrentlyBoxless =
                          (!primarySelected.backgroundColor || primarySelected.backgroundColor === 'transparent') &&
                          !(primarySelected.borderWidthPx && primarySelected.borderWidthPx > 0) &&
                          !primarySelected.shadowEnabled;
                        if (isCurrentlyBoxless) {
                          updateSelectedProp({
                            backgroundColor: '#FFFFFF',
                            borderWidthPx: 1,
                            borderColor: '#CBD5E1',
                            frameShape: 'rounded',
                            paddingMm: 3,
                          });
                        } else {
                          updateSelectedProp({
                            backgroundColor: 'transparent',
                            borderWidthPx: 0,
                            frameShape: 'rect',
                            shadowEnabled: false,
                            paddingMm: 0,
                          });
                        }
                      }}
                      className={`px-2 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                        (!primarySelected.backgroundColor || primarySelected.backgroundColor === 'transparent') &&
                        !(primarySelected.borderWidthPx && primarySelected.borderWidthPx > 0) &&
                        !primarySelected.shadowEnabled
                          ? 'bg-emerald-700 border-emerald-500 text-white'
                          : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {(!primarySelected.backgroundColor || primarySelected.backgroundColor === 'transparent') &&
                      !(primarySelected.borderWidthPx && primarySelected.borderWidthPx > 0) &&
                      !primarySelected.shadowEnabled
                        ? 'Tanpa Kotak'
                        : 'Pakai Kotak'}
                    </button>
                  </>
                )}

                {primarySelected.type === 'image' && !primarySelected.ornamentId && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        replaceTargetElIdRef.current = primarySelected.id;
                        replaceInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-blue-600 hover:bg-blue-500 rounded font-semibold cursor-pointer"
                    >
                      <Upload className="w-3 h-3" /> Ganti Gambar/Logo
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedProp({
                          objectFit: primarySelected.objectFit === 'contain' ? 'cover' : 'contain',
                        })
                      }
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded cursor-pointer"
                    >
                      {primarySelected.objectFit === 'contain' ? 'Mode: Logo Utuh' : 'Mode: Foto Penuh'}
                    </button>
                  </>
                )}

                {primarySelected.ornamentId && (
                  <label title="Warna Ornamen" className="inline-flex items-center gap-1 cursor-pointer px-1">
                    <span className="text-[10px] text-slate-300">Warna Ornamen</span>
                    <input
                      type="color"
                      value={primarySelected.color || '#1D4ED8'}
                      onChange={(e) => {
                        const nextColor = e.target.value;
                        updateSelectedProp({
                          color: nextColor,
                          imageUrl: buildOrnamentDataUrl(primarySelected.ornamentId!, nextColor),
                        });
                      }}
                      className="w-5 h-5 rounded border border-slate-500 cursor-pointer"
                    />
                  </label>
                )}

                {primarySelected.type !== 'image' &&
                  !(
                    primarySelected.type === 'text' &&
                    (!primarySelected.backgroundColor || primarySelected.backgroundColor === 'transparent') &&
                    !(primarySelected.borderWidthPx && primarySelected.borderWidthPx > 0) &&
                    !primarySelected.shadowEnabled
                  ) && (
                    <label title="Warna Latar Kotak" className="inline-flex items-center gap-1 cursor-pointer px-1">
                      <span className="text-[10px] text-slate-300">Latar</span>
                      <input
                        type="color"
                        value={
                          primarySelected.backgroundColor && primarySelected.backgroundColor !== 'transparent'
                            ? primarySelected.backgroundColor
                            : '#EFF6FF'
                        }
                        onChange={(e) => updateSelectedProp({ backgroundColor: e.target.value })}
                        className="w-5 h-5 rounded border border-slate-500 cursor-pointer"
                      />
                    </label>
                  )}

                {!(
                  primarySelected.type === 'text' &&
                  (!primarySelected.backgroundColor || primarySelected.backgroundColor === 'transparent') &&
                  !(primarySelected.borderWidthPx && primarySelected.borderWidthPx > 0) &&
                  !primarySelected.shadowEnabled
                ) && (
                  <select
                    title="Bentuk Frame Kotak"
                    value={primarySelected.frameShape || 'rect'}
                    onChange={(e) => updateSelectedProp({ frameShape: e.target.value as FrameShape })}
                    className="bg-slate-800 border border-slate-600 rounded px-1.5 py-1 text-[11px] text-white"
                  >
                    {FRAME_SHAPE_OPTIONS.map((fs) => (
                      <option key={fs.value} value={fs.value}>
                        {fs.label}
                      </option>
                    ))}
                  </select>
                )}

                <div className="ml-auto flex items-center gap-1">
                  <button
                    type="button"
                    title="Duplikasi"
                    onClick={handleDuplicateSelected}
                    className="p-1 hover:bg-slate-700 rounded cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Hapus"
                    onClick={handleDeleteSelected}
                    className="p-1 text-red-400 hover:bg-slate-700 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between w-full text-slate-300">
                <span className="font-mono-tabular">
                  Halaman {activePage.pageNumber}: <strong className="text-white">{activePage.title}</strong> · {widthMm}×{heightMm} mm
                  {activePage.locked ? ' · TERKUNCI' : ''}
                </span>
                <span className="text-[11px] text-slate-400">
                  Klik teks, gambar, atau ornamen di kanvas — alat edit muncul di bilah ini agar tidak menutupi halaman
                </span>
              </div>
            )}
          </div>

          <div
            className="flex-1 studio-desk-bg overflow-auto p-6 flex flex-col items-center relative"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedElementIds([]);
                setEditingTextId(null);
              }
            }}
          >
            <div className="flex items-start gap-2">
              {spreadMode && partnerSpreadPage && partnerSpreadPage.pageNumber < activePage.pageNumber && (
                <ReadOnlyCanvasPage page={partnerSpreadPage} widthMm={widthMm} heightMm={heightMm} scale={scale} onSelect={() => setSelectedPageId(partnerSpreadPage.id)} />
              )}

            {/* Main Interactive Page Canvas with Optional Ruler + Floating Direct Toolbar */}
            <div
              className="relative"
              onDragOver={(e) => {
                e.preventDefault();
                setIsCanvasDragOver(true);
              }}
              onDragLeave={() => setIsCanvasDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsCanvasDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file && file.type.startsWith('image/')) {
                  handleImportImageFile(file, importNeed);
                }
              }}
            >
              {/* Hidden file input for replacing selected image/logo directly */}
              <input
                ref={replaceInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f && replaceTargetElIdRef.current) {
                    const targetEl = activePage.elements.find((x) => x.id === replaceTargetElIdRef.current);
                    const need: ImportNeedMode = targetEl?.objectFit === 'contain' ? 'logo' : importNeed;
                    handleImportImageFile(f, need, replaceTargetElIdRef.current);
                  }
                  e.target.value = '';
                }}
              />

              {showRuler && (
                <div
                  className="h-4 bg-white border border-slate-300 mb-0.5 flex items-end text-[9px] font-mono-tabular text-slate-400 select-none overflow-hidden"
                  style={{ width: `${widthMm * scale}px` }}
                >
                  {Array.from({ length: Math.floor(widthMm / 20) + 1 }).map((_, idx) => (
                    <div
                      key={idx}
                      style={{ width: `${20 * scale}px` }}
                      className="shrink-0 border-l border-slate-300 pl-0.5"
                    >
                      {idx * 20}
                    </div>
                  ))}
                </div>
              )}

              <div
                className={`relative shadow-lg border overflow-hidden select-none transition-colors ${
                  isCanvasDragOver ? 'border-blue-600 ring-4 ring-blue-500/30' : 'border-slate-400'
                }`}
                style={{
                  width: `${widthMm * scale}px`,
                  height: `${heightMm * scale}px`,
                  backgroundColor: activePage.backgroundColor,
                  backgroundImage: showGrid
                    ? `linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)`
                    : undefined,
                  backgroundSize: showGrid ? `${10 * scale}px ${10 * scale}px` : undefined,
                }}
              >
                {/* Margin & Safe Area Guides */}
                {showGuides && (
                  <>
                    <div
                      className="pointer-events-none absolute border border-dashed border-blue-500/60"
                      style={{
                        left: `${project.pageSpec.marginLeftMm * scale}px`,
                        top: `${project.pageSpec.marginTopMm * scale}px`,
                        right: `${project.pageSpec.marginRightMm * scale}px`,
                        bottom: `${project.pageSpec.marginBottomMm * scale}px`,
                      }}
                    />
                    <div
                      className="pointer-events-none absolute border border-dotted border-emerald-600/50"
                      style={{
                        left: `${project.pageSpec.safeAreaMm * scale}px`,
                        top: `${project.pageSpec.safeAreaMm * scale}px`,
                        right: `${project.pageSpec.safeAreaMm * scale}px`,
                        bottom: `${project.pageSpec.safeAreaMm * scale}px`,
                      }}
                    />
                  </>
                )}

                {/* Render Canvas Elements */}
                {activePage.elements
                  .slice()
                  .sort((a, b) => a.zIndex - b.zIndex)
                  .map((el) => {
                    const isSelected = selectedElementIds.includes(el.id);
                    const isEditing = editingTextId === el.id;
                    const isBorderlessText =
                      el.type === 'text' &&
                      (!el.backgroundColor || el.backgroundColor === 'transparent') &&
                      !(el.borderWidthPx && el.borderWidthPx > 0) &&
                      !el.shadowEnabled &&
                      (!el.frameShape || el.frameShape === 'rect');
                    const resizeHandles: Array<{ dir: ResizeDir; cls: string }> = [
                      { dir: 'nw', cls: '-left-1.5 -top-1.5 cursor-nwse-resize' },
                      { dir: 'n', cls: 'left-1/2 -translate-x-1/2 -top-1.5 cursor-ns-resize' },
                      { dir: 'ne', cls: '-right-1.5 -top-1.5 cursor-nesw-resize' },
                      { dir: 'e', cls: '-right-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize' },
                      { dir: 'se', cls: '-right-1.5 -bottom-1.5 cursor-nwse-resize' },
                      { dir: 's', cls: 'left-1/2 -translate-x-1/2 -bottom-1.5 cursor-ns-resize' },
                      { dir: 'sw', cls: '-left-1.5 -bottom-1.5 cursor-nesw-resize' },
                      { dir: 'w', cls: '-left-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize' },
                    ];
                    return (
                      <div
                        key={el.id}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          if (editingTextId && editingTextId !== el.id) {
                            setEditingTextId(null);
                          }
                          if (e.shiftKey) {
                            setSelectedElementIds((prev) =>
                              prev.includes(el.id) ? prev.filter((id) => id !== el.id) : [...prev, el.id]
                            );
                          } else if (el.groupId) {
                            const groupIds = activePage.elements
                              .filter((g) => g.groupId === el.groupId)
                              .map((g) => g.id);
                            setSelectedElementIds(groupIds);
                          } else {
                            setSelectedElementIds([el.id]);
                          }

                          if (!activePage.locked && !el.locked && !isEditing) {
                            pushHistory(project.pages);
                            dragStateRef.current = {
                              mode: 'move',
                              elementId: el.id,
                              startX: e.clientX,
                              startY: e.clientY,
                              origXMm: el.xMm,
                              origYMm: el.yMm,
                              origWMm: el.widthMm,
                              origHMm: el.heightMm,
                            };
                          }
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (el.type === 'text' && !el.locked && !activePage.locked) {
                            setEditingTextId(el.id);
                          } else if (el.type === 'image' && !el.ornamentId && !el.locked && !activePage.locked) {
                            replaceTargetElIdRef.current = el.id;
                            replaceInputRef.current?.click();
                          }
                        }}
                        style={{
                          position: 'absolute',
                          left: `${el.xMm * scale}px`,
                          top: `${el.yMm * scale}px`,
                          width: `${el.widthMm * scale}px`,
                          height: `${el.heightMm * scale}px`,
                          transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                          zIndex: el.zIndex,
                          opacity: el.opacity,
                          backgroundColor: el.backgroundColor || 'transparent',
                          ...getElementFrameStyle(el),
                          outline: isSelected
                            ? isBorderlessText
                              ? '1px dashed rgba(37, 99, 235, 0.7)'
                              : '1.5px solid #2563EB'
                            : undefined,
                          outlineOffset: isSelected ? '1px' : undefined,
                          cursor: el.locked ? 'not-allowed' : isEditing ? 'text' : 'move',
                        }}
                      >
                        <div className="w-full h-full overflow-hidden" style={{ borderRadius: 'inherit' }}>
                          {el.type === 'text' &&
                            (isEditing ? (
                              <textarea
                                autoFocus
                                value={el.text || ''}
                                onChange={(e) => updateSelectedProp({ text: e.target.value })}
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') {
                                    setEditingTextId(null);
                                  }
                                }}
                                className="w-full h-full resize-none focus:outline-none"
                                style={{
                                  padding: `${(el.paddingMm ?? (isBorderlessText ? 0 : 1.5)) * scale}px`,
                                  backgroundColor:
                                    el.backgroundColor && el.backgroundColor !== 'transparent'
                                      ? el.backgroundColor
                                      : 'transparent',
                                  fontFamily: el.fontFamily,
                                  fontSize: `${(el.fontSizePt || 10.5) * 0.3528 * scale}px`,
                                  fontWeight: el.fontWeight,
                                  fontStyle: el.fontStyle,
                                  textAlign: el.textAlign,
                                  lineHeight: el.lineHeight || 1.5,
                                  letterSpacing: el.letterSpacingEm ? `${el.letterSpacingEm}em` : undefined,
                                  textTransform: el.textTransform || 'none',
                                  color: el.color || '#0F172A',
                                }}
                              />
                            ) : (
                              <div
                                className="w-full h-full overflow-hidden whitespace-pre-wrap"
                                style={{
                                  padding: `${(el.paddingMm ?? 1.5) * scale}px`,
                                  fontFamily: el.fontFamily,
                                  fontSize: `${(el.fontSizePt || 10.5) * 0.3528 * scale}px`,
                                  fontWeight: el.fontWeight,
                                  fontStyle: el.fontStyle,
                                  textAlign: el.textAlign,
                                  lineHeight: el.lineHeight || 1.5,
                                  letterSpacing: el.letterSpacingEm ? `${el.letterSpacingEm}em` : undefined,
                                  textTransform: el.textTransform || 'none',
                                  color: el.color || '#0F172A',
                                }}
                              >
                                {el.text}
                              </div>
                            ))}

                          {el.type === 'image' && el.imageUrl && (
                            <img
                              src={el.imageUrl}
                              alt=""
                              draggable={false}
                              className="w-full h-full pointer-events-none"
                              style={{ objectFit: el.objectFit || 'cover' }}
                            />
                          )}
                        </div>

                        {/* 8-Point Resize Handles (hidden while typing inside text box) */}
                        {isSelected &&
                          !isEditing &&
                          !el.locked &&
                          !activePage.locked &&
                          resizeHandles.map((rh) => (
                            <div
                              key={rh.dir}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                pushHistory(project.pages);
                                dragStateRef.current = {
                                  mode: 'resize',
                                  resizeDir: rh.dir,
                                  elementId: el.id,
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  origXMm: el.xMm,
                                  origYMm: el.yMm,
                                  origWMm: el.widthMm,
                                  origHMm: el.heightMm,
                                };
                              }}
                              className={`absolute w-2 h-2 bg-white border-2 border-blue-600 rounded-xs shadow-xs ${rh.cls}`}
                            />
                          ))}
                      </div>
                    );
                  })}

                {/* Automatic Running Header / Footer preview */}
                {activePage.pageNumber !== 1 && activePage.pageNumber !== sortedPages.length && (
                  <>
                    {project.pageSpec.headerText && (
                      <div
                        className="pointer-events-none absolute text-slate-400"
                        style={{
                          left: `${project.pageSpec.marginLeftMm * scale}px`,
                          top: `${6 * scale}px`,
                          fontSize: `${8 * 0.3528 * scale}px`,
                        }}
                      >
                        {project.pageSpec.headerText}
                      </div>
                    )}
                    {project.pageSpec.showPageNumbers && (
                      <div
                        className="pointer-events-none absolute text-slate-500 font-mono-tabular"
                        style={{
                          right: `${project.pageSpec.marginRightMm * scale}px`,
                          bottom: `${5 * scale}px`,
                          fontSize: `${8 * 0.3528 * scale}px`,
                        }}
                      >
                        {activePage.pageNumber}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {spreadMode && partnerSpreadPage && partnerSpreadPage.pageNumber > activePage.pageNumber && (
              <ReadOnlyCanvasPage page={partnerSpreadPage} widthMm={widthMm} heightMm={heightMm} scale={scale} onSelect={() => setSelectedPageId(partnerSpreadPage.id)} />
            )}
          </div>
          </div>
        </div>

        {/* RIGHT PROPERTIES PANEL */}
        <div className="col-span-3 border-l border-slate-200 bg-white overflow-y-auto p-4 space-y-5">
          <div className="space-y-3 pb-4 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-700" /> Properti Halaman
              </h3>
              <button
                onClick={() =>
                  onUpdateProject({
                    ...project,
                    pages: project.pages.map((p) =>
                      p.id === activePage.id ? { ...p, locked: !p.locked } : p
                    ),
                  })
                }
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
              >
                {activePage.locked ? <Lock className="w-3.5 h-3.5 text-amber-600" /> : <Unlock className="w-3.5 h-3.5" />}
                {activePage.locked ? 'Terkunci' : 'Kunci'}
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Judul Halaman</label>
              <input
                value={activePage.title}
                onChange={(e) =>
                  onUpdateProject({
                    ...project,
                    pages: project.pages.map((p) =>
                      p.id === activePage.id ? { ...p, title: e.target.value } : p
                    ),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5" /> Warna Latar Halaman
                </label>
                <input
                  type="color"
                  value={activePage.backgroundColor}
                  onChange={(e) => updateActivePage((p) => ({ ...p, backgroundColor: e.target.value }))}
                  className="w-8 h-6 border border-slate-300 rounded cursor-pointer"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PAGE_BACKGROUND_SWATCHES.map((sw) => (
                  <button
                    key={sw.color}
                    type="button"
                    title={sw.name}
                    onClick={() => updateActivePage((p) => ({ ...p, backgroundColor: sw.color }))}
                    className={`w-5 h-5 rounded border cursor-pointer ${
                      activePage.backgroundColor === sw.color
                        ? 'border-blue-700 ring-1 ring-blue-600'
                        : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: sw.color }}
                  />
                ))}
              </div>
            </div>
          </div>

          {primarySelected ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">
                  Properti Elemen ({primarySelected.ornamentId ? 'ORNAMEN' : primarySelected.type.toUpperCase()})
                </h3>
                <button
                  onClick={() => updateSelectedProp({ locked: !primarySelected.locked })}
                  className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  {primarySelected.locked ? <Lock className="w-3.5 h-3.5 text-amber-600" /> : <Unlock className="w-3.5 h-3.5" />}
                  {primarySelected.locked ? 'Terkunci' : 'Bebas'}
                </button>
              </div>

              {/* Coordinates in mm */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-500">X (mm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={Number(primarySelected.xMm.toFixed(1))}
                    onChange={(e) => updateSelectedProp({ xMm: Number(e.target.value) })}
                    className="w-full px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Y (mm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={Number(primarySelected.yMm.toFixed(1))}
                    onChange={(e) => updateSelectedProp({ yMm: Number(e.target.value) })}
                    className="w-full px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Lebar (mm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={Number(primarySelected.widthMm.toFixed(1))}
                    onChange={(e) => updateSelectedProp({ widthMm: Math.max(5, Number(e.target.value)) })}
                    className="w-full px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Tinggi (mm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={Number(primarySelected.heightMm.toFixed(1))}
                    onChange={(e) => updateSelectedProp({ heightMm: Math.max(5, Number(e.target.value)) })}
                    className="w-full px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 flex items-center gap-1">
                    <RotateCw className="w-3 h-3" /> Rotasi (°)
                  </label>
                  <input
                    type="number"
                    value={primarySelected.rotation}
                    onChange={(e) => updateSelectedProp({ rotation: Number(e.target.value) })}
                    className="w-full px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Opasitas</label>
                  <input
                    type="number"
                    min={0.1}
                    max={1}
                    step={0.1}
                    value={primarySelected.opacity}
                    onChange={(e) => updateSelectedProp({ opacity: Number(e.target.value) })}
                    className="w-full px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                  />
                </div>
              </div>

              {/* Text Properties */}
              {primarySelected.type === 'text' && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tipe Tampilan Teks</label>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            backgroundColor: 'transparent',
                            borderWidthPx: 0,
                            frameShape: 'rect',
                            shadowEnabled: false,
                            paddingMm: 0,
                          })
                        }
                        className={`px-2 py-1.5 rounded border font-semibold cursor-pointer ${
                          (!primarySelected.backgroundColor || primarySelected.backgroundColor === 'transparent') &&
                          !(primarySelected.borderWidthPx && primarySelected.borderWidthPx > 0) &&
                          !primarySelected.shadowEnabled
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Tanpa Kotak
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            backgroundColor:
                              primarySelected.backgroundColor && primarySelected.backgroundColor !== 'transparent'
                                ? primarySelected.backgroundColor
                                : '#FFFFFF',
                            borderWidthPx: primarySelected.borderWidthPx || 1,
                            borderColor: primarySelected.borderColor || '#CBD5E1',
                            frameShape: primarySelected.frameShape || 'rounded',
                            paddingMm: primarySelected.paddingMm || 3,
                          })
                        }
                        className={`px-2 py-1.5 rounded border font-semibold cursor-pointer ${
                          !(
                            (!primarySelected.backgroundColor || primarySelected.backgroundColor === 'transparent') &&
                            !(primarySelected.borderWidthPx && primarySelected.borderWidthPx > 0) &&
                            !primarySelected.shadowEnabled
                          )
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Pakai Kotak
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Isi Teks</label>
                    <textarea
                      rows={4}
                      value={primarySelected.text || ''}
                      onChange={(e) => updateSelectedProp({ text: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jenis Font Naskah</label>
                    <select
                      value={primarySelected.fontFamily || 'Plus Jakarta Sans'}
                      onChange={(e) =>
                        updateSelectedProp({
                          fontFamily: e.target.value as CanvasElement['fontFamily'],
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      {MAGAZINE_FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] text-slate-500">Besar Kecil Font (pt)</label>
                      <div className="flex items-center gap-1">
                        {[
                          { lbl: 'Judul', pt: 26 },
                          { lbl: 'Sub', pt: 15 },
                          { lbl: 'Isi', pt: 10.5 },
                          { lbl: 'Cap', pt: 8.5 },
                        ].map((preset) => (
                          <button
                            key={preset.lbl}
                            type="button"
                            onClick={() => updateSelectedProp({ fontSizePt: preset.pt })}
                            className="px-1.5 py-0.5 text-[10px] border border-slate-200 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            {preset.lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={72}
                      step={0.5}
                      value={primarySelected.fontSizePt || 10.5}
                      onChange={(e) => updateSelectedProp({ fontSizePt: Number(e.target.value) })}
                      className="w-full mb-1.5 accent-blue-700 cursor-pointer"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            fontSizePt: Math.max(6, Number(((primarySelected.fontSizePt || 10.5) - 1).toFixed(1))),
                          })
                        }
                        className="px-2.5 py-1 text-xs font-bold border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                      >
                        A-
                      </button>
                      <input
                        type="number"
                        step="0.5"
                        min={6}
                        max={72}
                        value={primarySelected.fontSizePt || 10.5}
                        onChange={(e) => updateSelectedProp({ fontSizePt: Number(e.target.value) })}
                        className="flex-1 px-2 py-1 text-xs border border-slate-300 rounded font-mono-tabular text-center"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            fontSizePt: Math.min(72, Number(((primarySelected.fontSizePt || 10.5) + 1).toFixed(1))),
                          })
                        }
                        className="px-2.5 py-1 text-xs font-bold border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                      >
                        A+
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500">Spasi Baris</label>
                      <input
                        type="number"
                        step="0.1"
                        min={1}
                        max={3}
                        value={primarySelected.lineHeight || 1.5}
                        onChange={(e) => updateSelectedProp({ lineHeight: Number(e.target.value) })}
                        className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500">Spasi Huruf (em)</label>
                      <input
                        type="number"
                        step="0.02"
                        min={-0.05}
                        max={0.4}
                        value={primarySelected.letterSpacingEm || 0}
                        onChange={(e) => updateSelectedProp({ letterSpacingEm: Number(e.target.value) })}
                        className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() =>
                          updateSelectedProp({
                            fontWeight: primarySelected.fontWeight === '700' ? '400' : '700',
                          })
                        }
                        className={`px-2 py-1 text-xs font-bold border rounded cursor-pointer ${
                          primarySelected.fontWeight === '700' ? 'bg-slate-900 text-white' : 'bg-white'
                        }`}
                      >
                        B
                      </button>
                      <button
                        onClick={() =>
                          updateSelectedProp({
                            fontStyle: primarySelected.fontStyle === 'italic' ? 'normal' : 'italic',
                          })
                        }
                        className={`px-2 py-1 text-xs italic border rounded cursor-pointer ${
                          primarySelected.fontStyle === 'italic' ? 'bg-slate-900 text-white' : 'bg-white'
                        }`}
                      >
                        I
                      </button>
                      <button
                        title="Huruf Kapital Semua"
                        onClick={() =>
                          updateSelectedProp({
                            textTransform: primarySelected.textTransform === 'uppercase' ? 'none' : 'uppercase',
                          })
                        }
                        className={`px-2 py-1 text-xs font-semibold border rounded cursor-pointer ${
                          primarySelected.textTransform === 'uppercase' ? 'bg-slate-900 text-white' : 'bg-white'
                        }`}
                      >
                        AA
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateSelectedProp({ textAlign: 'left' })} className="p-1 border rounded cursor-pointer">
                        <AlignLeft className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => updateSelectedProp({ textAlign: 'center' })} className="p-1 border rounded cursor-pointer">
                        <AlignCenter className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => updateSelectedProp({ textAlign: 'right' })} className="p-1 border rounded cursor-pointer">
                        <AlignRight className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => updateSelectedProp({ textAlign: 'justify' })} title="Rata Kiri-Kanan" className="p-1 border rounded cursor-pointer">
                        <AlignJustify className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Warna Teks</span>
                    <input
                      type="color"
                      value={primarySelected.color || '#0F172A'}
                      onChange={(e) => updateSelectedProp({ color: e.target.value })}
                      className="w-8 h-6 border border-slate-300 rounded cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {/* Ornament Color Picker */}
              {primarySelected.ornamentId && (
                <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100">
                  <span className="font-semibold text-slate-700">Warna Ornamen / Ikon</span>
                  <input
                    type="color"
                    value={primarySelected.color || '#1D4ED8'}
                    onChange={(e) => {
                      const nextColor = e.target.value;
                      updateSelectedProp({
                        color: nextColor,
                        imageUrl: buildOrnamentDataUrl(primarySelected.ornamentId!, nextColor),
                      });
                    }}
                    className="w-8 h-6 border border-slate-300 rounded cursor-pointer"
                  />
                </div>
              )}

              {/* Image Properties */}
              {primarySelected.type === 'image' && !primarySelected.ornamentId && (
                <div className="space-y-3 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Penyesuaian Gambar</label>
                    <select
                      value={primarySelected.objectFit || 'cover'}
                      onChange={(e) => updateSelectedProp({ objectFit: e.target.value as 'cover' | 'contain' })}
                      className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white"
                    >
                      <option value="cover">Cover (Penuh Kotak)</option>
                      <option value="contain">Contain (Utuh Tanpa Terpotong)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Frame Shape & Border Controls (hidden when borderless text mode is active) */}
              {primarySelected.type === 'text' &&
              (!primarySelected.backgroundColor || primarySelected.backgroundColor === 'transparent') &&
              !(primarySelected.borderWidthPx && primarySelected.borderWidthPx > 0) &&
              !primarySelected.shadowEnabled ? (
                <div className="p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-lg text-[11px] text-emerald-900">
                  Teks ini dalam mode <strong>Tanpa Kotak</strong> (polos langsung di halaman). Klik{' '}
                  <strong>Pakai Kotak</strong> di atas jika ingin menambahkan latar atau bingkai.
                </div>
              ) : (
                <div className="space-y-2.5 pt-3 border-t border-slate-100 text-xs">
                  <p className="text-[11px] font-bold text-slate-800">Bentuk Frame & Bingkai</p>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Bentuk Frame</label>
                    <select
                      value={primarySelected.frameShape || 'rect'}
                      onChange={(e) => updateSelectedProp({ frameShape: e.target.value as FrameShape })}
                      className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white"
                    >
                      {FRAME_SHAPE_OPTIONS.map((fs) => (
                        <option key={fs.value} value={fs.value}>
                          {fs.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500">Tebal Garis (px)</label>
                      <input
                        type="number"
                        min={0}
                        max={16}
                        value={primarySelected.borderWidthPx || 0}
                        onChange={(e) => updateSelectedProp({ borderWidthPx: Number(e.target.value) })}
                        className="w-full px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500">Gaya Garis</label>
                      <select
                        value={primarySelected.borderStyle || 'solid'}
                        onChange={(e) =>
                          updateSelectedProp({
                            borderStyle: e.target.value as CanvasElement['borderStyle'],
                          })
                        }
                        className="w-full px-2 py-1 border border-slate-300 rounded bg-white"
                      >
                        <option value="solid">Solid (Lurus)</option>
                        <option value="dashed">Putus-putus</option>
                        <option value="dotted">Titik-titik</option>
                        <option value="double">Garis Ganda</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Warna Bingkai</span>
                    <input
                      type="color"
                      value={primarySelected.borderColor || '#1D4ED8'}
                      onChange={(e) => updateSelectedProp({ borderColor: e.target.value })}
                      className="w-8 h-6 border border-slate-300 rounded cursor-pointer"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(primarySelected.shadowEnabled)}
                      onChange={(e) => updateSelectedProp({ shadowEnabled: e.target.checked })}
                    />
                    Tambahkan bayangan lembut pada frame
                  </label>
                </div>
              )}

              {/* Background fill & 1-click Box Style Presets */}
              {primarySelected.type !== 'image' &&
                !(
                  primarySelected.type === 'text' &&
                  (!primarySelected.backgroundColor || primarySelected.backgroundColor === 'transparent') &&
                  !(primarySelected.borderWidthPx && primarySelected.borderWidthPx > 0) &&
                  !primarySelected.shadowEnabled
                ) && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Gaya Kotak Cepat (1-Klik)</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            backgroundColor: 'transparent',
                            borderWidthPx: 0,
                            frameShape: 'rect',
                            shadowEnabled: false,
                          })
                        }
                        className="px-2 py-1 text-[11px] border border-slate-200 hover:bg-slate-50 rounded cursor-pointer"
                      >
                        Polos Transparan
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            backgroundColor: '#FFFFFF',
                            borderWidthPx: 1,
                            borderColor: '#CBD5E1',
                            frameShape: 'rounded',
                            shadowEnabled: true,
                            paddingMm: 4,
                          })
                        }
                        className="px-2 py-1 text-[11px] border border-slate-200 hover:bg-slate-50 rounded cursor-pointer"
                      >
                        Kartu Putih
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            backgroundColor: '#EFF6FF',
                            borderWidthPx: 2,
                            borderColor: '#1D4ED8',
                            frameShape: 'rounded',
                            color: '#1E3A8A',
                            paddingMm: 4,
                          })
                        }
                        className="px-2 py-1 text-[11px] bg-blue-50 text-blue-900 border border-blue-200 rounded cursor-pointer"
                      >
                        Sorot Biru
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedProp({
                            backgroundColor: '#FEFCE8',
                            borderWidthPx: 2,
                            borderColor: '#D97706',
                            frameShape: 'double-frame',
                            color: '#0F172A',
                            paddingMm: 4,
                          })
                        }
                        className="px-2 py-1 text-[11px] bg-amber-50 text-amber-900 border border-amber-200 rounded cursor-pointer"
                      >
                        Bingkai Kutipan
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Warna Latar Kotak</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateSelectedProp({ backgroundColor: 'transparent' })}
                        className="text-[11px] text-slate-500 underline cursor-pointer"
                      >
                        Transparan
                      </button>
                      <input
                        type="color"
                        value={
                          primarySelected.backgroundColor && primarySelected.backgroundColor !== 'transparent'
                            ? primarySelected.backgroundColor
                            : '#EFF6FF'
                        }
                        onChange={(e) => updateSelectedProp({ backgroundColor: e.target.value })}
                        className="w-8 h-6 border border-slate-300 rounded cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PAGE_BACKGROUND_SWATCHES.slice(0, 6).map((sw) => (
                      <button
                        key={sw.color}
                        type="button"
                        title={sw.name}
                        onClick={() => updateSelectedProp({ backgroundColor: sw.color })}
                        className="w-5 h-5 rounded border border-slate-300 cursor-pointer"
                        style={{ backgroundColor: sw.color }}
                      />
                    ))}
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500">
                      Jarak Teks ke Tepi Kotak (Padding): {primarySelected.paddingMm ?? 1.5} mm
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={primarySelected.paddingMm ?? 1.5}
                      onChange={(e) => updateSelectedProp({ paddingMm: Number(e.target.value) })}
                      className="w-full accent-blue-700 cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-slate-500 space-y-2 pt-2">
              <p className="font-semibold text-slate-700">Petunjuk Editor Visual</p>
              <p>• Klik elemen untuk memunculkan toolbar edit langsung di atas kotak.</p>
              <p>• Tarik 8 titik tepi/sudut untuk mengubah lebar/tinggi kotak dengan bebas (tahan Shift untuk proporsional).</p>
              <p>• Klik ganda kotak teks untuk mengetik langsung di kanvas, tekan Esc saat selesai.</p>
              <p>• Tarik file foto/logo dari komputer langsung ke kanvas atau gunakan tombol panah keyboard untuk geser halus.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ReadOnlyCanvasPage: React.FC<{
  page: MagazinePage;
  widthMm: number;
  heightMm: number;
  scale: number;
  onSelect: () => void;
}> = ({ page, widthMm, heightMm, scale, onSelect }) => (
  <div
    onClick={onSelect}
    title={`Klik untuk mengedit Halaman ${page.pageNumber}`}
    className="relative shadow border border-slate-300 opacity-85 hover:opacity-100 cursor-pointer overflow-hidden shrink-0"
    style={{
      width: `${widthMm * scale}px`,
      height: `${heightMm * scale}px`,
      backgroundColor: page.backgroundColor,
    }}
  >
    {page.elements
      .slice()
      .sort((a, b) => a.zIndex - b.zIndex)
      .map((el) => (
        <div
          key={el.id}
          style={{
            position: 'absolute',
            left: `${el.xMm * scale}px`,
            top: `${el.yMm * scale}px`,
            width: `${el.widthMm * scale}px`,
            height: `${el.heightMm * scale}px`,
            transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
            zIndex: el.zIndex,
            opacity: el.opacity,
            backgroundColor: el.backgroundColor || 'transparent',
            ...getElementFrameStyle(el),
            color: el.color,
            fontFamily: el.fontFamily,
            fontSize: el.fontSizePt ? `${el.fontSizePt * 0.3528 * scale}px` : undefined,
            fontWeight: el.fontWeight,
            fontStyle: el.fontStyle,
            lineHeight: el.lineHeight,
            letterSpacing: el.letterSpacingEm ? `${el.letterSpacingEm}em` : undefined,
            textTransform: el.textTransform || 'none',
            textAlign: el.textAlign,
            padding: el.type === 'text' ? `${(el.paddingMm ?? 1.5) * scale}px` : undefined,
            whiteSpace: 'pre-wrap',
            overflow: 'hidden',
          }}
        >
          {el.type === 'text' ? el.text : null}
          {el.type === 'image' && el.imageUrl ? (
            <img
              src={el.imageUrl}
              alt=""
              className="w-full h-full"
              style={{ objectFit: el.objectFit || 'cover' }}
            />
          ) : null}
        </div>
      ))}
  </div>
);
