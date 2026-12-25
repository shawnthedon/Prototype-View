import { NextResponse } from "next/server";
import { runGeneration } from "@/lib/providerServer";
import { ProviderFailure } from "@/lib/providers";
import type { GenerateRequest } from "@/lib/providers";
import type { ProviderType } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BODY_BYTES = 1_000_000;

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: { message: "Request too large.", httpStatus: 413, errorCode: "PAYLOAD_TOO_LARGE", retryable: false } }, { status: 413 });
  }
  let body: { providerType?: ProviderType; model?: string; accountId?: string; request?: GenerateRequest };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: { message: "Malformed JSON.", httpStatus: 400, errorCode: "BAD_REQUEST", retryable: false } }, { status: 400 });
  }
  if (!body.providerType || !body.model || !body.request?.sourceDataUrl?.startsWith("data:image/")) {
    return NextResponse.json({ error: { message: "Missing provider, model or source image.", httpStatus: 400, errorCode: "BAD_REQUEST", retryable: false } }, { status: 400 });
  }
  try {
    const result = await runGeneration(body.providerType, body.model, body.accountId ?? "", body.request);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ProviderFailure) {
      return NextResponse.json({ error: { message: err.message, httpStatus: err.httpStatus, errorCode: err.errorCode, retryable: err.retryable } }, { status: 502 });
    }
    return NextResponse.json({ error: { message: "Unexpected server error.", httpStatus: null, errorCode: "SERVER_ERROR", retryable: true } }, { status: 500 });
  }
}
