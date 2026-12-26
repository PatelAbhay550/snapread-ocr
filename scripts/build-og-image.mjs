import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const parts = ["part1", "part2", "part3", "part4"].map((name) =>
  readFileSync(new URL(`./og-image/${name}`, import.meta.url), "utf8").trim(),
);

mkdirSync(new URL("../public/", import.meta.url), { recursive: true });
writeFileSync(
  new URL("../public/og-image.jpg", import.meta.url),
  Buffer.from(parts.join(""), "base64"),
);
