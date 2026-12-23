// SERVER ONLY. Holds provider credentials (from environment variables) and
// performs outbound calls. Never import this from client components.
import "server-only";
import { buildPreservationPrompt } from "./mockEngine";
import { ProviderFailure, classifyError, type GenerateRequest, type GenerateResult } from "./providers";
import type { ProviderType } from "./types";

export const CREDENTIAL_ENV: Partial<Record<ProviderType, string>> = {
  cloudflare: "CLOUDFLARE_API_TOKEN",
  gemini: "GEMINI_API_KEY",
};

function credentialFor(type: ProviderType): string {
  const envName = CREDENTIAL_ENV[type];
  if (!envName) {
    throw new ProviderFailure({ message: `${type} adapter is not implemented yet.`, httpStatus: null, errorCode: "ADAPTER_NOT_IMPLEMENTED", retryable: false });
  }
  const key = process.env[envName];
  if (!key) {
    throw new ProviderFailure({ message: `Server credential ${envName} is not configured.`, httpStatus: null, errorCode: "MISSING_CREDENTIALS", retryable: false });
  }
  return key;
}

export async function runGeneration(
  providerType: ProviderType,
  model: string,
  accountId: string,
  req: GenerateRequest
): Promise<Omit<GenerateResult, "provider" | "model" | "durationMs">> {
  const requestId = `req-${Math.random().toString(36).slice(2, 10)}`;
  const key = credentialFor(providerType);
  const prompt = buildPreservationPrompt(req);
  const base64 = req.sourceDataUrl.split(",")[1] ?? "";

  if (providerType === "cloudflare") {
    if (!accountId) throw new ProviderFailure({ message: "Cloudflare Account ID is required.", httpStatus: null, errorCode: "MISSING_ACCOUNT_ID", retryable: false });
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, image: base64 }),
    });
    if (!res.ok) throw new ProviderFailure(classifyError(res.status, (await res.text().catch(() => "")).slice(0, 300)));
    const json = (await res.json()) as { result?: { image?: string }; errors?: Array<{ message?: string }> };
    const b64 = json.result?.image;
    if (!b64) throw new ProviderFailure({ message: json.errors?.[0]?.message ?? "Cloudflare returned no image. Verify the model supports image-to-image.", httpStatus: res.status, errorCode: "NO_IMAGE_RETURNED", retryable: false });
    return { imageDataUrl: `data:image/png;base64,${b64}`, httpStatus: res.status, requestId };
  }

  if (providerType === "gemini") {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: "image/jpeg", data: base64 } }] }],
      }),
    });
    if (!res.ok) throw new ProviderFailure(classifyError(res.status, (await res.text().catch(() => "")).slice(0, 300)));
    const json = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ inline_data?: { data?: string } }> } }> };
    const b64 = json.candidates?.[0]?.content?.parts?.find((p) => p.inline_data?.data)?.inline_data?.data;
    if (!b64) throw new ProviderFailure({ message: "Gemini returned no image. Verify the model supports image generation.", httpStatus: res.status, errorCode: "NO_IMAGE_RETURNED", retryable: false });
    return { imageDataUrl: `data:image/png;base64,${b64}`, httpStatus: res.status, requestId };
  }

  throw new ProviderFailure({ message: `${providerType} adapter is not implemented yet.`, httpStatus: null, errorCode: "ADAPTER_NOT_IMPLEMENTED", retryable: false });
}

export async function testConnection(providerType: ProviderType, model: string, accountId: string): Promise<{ ok: boolean; message: string }> {
  try {
    const key = credentialFor(providerType);
    if (providerType === "cloudflare") {
      if (!accountId) return { ok: false, message: "Account ID required." };
      const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/models/search`, { headers: { Authorization: `Bearer ${key}` } });
      return res.ok ? { ok: true, message: `Connected to Cloudflare Workers AI (model ${model}).` } : { ok: false, message: `Cloudflare returned HTTP ${res.status}. Check the server token.` };
    }
    if (providerType === "gemini") {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}`, { headers: { "x-goog-api-key": key } });
      return res.ok ? { ok: true, message: `Connected to Gemini (${model}).` } : { ok: false, message: `Gemini returned HTTP ${res.status}. Check the server key and model name.` };
    }
    return { ok: false, message: "Adapter not implemented yet — cannot test." };
  } catch (err) {
    return { ok: false, message: err instanceof ProviderFailure ? err.message : err instanceof Error ? err.message : "Network error" };
  }
}
