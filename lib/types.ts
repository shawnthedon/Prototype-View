// SmartView Pro — Building Visualisation Studio
// Core domain types (Spec §3, §5, §6, §7, §11). No demo or simulated data.

export type ViewType = "front" | "rear" | "left" | "right" | "corner" | "detail" | "aerial";

export type PhotoStatus = "uploaded" | "validated" | "prepared" | "ready" | "failed";

export type DesignStatus = "queued" | "generating" | "completed" | "failed";

export type ProviderType = "cloudflare" | "gemini" | "magic-hour" | "runware" | "cloudinary";

export type HealthStatus = "unknown" | "healthy" | "degraded" | "down";

export interface Project {
  id: string;
  name: string;
  client: string;
  address: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Building {
  id: string;
  projectId: string;
  number: number;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface BuildingPhoto {
  id: string;
  buildingId: string;
  projectId: string;
  view: ViewType;
  label: string;
  /** Original photograph — preserved unchanged (Spec §6.1) */
  originalDataUrl: string;
  originalName: string;
  originalSizeBytes: number;
  originalWidth: number;
  originalHeight: number;
  /** Generation copy — max 300×300, compressed (Spec §6.2) */
  generationDataUrl: string | null;
  generationWidth: number | null;
  generationHeight: number | null;
  generationPayloadBytes: number | null;
  rotation: number;
  status: PhotoStatus;
  createdAt: string;
}

export interface ColourPalette {
  main: string;
  secondary: string;
  accent: string;
  trim: string;
  plinth: string;
}

export interface Design {
  id: string;
  buildingId: string;
  projectId: string;
  photoId: string;
  number: number;
  name: string;
  styleCategory: string;
  customInstructions: string;
  palette: ColourPalette;
  coating: string;
  finish: string;
  provider: string;
  model: string;
  status: DesignStatus;
  /** Generated visualisation (Spec §6.3) */
  imageDataUrl: string | null;
  prompt: string;
  error: string | null;
  isFavourite: boolean;
  isSelected: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface Surface {
  id: string;
  buildingId: string;
  projectId: string;
  name: string;
  /** Area in m² where measured/calculated */
  area: number | null;
  substrate: string;
  coating: string;
  colour: string;
  finish: string;
  coats: number;
  primerRequired: boolean;
  coverageRate: number; // m² per litre
  confidence: "high" | "medium" | "low";
  provenance: string;
  createdAt: string;
}

export interface ProviderConfig {
  id: string;
  name: string;
  type: ProviderType;
  model: string;
  /** Non-secret account identifier. API tokens live only in server environment variables. */
  accountId: string;
  enabled: boolean;
  isPrimary: boolean;
  priority: number;
  health: HealthStatus;
  lastTestedAt: string | null;
  lastError: string | null;
  usageNote: string;
}

export interface DiagnosticLog {
  id: string;
  projectId: string | null;
  buildingId: string | null;
  jobId: string;
  requestId: string;
  provider: string;
  model: string;
  status: string;
  sourceWidth: number | null;
  sourceHeight: number | null;
  generationWidth: number | null;
  generationHeight: number | null;
  payloadBytes: number | null;
  durationMs: number | null;
  httpStatus: number | null;
  errorCode: string | null;
  retryable: boolean | null;
  message: string;
  createdAt: string;
}

// ---- Digital catalogue -------------------------------------------------

export type TemplateId = "classic" | "minimal" | "corporate" | "bold" | "premium";

export type BorderStyle = "none" | "thin" | "double" | "rounded" | "corner" | "thick";

export type PageLayout = "single" | "two-up" | "grid-2x2";

export type PageOrientation = "portrait" | "landscape";

export type HeaderStyle = "band" | "line" | "minimal";

export interface CatalogueCompany {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  registration: string;
}

export interface CatalogueTheme {
  primary: string;
  accent: string;
  text: string;
  background: string;
  borderColour: string;
}

export interface CataloguePage {
  id: string;
  title: string;
  /** Design IDs placed on this page, in order */
  designIds: string[];
}

export interface Catalogue {
  id: string;
  name: string;
  templateId: TemplateId;
  company: CatalogueCompany;
  logoDataUrl: string | null;
  headerText: string;
  footerText: string;
  showPageNumbers: boolean;
  headerStyle: HeaderStyle;
  borderStyle: BorderStyle;
  layout: PageLayout;
  orientation: PageOrientation;
  theme: CatalogueTheme;
  pages: CataloguePage[];
  createdAt: string;
  updatedAt: string;
}

export interface StudioState {
  projects: Project[];
  buildings: Building[];
  photos: BuildingPhoto[];
  designs: Design[];
  surfaces: Surface[];
  catalogues: Catalogue[];
  providers: ProviderConfig[];
  diagnostics: DiagnosticLog[];
  selectedProjectId: string | null;
  selectedBuildingId: string | null;
  selectedPhotoId: string | null;
  selectedCatalogueId: string | null;
  theme: "light" | "dark";
}

export const VIEW_LABELS: Record<ViewType, string> = {
  front: "Front elevation",
  rear: "Rear elevation",
  left: "Left elevation",
  right: "Right elevation",
  corner: "Corner perspective",
  detail: "Architectural detail",
  aerial: "Aerial / roof",
};

export const STYLE_CATEGORIES = [
  "Modern minimalist",
  "Contemporary luxury",
  "Premium commercial",
  "Corporate architectural",
  "Classic architectural",
  "Modern tropical",
  "Warm neutral",
  "Bold contemporary",
  "Premium residential",
  "Industrial modern",
  "Decorative architectural",
  "Custom client design",
] as const;

export const COATINGS = [
  "Premium exterior emulsion",
  "Textured exterior coating",
  "Elastomeric waterproof coating",
  "Mineral / cementitious paint",
  "Acrylic exterior paint",
  "Silicone-based exterior paint",
  "Decorative stucco finish",
  "Custom coating",
];

export const FINISHES = ["Matte", "Satin", "Semi-gloss", "Gloss", "Textured", "Sand-textured", "Smooth"];

export const SURFACE_PRESETS = [
  "Main façade",
  "Side walls",
  "Rear elevation",
  "Columns",
  "Window surrounds",
  "Door surrounds",
  "Balconies",
  "Decorative bands",
  "Roof parapets",
  "Plinths",
];

export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const nowIso = () => new Date().toISOString();
