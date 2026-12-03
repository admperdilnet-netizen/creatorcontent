const ALLOWED_ORIGIN = "https://admperdilnet-netizen.github.io";

const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Vary": "Origin"
};

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function makePrompt(topic, format, duration) {
  return [
    {
      role: "system",
      content: "Eres CreatorContent, un estudio profesional de creación de contenido en español. Debes crear contenido ORIGINAL, específico y útil a partir de la idea del usuario. No uses frases de relleno, instrucciones vagas, marcadores como 'añade aquí', ni repitas la idea para llenar espacio. No inventes estadísticas, hechos, testimonios ni promesas. Si el tema requiere datos no proporcionados, formula el contenido como explicación general sin inventar cifras. Devuelve exclusivamente JSON válido, sin Markdown, con esta estructura exacta: { \"title\": string, \"scenes\": [{\"name\": string, \"narration\": string, \"visual\": string, \"on_screen_text\": string}], \"description\": string, \"hashtags\": [string] }. Cada escena debe tener narración completa, natural y lista para grabar, además de una idea visual concreta y texto breve en pantalla. Adapta el número y extensión de escenas a la duración. Escribe en español natural, evita personajes ficticios salvo que el usuario pida una historia con personajes. El cierre debe tener una llamada a la acción apropiada, no repetitiva."
    },
    {
      role: "user",
      content: "Idea del contenido: " + topic + "\nFormato: " + format + "\nDuración objetivo: " + duration + " segundos.\nCrea un guion completo, original y listo para producir. No devuelvas una plantilla."
    }
  ];
}

function extractJson(text) {
  const clean = String(text || "").trim().replace(/^\u0060\u0060\u0060(?:json)?\s*/i, "").replace(/\s*\u0060\u0060\u0060$/i, "");
  const first = clean.indexOf("{");
  const last = clean.lastIndexOf("}");
  if (first < 0 || last <= first) throw new Error("El modelo no devolvió JSON válido.");
  return JSON.parse(clean.slice(first, last + 1));
}

function validateContent(value) {
  if (!value || typeof value.title !== "string" || !Array.isArray(value.scenes) || value.scenes.length < 2) {
    throw new Error("La respuesta de IA está incompleta.");
  }
  const scenes = value.scenes.slice(0, 12).map((scene) => ({
    name: String(scene.name || "Escena").slice(0, 100),
    narration: String(scene.narration || "").slice(0, 3000),
    visual: String(scene.visual || "").slice(0, 600),
    on_screen_text: String(scene.on_screen_text || "").slice(0, 180)
  }));
  if (scenes.some(s => !s.narration.trim() || !s.visual.trim())) throw new Error("Una escena llegó sin narración o idea visual.");
  return {
    title: value.title.slice(0, 180),
    scenes,
    description: String(value.description || "").slice(0, 1200),
    hashtags: Array.isArray(value.hashtags) ? value.hashtags.slice(0, 15).map(x => String(x).replace(/[^#\p{L}\p{N}_]/gu, "").slice(0, 60)) : []
  };
}

async function runCloudflare(env, messages) {
  if (!env.AI) throw new Error("Cloudflare Workers AI no está conectado.");
  const result = await env.AI.run("@cf/openai/gpt-oss-20b", {
    messages,
    max_tokens: 2600,
    temperature: 0.75
  });
  return result.response || result.output_text || "";
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (request.method === "OPTIONS") {
      if (origin && origin !== ALLOWED_ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors });
    }
    if (origin && origin !== ALLOWED_ORIGIN) return reply({ error: "Origen no autorizado." }, 403);
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return reply({ ok: true, ai: Boolean(env.AI), model: "@cf/openai/gpt-oss-20b" });
    }
    if (request.method !== "POST" || url.pathname !== "/generate") return reply({ error: "Ruta no encontrada." }, 404);
    if (!env.APP_ACCESS_TOKEN) return reply({ error: "Falta configurar el código privado de acceso en Cloudflare." }, 503);
    if ((request.headers.get("Authorization") || "") !== "Bearer " + env.APP_ACCESS_TOKEN) {
      return reply({ error: "Código de acceso incorrecto." }, 401);
    }
    let body;
    try { body = await request.json(); } catch { return reply({ error: "Solicitud JSON inválida." }, 400); }
    const topic = String(body.topic || "").trim();
    const format = String(body.format || "video").slice(0, 80);
    const duration = Math.min(600, Math.max(15, Number(body.duration) || 60));
    if (!topic || topic.length > 3000) return reply({ error: "Escribe una idea de entre 1 y 3000 caracteres." }, 400);
    try {
      const raw = await runCloudflare(env, makePrompt(topic, format, duration));
      const content = validateContent(extractJson(raw));
      return reply({ ok: true, provider: "CreatorContent AI", content });
    } catch (error) {
      return reply({
        error: "CreatorContent AI no pudo generar el contenido. Puede haberse agotado la cuota gratuita o existir un problema temporal.",
        details: [String(error.message || error).slice(0, 220)]
      }, 503);
    }
  }
};
