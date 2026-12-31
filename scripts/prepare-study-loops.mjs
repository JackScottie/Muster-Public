import { readdir, rename, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { UNIFORMS } from "../public/js/catalog.js";
import { HISTORICAL } from "../public/js/timeline.js";

const manifestOnly = process.argv.includes("--manifest-only");
const ffmpeg = process.argv.slice(2).find((arg) => !arg.startsWith("--")) || "ffmpeg";
const directory = "public/studies";
const files = new Set(await readdir(directory));
const studies = {};

// historical stops are included so rebuilding the manifest doesn't drop their portraits
for (const { id } of [...UNIFORMS, ...HISTORICAL]) {
  const portrait = [`${id}.png`, `${id}.jpg`].find((file) => files.has(file));
  if (!portrait) continue;
  studies[id] = { portrait };
  const film = `${id}-loop.mp4`;
  // Releases can ship an approved loop without its raw take.
  if (!files.has(film) && (manifestOnly || !files.has(`${id}.mp4`))) continue;
  if (!files.has(film)) {
    const temporary = `${directory}/${id}-loop.partial.mp4`;
    try {
      const result = spawnSync(ffmpeg, [
        "-hide_banner", "-loglevel", "error", "-y", "-i", `${directory}/${id}.mp4`,
        "-filter_complex",
        "[0:v]fps=24,split[forward][back];[back]trim=start_frame=1,reverse,trim=start_frame=1,setpts=PTS-STARTPTS[reverse];[forward][reverse]concat=n=2:v=1:a=0[loop]",
        "-map", "[loop]", "-an", "-c:v", "libx264", "-threads", "4",
        "-preset", "fast", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        temporary,
      ], { stdio: "inherit" });
      if (result.error) throw result.error;
      if (result.status !== 0) throw new Error(`Could not prepare the loop for ${id}.`);
      await rename(temporary, `${directory}/${film}`);
      console.log(`Prepared ${film}`);
    } finally {
      await rm(temporary, { force: true });
    }
  }
  studies[id].film = film;
}

const sorted = Object.fromEntries(Object.entries(studies).sort(([a], [b]) => a.localeCompare(b)));
await writeFile("public/js/studies.js", `export const STUDIES = ${JSON.stringify(sorted, null, 2)};\n`);
await import("./catalog-index.mjs");
