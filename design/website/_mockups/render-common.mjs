import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(
  'C:\\Users\\HP\\.gemini\\antigravity\\brain\\a7751b80-1924-4b8c-97b2-a388ed3de46e\\scratch\\package.json'
);
const { chromium } = require('playwright-core');

export const WEBSITE_DIR = 'C:\\Users\\HP\\OneDrive\\Desktop\\shyamalsign\\design\\website';
export const MOCKUPS_DIR = path.join(WEBSITE_DIR, '_mockups');

export function wrapHtml({ title, fontsUrl, css, body, width = 1440 }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=${width}, initial-scale=1.0" />
  <title>${title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${fontsUrl}" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; position: relative; -webkit-font-smoothing: antialiased; }
    a { color: inherit; text-decoration: none; }
    button, input, select, textarea { font-family: inherit; }
    svg { display: block; max-width: 100%; }
    .w-full { width: 100%; }
    .h-full { height: 100%; }
    ${css}
  </style>
</head>
<body>
  ${body}
</body>
</html>`;
}

export async function renderDesignScreens(folderName, screens) {
  const htmlDir = path.join(MOCKUPS_DIR, folderName);
  const pngDir = path.join(WEBSITE_DIR, folderName);
  await fs.mkdir(htmlDir, { recursive: true });
  await fs.mkdir(pngDir, { recursive: true });

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox'],
  });

  try {
    for (const [screenName, spec] of Object.entries(screens)) {
      const htmlPath = path.join(htmlDir, `${screenName}.html`);
      const pngPath = path.join(pngDir, `${screenName}.png`);
      await fs.writeFile(htmlPath, spec.html, 'utf8');

      const width = spec.width ?? 1440;
      const height = spec.height ?? 900;
      const page = await browser.newPage({ viewport: { width, height } });
      await page.goto(`file:///${htmlPath.replace(/\\/g, '/')}`, {
        waitUntil: 'networkidle',
      });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      await page.screenshot({ path: pngPath, fullPage: true });
      await page.close();
      console.log(`Saved ${folderName}/${screenName}.png`);
    }
  } finally {
    await browser.close();
  }
}

export function whatsappSvg(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;
}

export function searchSvg(size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
}

export function menuSvg(size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
}
