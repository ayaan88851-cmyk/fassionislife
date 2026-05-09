import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = process.cwd();
const port = Number(process.env.PORT || 5173);
const host = process.env.HOST || "127.0.0.1";
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg"
};

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

function buildPrompt(input) {
  return [
    "Edit the provided person image into a realistic virtual try-on fashion image.",
    "Preserve the same person from the reference image: face, skin tone, hair, expression, and general identity should remain recognizable.",
    "Change the clothing only. Do not change the person's face. Do not add text, logos, watermarks, or extra people.",
    `Exact outfit formula: ${input.outfitStatement}.`,
    `Exact colour combination: ${input.colors.join(", ")}. Use these colours clearly and accurately in the clothing.`,
    `Clothing type: ${input.clothType}.`,
    `Occasion: ${input.occasion}.`,
    `Fit guidance: ${input.fitGuidance}.`,
    "If the source image is only a portrait, extend naturally to a realistic upper-body or full-body fashion composition while preserving the person's face.",
    "Style: high-end fashion catalog photography, realistic fabric texture, natural lighting, clean background, sharp details, professional colour grading."
  ].join("\n");
}

function dataUrlToBlob(dataUrl) {
  const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!match) throw new Error("Invalid reference image data.");
  const [, mimeType, base64] = match;
  const bytes = Buffer.from(base64, "base64");
  return new Blob([bytes], { type: mimeType });
}

async function generateOutfitImages(req, res) {
  if (!process.env.LOCAL_AI_URL) {
    sendJson(res, 400, {
      error: "Private AI is not connected. Run a local try-on/image model and start this server with LOCAL_AI_URL."
    });
    return;
  }

  try {
    const body = await readBody(req);
    if (!body.referenceImage) {
      sendJson(res, 400, { error: "Missing reference image for AI try-on." });
      return;
    }

    const prompts = body.variants.map((variant) => buildPrompt({ ...body, ...variant }));
    const images = [];

    for (const prompt of prompts) {
      const response = await fetch(process.env.LOCAL_AI_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          image: body.referenceImage,
          prompt,
          outfit: {
            gender: body.gender,
            bodyType: body.bodyType,
            occasion: body.occasion,
            clothType: body.clothType
          }
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || "Private AI image generation failed.");
      }

      const src = data.image || data.src || (data.b64_json ? `data:image/png;base64,${data.b64_json}` : "");
      if (!src) throw new Error("Private AI returned no image data.");
      images.push({ src, prompt });
    }

    sendJson(res, 200, { images });
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://localhost:${port}`);
  const requested = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const safePath = normalize(requested).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(root, safePath);

  try {
    const data = await readFile(filePath);
    res.writeHead(200, { "content-type": mimeTypes[extname(filePath)] || "application/octet-stream" });
    res.end(data);
  } catch {
    sendJson(res, 404, { error: "Not found" });
  }
}

createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    sendJson(res, 200, { ok: true, service: "fassion-analyser" });
    return;
  }

  if (req.method === "POST" && req.url === "/api/generate-outfit-images") {
    await generateOutfitImages(req, res);
    return;
  }

  if (req.method === "GET" || req.method === "HEAD") {
    await serveStatic(req, res);
    return;
  }

  sendJson(res, 405, { error: "Method not allowed" });
}).listen(port, host, () => {
  console.log(`Fassion Analyser running at http://${host}:${port}`);
});