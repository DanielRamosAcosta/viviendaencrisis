import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const webRoot = path.resolve(__dirname, "../..");
const repoRoot = path.resolve(webRoot, "../..");

interface Credit {
  file: string;
  variants?: string[];
  aiGenerated: boolean;
  notes?: string;
}
const credits = JSON.parse(
  readFileSync(path.join(repoRoot, "assets/CREDITS.json"), "utf8"),
) as Credit[];

function imagesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return imagesUnder(full);
    return /\.(webp|png|jpe?g|avif)$/i.test(entry.name) ? [path.relative(repoRoot, full)] : [];
  });
}

describe("image credits", () => {
  const published = [
    ...imagesUnder(path.join(webRoot, "public/images")),
    "apps/web/src/app/opengraph-image.jpg",
    "apps/web/src/app/twitter-image.jpg",
  ];

  it.each(published)("%s is recorded in assets/CREDITS.json", (file) => {
    const entry = credits.find((c) => c.file === file || c.variants?.includes(file));
    expect(entry, `${file} has no entry in assets/CREDITS.json`).toBeDefined();
  });

  it("states that every AI-generated image went through the press", () => {
    const unprinted = credits
      .filter((c) => c.aiGenerated && !/print(\.mts|ed)|cutout\.mts/i.test(c.notes ?? ""))
      .map((c) => c.file);
    expect(unprinted).toEqual([]);
  });
});
