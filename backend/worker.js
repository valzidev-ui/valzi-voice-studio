/**
 * VALZI VOICE STUDIO — Cloudflare Workers API proxy.
 * Configure GEMINI_API_KEY as a Cloudflare Worker Secret.
 * Public endpoints: POST /tts and POST /transcript.
 */
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
};
const JSON_HEADERS = { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" };
const MAX_BODY_BYTES = 8 * 1024 * 1024;

function jsonError(message, status) {
  return new Response(JSON.stringify({ error: { message } }), { status, headers: JSON_HEADERS });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
    if (request.method !== "POST") return jsonError("Method tidak diizinkan. Gunakan POST.", 405);
    if (!env.GEMINI_API_KEY) return jsonError("GEMINI_API_KEY belum dikonfigurasi pada Cloudflare Worker Secrets.", 500);

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    let targetModel;
    if (pathname.endsWith("/tts")) targetModel = "gemini-2.5-flash-preview-tts";
    else if (pathname.endsWith("/transcript")) targetModel = "gemini-3-flash-preview";
    else return jsonError("Endpoint tidak ditemukan. Gunakan /tts atau /transcript.", 404);

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("application/json")) return jsonError("Content-Type harus application/json.", 415);
    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > MAX_BODY_BYTES) return jsonError("Ukuran permintaan melewati batas 8 MB.", 413);

    try {
      const bodyText = await request.text();
      if (!bodyText || new TextEncoder().encode(bodyText).byteLength > MAX_BODY_BYTES) return jsonError("Ukuran permintaan kosong atau melewati batas 8 MB.", 413);
      try { JSON.parse(bodyText); } catch { return jsonError("Format JSON tidak valid.", 400); }

      const googleApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
      const upstreamResp = await fetch(googleApiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: bodyText
      });
      const respText = await upstreamResp.text();
      if (upstreamResp.status === 429) return jsonError("Kuota Gemini API sedang mencapai batas. Tunggu lalu coba lagi.", 429);
      return new Response(respText, {
        status: upstreamResp.status,
        headers: { ...JSON_HEADERS }
      });
    } catch {
      return jsonError("Proxy Worker gagal menghubungi layanan AI. Coba lagi nanti.", 502);
    }
  }
};
