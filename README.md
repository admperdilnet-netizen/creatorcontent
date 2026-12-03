# CreatorContent

Aplicación web para crear contenido original en español: guiones completos, escenas, narración, ideas visuales, texto en pantalla, descripciones y hashtags.

## Una sola IA: CreatorContent AI

CreatorContent AI es el backend propio del proyecto, alojado como Cloudflare Worker y conectado al modelo abierto `@cf/openai/gpt-oss-20b` mediante Workers AI. No necesita claves de Groq, Gemini ni otros proveedores.

## Archivos

- `index.html`: aplicación publicada en GitHub Pages.
- `worker.js`: servidor API de CreatorContent AI.
- `wrangler.toml`: configuración del binding de Workers AI.

## Activación (una sola vez)

1. Crea una cuenta gratuita en Cloudflare.
2. Abre Workers & Pages y crea un Worker llamado `creatorcontent-ai`.
3. Pega el contenido de `worker.js` y conecta Workers AI con el binding llamado `AI` (también puedes desplegar desde Wrangler usando `wrangler.toml`).
4. En Settings → Variables and Secrets, crea solo el secreto `APP_ACCESS_TOKEN` con una contraseña larga y aleatoria.
5. Despliega el Worker.
6. En CreatorContent, abre Configuración de conexión IA y pega la URL del Worker y esa contraseña. Pulsa Probar conexión.

No introduzcas claves de modelos en GitHub ni en el navegador.

## Cuota y límites

Workers AI incluye 10.000 Neurons diarios gratuitos. La cuota se comparte entre las solicitudes del modelo y se reinicia diariamente a las 00:00 UTC. Al agotarse, las generaciones se detienen hasta el siguiente reinicio en el plan gratuito; no se activa ningún cobro automático por uso superior al límite del plan gratuito. El consumo real depende del modelo y de la longitud de cada solicitud. No es uso ilimitado.

Fuente oficial: https://developers.cloudflare.com/workers-ai/platform/pricing/

## Alcance actual

CreatorContent AI genera texto: guiones, escenas, narraciones, descripciones y etiquetas. No genera por sí sola archivos de video cinematográfico. La creación de video generativo requiere un motor y recursos de cómputo adicionales.
