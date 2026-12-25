import { NextResponse } from "next/server";
import {
  CONTENT_TYPES,
  getContentRepository,
  type ContentLocale,
  type ContentType,
} from "@/lib/content-repository";

export const runtime = "nodejs";

function isContentType(value: string): value is ContentType {
  return (CONTENT_TYPES as readonly string[]).includes(value);
}

function isLocale(value: string | null): value is ContentLocale {
  return value === "zh-CN" || value === "en-US";
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ type: string; id: string }> },
) {
  const { type, id } = await params;
  if (!isContentType(type)) {
    return NextResponse.json({ error: "Unsupported content type", allowed: CONTENT_TYPES }, { status: 400 });
  }
  const localeParam = new URL(request.url).searchParams.get("locale");
  if (localeParam && !isLocale(localeParam)) {
    return NextResponse.json({ error: "Unsupported locale", allowed: ["zh-CN", "en-US"] }, { status: 400 });
  }
  const locale: ContentLocale = isLocale(localeParam) ? localeParam : "zh-CN";

  try {
    const resource = await getContentRepository().get(type, decodeURIComponent(id), locale);
    if (!resource) return NextResponse.json({ error: "Content not found", type, id }, { status: 404 });
    return NextResponse.json(resource, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" },
    });
  } catch (error) {
    console.error("content repository error", error);
    const message = error instanceof Error ? error.message : "Unknown content repository error";
    if (message.includes("CONTENT_REPOSITORY") || message.includes("SUPABASE_URL")) {
      return NextResponse.json({ error: message }, { status: 500 });
    }
    return NextResponse.json({ error: "Content repository unavailable" }, { status: 503 });
  }
}
