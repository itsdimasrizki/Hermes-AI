import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errJson(status: number, code: string, message: string): Response {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const bridgeUrl = (process.env.HERMES_BRIDGE_URL || "").replace(/\/+$/, "");
  const bridgeSecret = process.env.HERMES_BRIDGE_SECRET || "";

  if (!bridgeUrl || !bridgeSecret) {
    return errJson(500, "internal", "Konfigurasi server BFF belum lengkap");
  }

  const { path } = await context.params;
  const targetPath = path.map(encodeURIComponent).join("/");
  const targetUrl = `${bridgeUrl}/api/${targetPath}${request.nextUrl.search}`;

  const outHeaders = new Headers();
  outHeaders.set("X-Bridge-Secret", bridgeSecret);

  for (const h of ["content-type", "accept", "if-match", "x-action-surface"]) {
    const val = request.headers.get(h);
    if (val) outHeaders.set(h, val);
  }

  const hasBody = !["GET", "HEAD"].includes(request.method.toUpperCase());
  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers: outHeaders,
    cache: "no-store",
  };
  if (hasBody && request.body) {
    init.body = request.body;
    init.duplex = "half";
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, init);
  } catch {
    return errJson(503, "gateway_down", "Bridge tidak terjangkau");
  }

  const respHeaders = new Headers();
  for (const h of ["content-type", "etag", "content-disposition"]) {
    const val = upstream.headers.get(h);
    if (val) respHeaders.set(h, val);
  }

  const isSse = (upstream.headers.get("content-type") || "").includes("text/event-stream");
  if (isSse) {
    respHeaders.set("Cache-Control", "no-cache, no-transform");
    respHeaders.set("Connection", "keep-alive");
    respHeaders.set("X-Accel-Buffering", "no");
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: respHeaders,
  });
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function PUT(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
