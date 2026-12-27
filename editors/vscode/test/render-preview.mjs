#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHighlighter } from "shiki";

const __dirname = dirname(fileURLToPath(import.meta.url));
const extRoot = resolve(__dirname, "..");
const outDir = resolve(__dirname, "out");
mkdirSync(outDir, { recursive: true });

const tuliaGrammar = JSON.parse(
  readFileSync(resolve(extRoot, "syntaxes/tulia.tmLanguage.json"), "utf8")
);
const showcaseCode = readFileSync(
  resolve(__dirname, "fixtures/showcase.tul"),
  "utf8"
);
const lightIconSvg = readFileSync(resolve(extRoot, "icons/tulia-light.svg"), "utf8");
const darkIconSvg = readFileSync(resolve(extRoot, "icons/tulia-dark.svg"), "utf8");

const highlighter = await createHighlighter({
  themes: ["dark-plus", "light-plus"],
  langs: [
    {
      ...tuliaGrammar,
      name: "tulia",
      aliases: ["tul"]
    }
  ]
});

function buildHtml(theme, bg, fg, border, iconSvg) {
  const highlighted = highlighter.codeToHtml(showcaseCode, {
    lang: "tulia",
    theme
  });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Tulia Syntax Preview (${theme})</title>
<style>
  body {
    margin: 0;
    padding: 24px;
    background: ${bg};
    color: ${fg};
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
  }
  .header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid ${border};
  }
  .icon {
    width: 32px;
    height: 32px;
    display: inline-flex;
  }
  .title {
    font-size: 16px;
    font-weight: 600;
  }
  .badge {
    font-size: 12px;
    opacity: 0.75;
    margin-left: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  pre.shiki {
    margin: 0;
    padding: 18px 20px;
    border-radius: 8px;
    border: 1px solid ${border};
    font-family: "JetBrains Mono", "Cascadia Code", ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13.5px;
    line-height: 1.55;
    overflow-x: auto;
  }
</style>
</head>
<body>
  <div class="header">
    <span class="icon">${iconSvg}</span>
    <span class="title">showcase.tul</span>
    <span class="badge">Theme: ${theme}</span>
  </div>
  ${highlighted}
</body>
</html>
`;
}

const darkHtmlPath = resolve(outDir, "preview-dark.html");
const lightHtmlPath = resolve(outDir, "preview-light.html");
writeFileSync(darkHtmlPath, buildHtml("dark-plus", "#141414", "#e5e5e5", "#2d2d2d", darkIconSvg), "utf8");
writeFileSync(lightHtmlPath, buildHtml("light-plus", "#f7f7f7", "#1f2328", "#d0d7de", lightIconSvg), "utf8");

console.log(`Wrote ${darkHtmlPath}`);
console.log(`Wrote ${lightHtmlPath}`);

if (!process.argv.includes("--html-only")) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 1200 }, deviceScaleFactor: 2 });
    for (const [name, htmlPath] of [
      ["preview-dark.png", darkHtmlPath],
      ["preview-light.png", lightHtmlPath]
    ]) {
      await page.goto(`file://${htmlPath}`, { waitUntil: "load" });
      const outPng = resolve(outDir, name);
      await page.screenshot({ path: outPng, fullPage: true });
      console.log(`Wrote ${outPng}`);
    }
  } finally {
    await browser.close();
  }
}
