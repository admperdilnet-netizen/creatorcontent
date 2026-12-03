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

async function runGroq(env, messages) {
  if (!env.GROQ_API_KEY) throw new Error("Falta configurar GROQ_API_KEY.");
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + env.GROQ_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b",
      messages,
      temperature: 0.75,
      max_completion_tokens: 2600,
      response_format: { type: "json_object" }
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "Groq respondió con error " + response.status);
  return data.choices?.[0]?.message?.content || "";
}

async function runGemini(env, messages) {
  if (!env.GEMINI_API_KEY) throw new Error("Falta configurar GEMINI_API_KEY.");
  const prompt = messages.map(m => (m.role === "system" ? "INSTRUCCIONES:\n" : "SOLICITUD:\n") + m.content).join("\n\n");
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
    method: "POST",
    headers: { "x-goog-api-key": env.GEMINI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.75, maxOutputTokens: 2600, responseMimeType: "application/json" }
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "Gemini respondió con error " + response.status);
  return data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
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
      return reply({
        ok: true,
        providers: {
          cloudflare: Boolean(env.AI),
          groq: Boolean(env.GROQ_API_KEY),
          gemini: Boolean(env.GEMINI_API_KEY)
        }
      });
    }
    if (request.method !== "POST" || url.pathname !== "/generate") return reply({ error: "Ruta no encontrada." }, 404);
    if (!env.APP_ACCESS_TOKEN) return reply({ error: "El administrador aún no ha configurado el acceso seguro del Worker." }, 503);
    const authorization = request.headers.get("Authorization") || "";
    if (authorization !== "Bearer " + env.APP_ACCESS_TOKEN) return reply({ error: "Código de acceso incorrecto." }, 401);

    let body;
    try { body = await request.json(); } catch { return reply({ error: "Solicitud JSON inválida." }, 400); }
    const topic = String(body.topic || "").trim();
    const format = String(body.format || "video").slice(0, 80);
    const duration = Math.min(600, Math.max(15, Number(body.duration) || 60));
    const requested = String(body.provider || "auto").toLowerCase();
    if (!topic || topic.length > 3000) return reply({ error: "Escribe una idea de entre 1 y 3000 caracteres." }, 400);
    const messages = makePrompt(topic, format, duration);
    const providers = requested === "auto" ? ["cloudflare", "groq", "gemini"] : [requested];
    const runners = { cloudflare: runCloudflare, groq: runGroq, gemini: runGemini };
    const errors = [];
    for (const name of providers) {
      if (!runners[name]) return reply({ error: "Motor no reconocido." }, 400);
      try {
        const raw = await runners[name](env, messages);
        const content = validateContent(extractJson(raw));
        return reply({ ok: true, provider: name, content });
      } catch (error) {
        errors.push(name + ": " + String(error.message || error).slice(0, 220));
      }
    }
    return reply({
      error: "Ningún motor pudo generar el contenido. Revisa las claves, límites gratuitos y configuración.",
      details: errors
    }, 503);
  }
};
