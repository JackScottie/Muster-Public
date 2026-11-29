import { readFile, writeFile, access, mkdtemp, rm } from "node:fs/promises";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { UNIFORMS, branchById } from "../public/js/catalog.js";

const dryRun = process.argv.includes("--dry-run");
const militaryOnly = process.argv.includes("--military");
const key = process.env.GEMINI_API_KEY;
if (!key && !dryRun) throw new Error("Set GEMINI_API_KEY before running this batch.");
const brief = await readFile("docs/PORTRAIT-AND-FILM-JOBS.md", "utf8");
const jobs = brief.split(/^#### /m).slice(1);
if (jobs.length !== UNIFORMS.length) throw new Error("Production brief does not match the catalog.");
const exists = (file) => access(file).then(() => true, () => false);

async function portrait(prompt, output) {
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image:generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    signal: AbortSignal.timeout(150_000),
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "9:16", imageSize: "1K" } },
    }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(`Gemini HTTP ${response.status}: ${result.error?.status || response.statusText}`);
  const data = result.candidates?.[0]?.content?.parts?.find((part) => part.inlineData)?.inlineData;
  const extension = { "image/png": "png", "image/jpeg": "jpg" }[data?.mimeType];
  if (!extension || !data.data) throw new Error(`No supported image in Gemini response (${result.candidates?.[0]?.finishReason || "unknown"}).`);
  const file = `${output}.${extension}`;
  await writeFile(file, Buffer.from(data.data, "base64"), { flag: "wx" });
  return file;
}

const queue = jobs.map((job, index) => {
  const { id, branch } = UNIFORMS[index];
  if (!job.includes(`\`${id}\``)) throw new Error(`Job order mismatch at ${id}`);
  const [, prompts] = job.split("**Portrait prompt**");
  const [still, motion] = prompts.split("**Film prompt**");
  const prompt = still.trim().replace(/\[Attach approved uniform references[^\]]+\] Match the approved reference where details differ\./, "")
    + " Convey quiet confidence and pride through posture, flattering natural light, crisp garment fit, and an approachable expression. Keep it editorial and believable.";
  const military = branchById(branch).group === "military";
  return { id, prompt, motion: motion.split(/^### /m)[0].trim(), film: militaryOnly || job.includes("First film batch"), military };
});

if (militaryOnly) {
  queue.splice(0, queue.length, ...queue.filter((job) => job.military));
}

if (dryRun) {
  console.log(`${queue.length} portrait jobs, ${queue.filter((job) => job.film).length} film jobs including completed assets.`);
  process.exit(0);
}

let failures = 0;
const startAt = process.argv.find((arg) => arg.startsWith("--start-at="))?.slice(11);
if (startAt) {
  const index = queue.findIndex((job) => job.id === startAt);
  if (index < 0) throw new Error("Unknown starting catalog ID.");
  queue.splice(0, index);
}
async function run(job) {
  const { id, prompt, motion, film } = job;
  const base = `public/studies/${id}`;
  let image = `${base}.png`;
  const movie = `public/studies/${id}.mp4`;
  try {
    if (!await exists(image)) {
      image = `${base}.jpg`;
      if (!await exists(image)) {
        console.log(`Submitting portrait: ${id}`);
        image = await portrait(prompt, base);
        console.log(`Portrait saved: ${id}`);
      }
    }
    if (!film || await exists(movie)) return;
    const folder = await mkdtemp(join(tmpdir(), "muster-film-"));
    try {
      const file = join(folder, "prompt.txt");
      await writeFile(file, motion);
      await new Promise((resolve, reject) => {
        const child = spawn(process.execPath, ["scripts/generate-motion.mjs", image, movie, file], { stdio: "inherit" });
        child.on("error", reject);
        child.on("exit", (code) => code === 0 ? resolve() : reject(new Error("Film generation failed")));
      });
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  } catch (error) {
    failures++;
    console.error(`${id}: ${error.message}`);
    if (/Gemini HTTP (401|402|403|429)/.test(error.message)) queue.length = 0;
  }
}

async function worker() {
  while (queue.length) await run(queue.shift());
}

await run(queue.shift());
await Promise.all(Array.from({ length: 4 }, worker));
process.exitCode = failures ? 1 : 0;
