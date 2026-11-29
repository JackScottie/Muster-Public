import { readFile, writeFile } from "node:fs/promises";

const [portrait, output, promptFile] = process.argv.slice(2);
const key = process.env.GEMINI_API_KEY;
if (!portrait || !output || !promptFile || !key) {
  throw new Error("Set GEMINI_API_KEY and pass a portrait PNG or JPEG, output MP4, and motion prompt file.");
}

const image = await readFile(portrait);
const mime = /\.jpe?g$/i.test(portrait) ? "image/jpeg" : "image/png";
const prompt = await readFile(promptFile, "utf8");
const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-goog-api-key": key },
  signal: AbortSignal.timeout(600_000),
  body: JSON.stringify({
    model: "gemini-omni-1.2-flash",
    input: [
      { type: "image", mime_type: mime, data: image.toString("base64") },
      { type: "text", text: prompt },
    ],
    response_format: { type: "video", duration: "6s", resolution: "720p", aspect_ratio: "9:16" },
  }),
});

const result = await response.json();
if (!response.ok) {
  throw new Error(`Gemini HTTP ${response.status}: ${result.error?.message || response.statusText}`);
}
const video = result.steps
  ?.filter((step) => step.type === "model_output")
  .flatMap((step) => step.content || [])
  .find((part) => part.type === "video" && part.data);
if (!video) throw new Error(`Gemini returned no inline video (status: ${result.status || "unknown"}).`);
const bytes = Buffer.from(video.data, "base64");
if (bytes.toString("ascii", 4, 8) !== "ftyp") throw new Error("Expected an MP4 response.");
await writeFile(output, bytes, { flag: "wx" });
console.log(`Saved ${output} (${bytes.length} bytes).`);
