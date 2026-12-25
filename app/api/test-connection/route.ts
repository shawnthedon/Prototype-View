import { NextResponse } from "next/server";
import { testConnection } from "@/lib/providerServer";
import type { ProviderType } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: { providerType?: ProviderType; model?: string; accountId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Malformed request." }, { status: 400 });
  }
  if (!body.providerType || !body.model) return NextResponse.json({ ok: false, message: "Provider and model are required." }, { status: 400 });
  const result = await testConnection(body.providerType, body.model, body.accountId ?? "");
  return NextResponse.json(result);
}
