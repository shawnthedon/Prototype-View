// Demo seed data — draws sample building photographs on canvas so the
// Studio works immediately without real uploads (Spec §3B).

import type { StudioState, BuildingPhoto, Surface, ProviderConfig } from "./types";
import { uid, nowIso } from "./types";
import { prepareGenerationImage } from "./imagePrep";

function drawBuildingScene(opts: {
  width: number;
  height: number;
  sky: [string, string];
  wall: string;
  roof: string;
  floors: number;
  bays: number;
  seed: number;
}): string {
  const { width, height, sky, wall, roof, floors, bays, seed } = opts;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, sky[0]);
  skyGrad.addColorStop(1, sky[1]);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Sun
  ctx.fillStyle = "rgba(255,244,200,0.9)";
  ctx.beginPath();
  ctx.arc(width * (0.18 + (seed % 3) * 0.12), height * 0.16, width * 0.045, 0, Math.PI * 2);
  ctx.fill();

  // Clouds
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 3; i++) {
    const cx = width * (0.25 + i * 0.28 + (seed % 2) * 0.05);
    const cy = height * (0.12 + (i % 2) * 0.06);
    ctx.beginPath();
    ctx.ellipse(cx, cy, width * 0.09, height * 0.03, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + width * 0.06, cy + height * 0.012, width * 0.06, height * 0.022, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground
  ctx.fillStyle = "#8a9a5b";
  ctx.fillRect(0, height * 0.82, width, height * 0.18);
  ctx.fillStyle = "#7a8a4f";
  ctx.fillRect(0, height * 0.82, width, height * 0.02);

  // Building body
  const bx = width * 0.22;
  const bw = width * 0.56;
  const by = height * 0.82 - (height * 0.52 * floors) / 2;
  const bh = height * 0.52 * (floors / 2);
  ctx.fillStyle = wall;
  ctx.fillRect(bx, by, bw, bh);

  // Roof parapet
  ctx.fillStyle = roof;
  ctx.fillRect(bx - bw * 0.03, by - bh * 0.05, bw * 1.06, bh * 0.06);

  // Windows grid
  const winW = bw / (bays + 1) * 0.42;
  const winH = bh / (floors + 1) * 0.42;
  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < bays; b++) {
      const wx = bx + bw * ((b + 0.5) / bays) - winW / 2;
      const wy = by + bh * ((f + 0.5) / floors) - winH / 2;
      ctx.fillStyle = "#2b3a4a";
      ctx.fillRect(wx, wy, winW, winH);
      ctx.fillStyle = "rgba(180,220,255,0.55)";
      ctx.fillRect(wx + winW * 0.08, wy + winH * 0.08, winW * 0.4, winH * 0.35);
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wx, wy, winW, winH);
    }
  }

  // Door
  ctx.fillStyle = "#3a2e22";
  ctx.fillRect(bx + bw / 2 - winW * 0.5, by + bh - bh * 0.16, winW, bh * 0.16);

  // Trees
  ctx.fillStyle = "#4a6b3a";
  ctx.beginPath();
  ctx.arc(width * 0.12, height * 0.78, width * 0.05, 0, Math.PI * 2);
  ctx.arc(width * 0.88, height * 0.76, width * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5a4632";
  ctx.fillRect(width * 0.115, height * 0.78, width * 0.012, height * 0.06);
  ctx.fillRect(width * 0.875, height * 0.76, width * 0.012, height * 0.08);

  // Path
  ctx.fillStyle = "#c9b896";
  ctx.fillRect(bx + bw / 2 - width * 0.03, height * 0.82, width * 0.06, height * 0.18);

  return canvas.toDataURL("image/jpeg", 0.9);
}

export async function buildSeedState(): Promise<StudioState> {
  const projectId = uid();
  const building1Id = uid();
  const building2Id = uid();
  const createdAt = nowIso();

  const scenes = [
    {
      id: uid(),
      buildingId: building1Id,
      projectId,
      view: "front" as const,
      label: "Front elevation — main block",
      originalDataUrl: drawBuildingScene({
        width: 1200, height: 900,
        sky: ["#7ec8f7", "#dceefb"], wall: "#d8cfc0", roof: "#6b4a3a",
        floors: 3, bays: 4, seed: 1,
      }),
      originalName: "sector4-front.jpg",
    },
    {
      id: uid(),
      buildingId: building1Id,
      projectId,
      view: "corner" as const,
      label: "Corner perspective",
      originalDataUrl: drawBuildingScene({
        width: 1200, height: 900,
        sky: ["#8fd0f5", "#e8f4fc"], wall: "#cfc4b2", roof: "#5a3f33",
        floors: 3, bays: 3, seed: 2,
      }),
      originalName: "sector4-corner.jpg",
    },
    {
      id: uid(),
      buildingId: building2Id,
      projectId,
      view: "front" as const,
      label: "Front elevation — rear structure",
      originalDataUrl: drawBuildingScene({
        width: 1200, height: 900,
        sky: ["#a8d8f0", "#f0f8ff"], wall: "#e0d8c8", roof: "#7a5a44",
        floors: 2, bays: 3, seed: 3,
      }),
      originalName: "rear-structure-front.jpg",
    },
  ];

  const photos: BuildingPhoto[] = [];
  for (const s of scenes) {
    const gen = await prepareGenerationImage(s.originalDataUrl);
    photos.push({
      id: s.id,
      buildingId: s.buildingId,
      projectId: s.projectId,
      view: s.view,
      label: s.label,
      originalDataUrl: s.originalDataUrl,
      originalName: s.originalName,
      originalSizeBytes: Math.round(s.originalDataUrl.length * 0.75),
      originalWidth: 1200,
      originalHeight: 900,
      generationDataUrl: gen.dataUrl,
      generationWidth: gen.width,
      generationHeight: gen.height,
      generationPayloadBytes: gen.payloadBytes,
      rotation: 0,
      status: "ready",
      createdAt,
    });
  }

  const surfaces: Surface[] = [
    { id: uid(), buildingId: building1Id, projectId, name: "Main façade", area: 420, substrate: "Sandcrete block", coating: "Premium exterior emulsion", colour: "#D8CFC0", finish: "Satin", coats: 2, primerRequired: true, coverageRate: 12, confidence: "medium", provenance: "Estimated from photo proportions", createdAt },
    { id: uid(), buildingId: building1Id, projectId, name: "Columns", area: 65, substrate: "Concrete", coating: "Premium exterior emulsion", colour: "#FFFFFF", finish: "Gloss", coats: 2, primerRequired: true, coverageRate: 12, confidence: "medium", provenance: "Estimated from photo proportions", createdAt },
    { id: uid(), buildingId: building1Id, projectId, name: "Window surrounds", area: 48, substrate: "Concrete", coating: "Acrylic exterior paint", colour: "#2B3A4A", finish: "Semi-gloss", coats: 2, primerRequired: false, coverageRate: 10, confidence: "low", provenance: "Visual estimate — verify on site", createdAt },
    { id: uid(), buildingId: building1Id, projectId, name: "Plinths", area: 38, substrate: "Sandcrete block", coating: "Textured exterior coating", colour: "#6B4A3A", finish: "Textured", coats: 2, primerRequired: true, coverageRate: 8, confidence: "medium", provenance: "Estimated from photo proportions", createdAt },
    { id: uid(), buildingId: building2Id, projectId, name: "Main façade", area: 210, substrate: "Sandcrete block", coating: "Premium exterior emulsion", colour: "#E0D8C8", finish: "Satin", coats: 2, primerRequired: true, coverageRate: 12, confidence: "low", provenance: "Visual estimate — verify on site", createdAt },
  ];

  const providers: ProviderConfig[] = [
    {
      id: uid(), name: "Demo Engine (offline)", type: "mock", model: "demo-canvas-v1",
      accountId: "", enabled: true, isPrimary: true, priority: 1,
      health: "healthy", lastTestedAt: createdAt, lastError: null,
      usageNote: "Unlimited local demo — no API cost.",
    },
    {
      id: uid(), name: "Cloudflare Workers AI", type: "cloudflare", model: "@cf/black-forest-labs/flux-1-schnell",
      accountId: "", enabled: false, isPrimary: false, priority: 2,
      health: "unknown", lastTestedAt: null, lastError: null,
      usageNote: "Verify image-editing support + free allocation on your account.",
    },
    {
      id: uid(), name: "Gemini (Google AI)", type: "gemini", model: "gemini-2.0-flash-preview-image-generation",
      accountId: "", enabled: false, isPrimary: false, priority: 3,
      health: "unknown", lastTestedAt: null, lastError: null,
      usageNote: "Requires API key from Google AI Studio.",
    },
    {
      id: uid(), name: "Magic Hour", type: "magic-hour", model: "image-editor-v1",
      accountId: "", enabled: false, isPrimary: false, priority: 4,
      health: "unknown", lastTestedAt: null, lastError: null,
      usageNote: "Candidate — adapter pending verification.",
    },
    {
      id: uid(), name: "Runware", type: "runware", model: "runware:101@1",
      accountId: "", enabled: false, isPrimary: false, priority: 5,
      health: "unknown", lastTestedAt: null, lastError: null,
      usageNote: "Candidate — adapter pending verification.",
    },
    {
      id: uid(), name: "Cloudinary", type: "cloudinary", model: "generative-replace-v1",
      accountId: "", enabled: false, isPrimary: false, priority: 6,
      health: "unknown", lastTestedAt: null, lastError: null,
      usageNote: "Candidate — verify generative add-on on your plan.",
    },
  ];

  return {
    projects: [
      {
        id: projectId,
        name: "Sector 4 Commercial Property",
        client: "Demo Client Ltd",
        address: "Sector 4, Ibadan, Oyo State",
        notes: "Demo project seeded with sample photographs. Upload real property photos to begin.",
        createdAt,
        updatedAt: createdAt,
      },
    ],
    buildings: [
      { id: building1Id, projectId, number: 1, name: "Main commercial structure", description: "Three-storey main block, front + corner elevations captured.", createdAt, updatedAt: createdAt },
      { id: building2Id, projectId, number: 2, name: "Detached rear structure", description: "Two-storey rear building.", createdAt, updatedAt: createdAt },
    ],
    photos,
    designs: [],
    surfaces,
    providers,
    diagnostics: [],
    selectedProjectId: projectId,
    selectedBuildingId: building1Id,
    selectedPhotoId: photos[0].id,
    theme: "light",
  };
}
