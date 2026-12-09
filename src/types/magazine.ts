export type PaperSize = 'A4' | 'A5' | 'B5' | 'Letter' | 'Custom';
export type Orientation = 'portrait' | 'landscape';
export type ProjectStatus = 'Perencanaan' | 'Dalam Proses' | 'Proofing' | 'Siap Cetak' | 'Selesai' | 'Diarsipkan';
export type WorkflowStatus = 'Belum dimulai' | 'Sedang dikerjakan' | 'Perlu revisi' | 'Menunggu persetujuan' | 'Selesai';
export type WritingStyle = 'Formal' | 'Jurnalistik' | 'Populer' | 'Edukatif' | 'Inspiratif' | 'Ceria' | 'Ramah anak' | 'Sastra';

export type MediaCategory =
  | 'Foto kegiatan'
  | 'Foto guru'
  | 'Foto peserta didik'
  | 'Logo sekolah'
  | 'Ilustrasi'
  | 'Gambar karya anak'
  | 'Background'
  | 'Ornamen'
  | 'Ikon'
  | 'Dokumentasi sekolah';

export type DesignTemplateId =
  | 'modern-minimalis'
  | 'premium-editorial'
  | 'colorful-kids'
  | 'elegant-education'
  | 'islamic-magazine'
  | 'nature-magazine'
  | 'creative-school'
  | 'professional-magazine';

export type LayoutPresetId =
  | 'cover'
  | 'daftar-isi'
  | 'artikel-1-kolom'
  | 'artikel-2-kolom'
  | 'artikel-3-kolom'
  | 'foto-full-page'
  | 'foto-dan-artikel'
  | 'galeri-foto'
  | 'wawancara'
  | 'infografis'
  | 'timeline'
  | 'karya-anak'
  | 'prestasi';

export interface PageSpec {
  paperSize: PaperSize;
  customWidthMm: number;
  customHeightMm: number;
  orientation: Orientation;
  marginTopMm: number;
  marginBottomMm: number;
  marginLeftMm: number;
  marginRightMm: number;
  bleedMm: number;
  safeAreaMm: number;
  showPageNumbers: boolean;
  headerText: string;
  footerText: string;
}

export type ElementType = 'text' | 'image' | 'shape';
export type FrameShape =
  | 'rect'
  | 'rounded'
  | 'pill'
  | 'circle'
  | 'arch'
  | 'bevel'
  | 'double-frame'
  | 'octagon';

export type MagazineFontFamily =
  | 'Plus Jakarta Sans'
  | 'Playfair Display'
  | 'Lora'
  | 'JetBrains Mono'
  | 'Merriweather'
  | 'Cormorant Garamond'
  | 'Oswald'
  | 'Nunito'
  | 'Poppins';

export interface CanvasElement {
  id: string;
  type: ElementType;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotation: number;
  zIndex: number;
  locked: boolean;
  groupId?: string;
  opacity: number;
  // Text properties
  text?: string;
  fontFamily?: MagazineFontFamily;
  fontSizePt?: number;
  fontWeight?: '400' | '600' | '700';
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  lineHeight?: number;
  letterSpacingEm?: number;
  textTransform?: 'none' | 'uppercase';
  color?: string;
  backgroundColor?: string;
  // Frame & Border properties
  frameShape?: FrameShape;
  borderStyle?: 'solid' | 'dashed' | 'dotted' | 'double';
  borderColor?: string;
  borderWidthPx?: number;
  borderRadiusPx?: number;
  shadowEnabled?: boolean;
  paddingMm?: number;
  // Image & Ornament properties
  mediaId?: string;
  ornamentId?: string;
  imageUrl?: string;
  objectFit?: 'cover' | 'contain';
  // Shape properties
  shapeKind?: 'rect' | 'line' | 'circle';
}

export interface MagazinePage {
  id: string;
  projectId: string;
  pageNumber: number;
  title: string;
  sectionId?: string;
  locked: boolean;
  backgroundColor: string;
  elements: CanvasElement[];
  updatedAt: string;
}

export interface RubricSection {
  id: string;
  projectId: string;
  order: number;
  category: string;
  title: string;
  pageCount: number;
  description: string;
  targetMaterial: string;
  linkedArticleIds: string[];
}

export interface ArticleItem {
  id: string;
  projectId: string;
  sectionId?: string;
  title: string;
  subtitle: string;
  author: string;
  style: WritingStyle;
  content: string;
  wordCount: number;
  status: 'Draf' | 'Revisi' | 'Final';
  editorialNote?: string;
  updatedAt: string;
}

export interface MediaItem {
  id: string;
  projectId: string;
  name: string;
  category: MediaCategory;
  folder: string;
  caption: string;
  photographer: string;
  dataUrl: string;
  widthPx: number;
  heightPx: number;
  sizeBytes: number;
  driveFileId?: string;
  createdAt: string;
}

export interface WorkflowStage {
  id: string;
  stepNumber: number;
  name: string;
  status: WorkflowStatus;
  progress: number;
  targetDate: string;
  notes: string;
  linkedFile: string;
  checklist: { id: string; label: string; done: boolean }[];
}

export interface ProofingCheckItem {
  id: string;
  category: string;
  label: string;
  passed: boolean;
  note: string;
}

export interface PrintCostConfig {
  copies: number;
  interiorPaper: string;
  coverPaper: string;
  interiorPricePerPage: number;
  coverPricePerCopy: number;
  bindingType: 'Jilid Kawat (Saddle Stitch)' | 'Lem Panas (Perfect Binding)' | 'Spiral';
  bindingCostPerCopy: number;
  finishingCost: number;
  extraCost: number;
  actualTotalCost: number;
  printerVendor: string;
}

export interface PrintSpecConfig {
  colorMode: 'CMYK Simulasi' | 'RGB';
  targetDpi: number;
  includeCropMarks: boolean;
  includeBleed: boolean;
  includeSafeAreaOverlay: boolean;
  coverSeparate: boolean;
  handleBlankPages: 'Pertahankan' | 'Tandai Catatan Kosong';
  bindingDirection: 'Kiri ke Kanan (LTR)' | 'Kanan ke Kiri (RTL)';
  finalLocked: boolean;
}

export interface RevisionEntry {
  id: string;
  timestamp: string;
  module: string;
  summary: string;
}

export interface DriveFoldersMap {
  rootId?: string;
  yearId?: string;
  editionId?: string;
  subfolders?: Record<string, string>;
}

export interface MagazineProject {
  id: string;
  magazineName: string;
  schoolName: string;
  schoolLogoDataUrl: string;
  schoolAddress: string;
  educationLevel: 'PAUD/TK' | 'SD/MI' | 'SMP/MTs' | 'SMA/SMK/MA' | 'Pesantren/Umum';
  academicYear: string;
  editionNumber: string;
  publishMonth: string;
  mainTheme: string;
  tagline: string;
  picName: string;
  editorialTeam: string;
  startDate: string;
  targetDate: string;
  status: ProjectStatus;
  designTemplate: DesignTemplateId;
  pageSpec: PageSpec;
  sections: RubricSection[];
  pages: MagazinePage[];
  articles: ArticleItem[];
  media: MediaItem[];
  workflow: WorkflowStage[];
  proofingChecklist: ProofingCheckItem[];
  proofingApproved: boolean;
  proofingApprovalNote: string;
  printSpec: PrintSpecConfig;
  costConfig: PrintCostConfig;
  revisions: RevisionEntry[];
  driveFolders?: DriveFoldersMap;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudioSettings {
  gasWebAppUrl: string;
  spreadsheetId: string;
  driveRootFolderName: string;
  autosaveEnabled: boolean;
  autosaveIntervalSec: number;
  defaultPaperSize: PaperSize;
  defaultUnit: 'mm';
  userDisplayName: string;
}

export type StudioView =
  | 'dashboard'
  | 'projects'
  | 'pages'
  | 'rubrics'
  | 'ai-writer'
  | 'media'
  | 'editor'
  | 'preview'
  | 'workflow'
  | 'prepress'
  | 'proofing'
  | 'costs'
  | 'archive'
  | 'deployment'
  | 'settings';
