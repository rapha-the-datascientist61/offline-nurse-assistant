// One-shot rasteriser: takes the source SVGs in assets/ and writes the PNGs
// Expo needs. Run via `npm run icon:generate`. Pure-JS — no native build step.
//
// The committed PNGs in assets/ are the source of truth at build time;
// this script just regenerates them when the SVGs change.

import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = resolve(ROOT, 'assets');

const TEAL = '#0F766E';

function render(svgPath, outPath, { width, background } = {}) {
  const svg = readFileSync(svgPath, 'utf8');
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: width ?? 1024 },
    background: background ?? 'rgba(0,0,0,0)',
  });
  const png = resvg.render().asPng();
  writeFileSync(outPath, png);
  console.log(`✓ wrote ${outPath} (${png.byteLength} bytes)`);
}

// Main square icon — opaque teal background
render(
  resolve(ASSETS, 'icon.svg'),
  resolve(ASSETS, 'icon.png'),
  { width: 1024 }
);

// Splash — same artwork as the main icon, sits on the splash bg
render(
  resolve(ASSETS, 'icon.svg'),
  resolve(ASSETS, 'splash-icon.png'),
  { width: 1024 }
);

// Android adaptive icon — foreground (transparent), background (solid teal), monochrome
render(
  resolve(ASSETS, 'icon-foreground.svg'),
  resolve(ASSETS, 'android-icon-foreground.png'),
  { width: 1024 }
);

// Background is just a solid teal square — render the foreground SVG over teal
// by setting the resvg background and stripping the foreground (use a blank
// SVG so we get a pure-color PNG).
{
  const blank = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"></svg>`;
  const png = new Resvg(blank, {
    fitTo: { mode: 'width', value: 1024 },
    background: TEAL,
  })
    .render()
    .asPng();
  writeFileSync(resolve(ASSETS, 'android-icon-background.png'), png);
  console.log(`✓ wrote android-icon-background.png (${png.byteLength} bytes)`);
}

// Monochrome — same shapes, drawn in white on transparent. The foreground SVG
// already meets this spec (it's pure white on transparent), so we reuse it.
render(
  resolve(ASSETS, 'icon-foreground.svg'),
  resolve(ASSETS, 'android-icon-monochrome.png'),
  { width: 1024 }
);

console.log('\nDone. Commit the regenerated PNGs alongside the SVGs.');
