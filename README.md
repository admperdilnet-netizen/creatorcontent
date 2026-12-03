# CreatorContent

Estudio web para crear contenido original con IA: guiones completos, escenas, narración, ideas visuales, texto en pantalla, descripciones y hashtags.

## Motores integrados

- **Cloudflare Workers AI**: modelo `@cf/openai/gpt-oss-20b`, usando la asignación gratuita diaria de Workers AI.
- **Groq**: modelo `openai/gpt-oss-120b`, sujeto a los límites gratuitos vigentes de la cuenta.
- **Google Gemini**: modelo `gemini-2.5-flash`, sujeto al nivel gratuito y a sus límites de AI Studio.

El modo Automático intenta Cloudflare, luego Groq y finalmente Gemini. También se puede seleccionar un proveedor manualmente.

## Arquitectura

- `index.html`: aplicación estática publicada en GitHub Pages.
- `worker.js`: API backend desplegable como Cloudflare Worker.
- `wrangler.toml`: binding de Workers AI.
- Las claves de Groq y Gemini y el código de acceso se guardan como secretos del Worker; nunca en el repositorio ni en el navegador.
- La URL del Worker y el código privado se introducen en Configuración de conexión IA y se guardan en el navegador del usuario.

## Configuración del backend

1. En Cloudflare, abre Workers & Pages y crea un Worker llamado `creatorcontent-ai`.
2. Publica el contenido de `worker.js` y conecta el binding de Workers AI con el nombre `AI` (o despliega con Wrangler desde esta carpeta).
3. En Settings → Variables and Secrets, crea estos secretos:
   - `APP_ACCESS_TOKEN`: una contraseña larga y aleatoria que solo tú conocerás.
   - `GROQ_API_KEY`: clave de Groq.
   - `GEMINI_API_KEY`: clave de Google AI Studio.
4. Despliega el Worker.
5. En CreatorContent, abre Configuración de conexión IA, pega la URL `https://NOMBRE-DEL-WORKER.SUBDOMINIO.workers.dev` y el mismo `APP_ACCESS_TOKEN`. Pulsa Probar conexión.

Groq y Gemini son opcionales técnicamente; para activar los tres, añade las dos claves. No pegues ninguna clave en GitHub ni en el campo de código privado.

## Límites y privacidad

- Los niveles gratuitos tienen cuotas, límites de velocidad y disponibilidad que pueden cambiar. No existe garantía de uso ilimitado.
- Cloudflare Workers AI incluye una cuota gratuita diaria; al agotarse, el Worker intentará Groq y después Gemini.
- Gemini Free indica que el contenido puede utilizarse para mejorar productos de Google. No envíes información sensible por ese proveedor.
- El Worker restringe las solicitudes de navegador al dominio oficial de GitHub Pages y exige un código privado adicional.
- El modo Automático usa el primer motor que responda correctamente; no envía cada solicitud a los tres a la vez.
- Estos motores generan texto. No generan por sí solos un video cinematográfico completo. La creación de video con modelos generativos requiere un servicio adicional o GPU y no está incluida en esta integración.

## Publicación

GitHub Pages publica solo el frontend. El Worker se despliega por separado en Cloudflare. Proyecto independiente: CreatorContent.
