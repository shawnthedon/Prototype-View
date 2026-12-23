// AI Provider Management (Spec §5)
// Provider-independent interface with controlled fallback.
// Browser-safe side. Network calls go through /api/generate and
// /api/test-connection; credentials live only in server environment variables.

import type { ProviderConfig, ProviderType } from "./types";
import { generateWithMockEngine } from "./mockEngine";
import type { ColourPalette } from "./types";

export interface GenerateRequest {
  sourceDataUrl: string; // generation copy (≤300×300)
  styleCategory: string;
  palette: ColourPalette;
  coating: string;
  finish: string;
  customInstructions?: string;
  seed: string;
}

export interface GenerateResult {
  imageDataUrl: string;
  provider: string;
  model: string;
  durationMs: number;
  httpStatus: number | null;
  requestId: string;
}

export interface ProviderError {
  message: string;
  httpStatus: number | null;
  errorCode: string;
  retryable: boolean;
}

export class ProviderFailure extends Error {
  httpStatus: number | null;
  errorCode: string;
  retryable: boolean;
  constructor(e: ProviderError) {
    super(e.message);
    this.httpStatus = e.httpStatus;
    this.errorCode = e.errorCode;
    this.retryable = e.retryable;
  }
}

export const PROVIDER_CATALOGUE: Array<{
  type: ProviderType;
  name: string;
  defaultModel: string;
  description: string;
  needsAccountId: boolean;
}> = [
  {
    type: "mock",
    name: "Demo Engine (offline)",
    defaultModel: "demo-canvas-v1",
    description: "Built-in canvas visualisation. Works without keys — ideal for testing the full pipeline.",
    needsAccountId: false,
  },
  {
    type: "cloudflare",
    name: "Cloudflare Workers AI",
    defaultModel: "@cf/black-forest-labs/flux-1-schnell",
    description: "Image-to-image via Workers AI. Requires Account ID + API token. Verify image-editing support on your account.",
    needsAccountId: true,
  },
  {
    type: "gemini",
    name: "Gemini (Google AI)",
    defaultModel: "gemini-2.0-flash-preview-image-generation",
    description: "Gemini image generation/editing. Requires API key from Google AI Studio.",
    needsAccountId: false,
  },
  {
    type: "magic-hour",
    name: "Magic Hour",
    defaultModel: "image-editor-v1",
    description: "Candidate integration — verify image-editing capability and free allocation before use.",
    needsAccountId: false,
  },
  {
    type: "runware",
    name: "Runware",
    defaultModel: "runware:101@1",
    description: "Candidate integration — verify image-editing capability and free allocation before use.",
    needsAccountId: false,
  },
  {
    type: "cloudinary",
    name: "Cloudinary",
    defaultModel: "generative-replace-v1",
    description: "Candidate integration — verify generative add-on availability on your plan.",
    needsAccountId: true,
  },
];

export function isRetryableStatus(status: number | null): boolean {
  if (status === 429) return true;
  if (status != null && status >= 500) return true;
  return false;
}

export function classifyError(status: number | null, message: string): ProviderError {
  if (status === 401 || status === 403) {
    return { message: `Invalid credentials (${status}). Check the API key.`, httpStatus: status, errorCode: "INVALID_CREDENTIALS", retryable: false };
  }
  if (status === 429) {
    return { message: "Rate limited (429). Retryable — will try fallback.", httpStatus: status, errorCode: "RATE_LIMITED", retryable: true };
  }
  if (status != null && status >= 500) {
    return { message: `Provider server error (${status}). Retryable — will try fallback.`, httpStatus: status, errorCode: "PROVIDER_5XX", retryable: true };
  }
  if (status === 400) {
    return { message: `Malformed request (400): ${message}`, httpStatus: status, errorCode: "BAD_REQUEST", retryable: false };
  }
  return { message, httpStatus: status, errorCode: "UNKNOWN", retryable: status == null };
}

/** Run generation. Demo Engine runs locally; real providers go through /api/generate. */
export async function generateWithProvider(
  provider: ProviderConfig,
  req: GenerateRequest
): Promise<GenerateResult> {
  const started = Date.now();
  const requestId = `req-${Math.random().toString(36).slice(2, 10)}`;

  if (provider.type === "mock") {
    const { generateWithMockEngine } = await import("./mockEngine");
    await new Promise((r) => setTimeout(r, 700 + Math.random() * 900));
    const imageDataUrl = await generateWithMockEngine({
      sourceDataUrl: req.sourceDataUrl,
      palette: req.palette,
      styleCategory: req.styleCategory,
      seed: req.seed,
      customInstructions: req.customInstructions,
    });
    return { imageDataUrl, provider: provider.name, model: provider.model, durationMs: Date.now() - started, httpStatus: 200, requestId };
  }

  let res: Response;
  try {
    res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        providerType: provider.type,
        model: provider.model,
        accountId: provider.accountId,
        request: req,
      }),
    });
  } catch {
    throw new ProviderFailure(classifyError(null, "Network error reaching the Studio server."));
  }
  const json = (await res.json().catch(() => ({}))) as Partial<GenerateResult> & { error?: ProviderError };
  if (!res.ok || !json.imageDataUrl) {
    const e = json.error ?? classifyError(res.status, "Generation failed.");
    throw new ProviderFailure(e);
  }
  return {
    imageDataUrl: json.imageDataUrl,
    provider: provider.name,
    model: provider.model,
    durationMs: Date.now() - started,
    httpStatus: json.httpStatus ?? res.status,
    requestId: json.requestId ?? requestId,
  };
}

/** Test a provider connection via the server (credentials never leave the server). */
export async function testProviderConnection(
  provider: ProviderConfig
): Promise<{ ok: boolean; message: string }> {
  if (provider.type === "mock") {
    return { ok: true, message: "Demo Engine is ready (offline, no credentials needed)." };
  }
  try {
    const res = await fetch("/api/test-connection", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerType: provider.type, model: provider.model, accountId: provider.accountId }),
    });
    const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
    return { ok: !!json.ok, message: json.message ?? `Test failed (HTTP ${res.status}).` };
  } catch {
    return { ok: false, message: "Could not reach the Studio server." };
  }
}

/**
 * Ordered provider chain: primary first, then enabled fallbacks by priority.
 * Only retryable failures fall through to the next provider (Spec §5).
 */
export function buildProviderChain(providers: ProviderConfig[]): ProviderConfig[] {
  const enabled = providers.filter((p) => p.enabled);
  const primary = enabled.find((p) => p.isPrimary);
  const rest = enabled
    .filter((p) => p.id !== primary?.id)
    .sort((a, b) => a.priority - b.priority);
  return primary ? [primary, ...rest] : rest;
}
