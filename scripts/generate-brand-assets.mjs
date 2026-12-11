import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')

/**
 * Build the geometric Mount Fuji + dusk coral-sun SVG icon.
 * @param {object} opts
 * @param {boolean} opts.rounded - Add rounded-square clipping for browser tab / favicon usage
 * @param {boolean} opts.maskable - Keep all emblem geometry comfortably inside the inner 68% safe zone on solid #100f1c
 */
function buildIconSvg({ rounded = false, maskable = false } = {}) {
  const clipDef = rounded
    ? `<clipPath id="tile-clip"><rect x="16" y="16" width="480" height="480" rx="108" /></clipPath>`
    : ''
  const outerBorder = rounded
    ? `<rect x="16" y="16" width="480" height="480" rx="108" fill="none" stroke="#3a304a" stroke-width="8" />`
    : ''
  const clipAttr = rounded ? ' clip-path="url(#tile-clip)"' : ''

  // For maskable icons, scale the inner artwork to ~0.68 centered at (256, 256)
  // so Android's 80% circle/squircle safe zone never clips any peak or sun halo.
  const artTransform = maskable
    ? 'translate(256 266) scale(0.66) translate(-256 -278)'
    : rounded
      ? 'translate(256 266) scale(0.84) translate(-256 -278)'
      : 'translate(256 268) scale(0.88) translate(-256 -278)'

  const skyRect = maskable
    ? `<rect width="512" height="512" fill="#100f1c" />
       <circle cx="256" cy="256" r="220" fill="url(#maskable-glow)" />`
    : `<rect width="512" height="512" fill="url(#sky-grad)" />`

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="Japan Visa Predictions emblem">
  <defs>
    <linearGradient id="sky-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#100f1c" />
      <stop offset="58%" stop-color="#191429" />
      <stop offset="100%" stop-color="#271c3c" />
    </linearGradient>
    <radialGradient id="maskable-glow" cx="56%" cy="44%" r="54%">
      <stop offset="0%" stop-color="#2a1e3f" stop-opacity="0.95" />
      <stop offset="65%" stop-color="#171326" stop-opacity="0.7" />
      <stop offset="100%" stop-color="#100f1c" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="sun-halo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#f4b099" stop-opacity="0.45" />
      <stop offset="55%" stop-color="#c3a3ff" stop-opacity="0.14" />
      <stop offset="100%" stop-color="#100f1c" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="sun-fill" x1="25%" y1="15%" x2="80%" y2="85%">
      <stop offset="0%" stop-color="#ffd2bd" />
      <stop offset="55%" stop-color="#f4b099" />
      <stop offset="100%" stop-color="#e48e79" />
    </linearGradient>
    <linearGradient id="fuji-body" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stop-color="#382c57" />
      <stop offset="48%" stop-color="#251d3d" />
      <stop offset="100%" stop-color="#161124" />
    </linearGradient>
    <linearGradient id="snow-grad" x1="40%" y1="0%" x2="65%" y2="100%">
      <stop offset="0%" stop-color="#fff7f4" />
      <stop offset="55%" stop-color="#f4eef9" />
      <stop offset="100%" stop-color="#d8c8ee" />
    </linearGradient>
    <linearGradient id="horizon-glow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#c3a3ff" stop-opacity="0" />
      <stop offset="50%" stop-color="#c3a3ff" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#f4b099" stop-opacity="0.25" />
    </linearGradient>
    ${clipDef}
  </defs>

  <g${clipAttr}>
    ${skyRect}

    <g transform="${artTransform}">
      <!-- Dusk ambient sun halo -->
      <circle cx="318" cy="186" r="144" fill="url(#sun-halo)" />

      <!-- Warm coral rising sun -->
      <circle cx="318" cy="186" r="66" fill="url(#sun-fill)" />

      <!-- Subtle lilac dusk cloud wisps -->
      <rect x="82" y="218" width="112" height="10" rx="5" fill="#c3a3ff" opacity="0.22" />
      <rect x="364" y="232" width="70" height="8" rx="4" fill="#f4b099" opacity="0.24" />

      <!-- Mount Fuji main silhouette with smooth tapered base -->
      <path
        d="M 52 406 C 122 368 176 296 220 206 C 228 190 238 188 256 188 C 274 188 284 190 292 206 C 336 296 390 368 460 406 C 466 410 464 416 456 416 L 56 416 C 48 416 46 410 52 406 Z"
        fill="url(#fuji-body)"
      />

      <!-- Subtle lilac ridge rim highlight -->
      <path
        d="M 96 382 C 150 340 192 280 223 210 C 230 194 239 192 256 192 C 273 192 282 194 289 210 C 320 280 362 340 416 382"
        fill="none"
        stroke="#c3a3ff"
        stroke-opacity="0.3"
        stroke-width="3.5"
        stroke-linecap="round"
      />

      <!-- Crisp Mount Fuji snowcap -->
      <path
        d="M 222 204 C 229 190 239 188 256 188 C 273 188 283 190 290 204 C 304 234 320 262 334 282 L 306 266 L 289 292 L 266 264 L 248 290 L 226 263 L 194 284 C 204 262 214 234 222 204 Z"
        fill="url(#snow-grad)"
      />

      <!-- Soft coral dusk reflection on right snow slope -->
      <path
        d="M 264 189 C 277 190 284 193 290 204 C 304 234 320 262 334 282 L 306 266 L 289 292 L 274 274 Z"
        fill="#f4b099"
        opacity="0.24"
      />

      <!-- Clean horizon glow accent -->
      <line
        x1="78"
        y1="416"
        x2="434"
        y2="416"
        stroke="url(#horizon-glow)"
        stroke-width="4"
        stroke-linecap="round"
      />
    </g>
  </g>
  ${outerBorder}
</svg>
`
}

function buildSocialBannerHtml(fujiDataUri) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  html, body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #100f1c;
    color: #f4eef9;
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    position: relative;
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #100f1c;
  }
  .fuji-bg {
    position: absolute;
    inset: 0;
    background-image: url('${fujiDataUri}');
    background-position: 82% 50%;
    background-size: cover;
    background-repeat: no-repeat;
    filter: saturate(1.1) contrast(1.04);
  }
  .overlay {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(
        96deg,
        #100f1c 0%,
        #100f1c 36%,
        rgba(16, 15, 28, 0.93) 49%,
        rgba(20, 16, 34, 0.56) 65%,
        rgba(22, 17, 33, 0.14) 82%,
        rgba(16, 15, 28, 0.18) 100%
      ),
      linear-gradient(
        180deg,
        rgba(16, 15, 28, 0.24) 0%,
        rgba(16, 15, 28, 0) 35%,
        rgba(16, 15, 28, 0.55) 100%
      );
  }
  .accent-glow {
    position: absolute;
    left: -120px;
    top: -120px;
    width: 560px;
    height: 460px;
    background: radial-gradient(ellipse at center, rgba(195, 163, 255, 0.14) 0%, rgba(16, 15, 28, 0) 70%);
    pointer-events: none;
  }
  .frame {
    position: absolute;
    inset: 18px;
    border: 1px solid rgba(195, 163, 255, 0.16);
    border-radius: 20px;
    pointer-events: none;
  }
  .content {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    width: 720px;
    height: 100%;
    padding: 52px 48px 46px 64px;
  }
  .brand-pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    width: fit-content;
    padding: 8px 16px 8px 10px;
    border: 1px solid rgba(195, 163, 255, 0.28);
    border-radius: 999px;
    background: rgba(26, 22, 40, 0.86);
    box-shadow: 0 6px 24px rgba(8, 6, 18, 0.45);
  }
  .brand-mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: 1px solid #5a4058;
    background: #211727;
  }
  .brand-mark-dot {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: #f4b099;
    box-shadow: 0 0 10px rgba(244, 176, 153, 0.65);
  }
  .brand-pill-text {
    color: #e6dcf5;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  .headline-group {
    margin-top: 22px;
  }
  h1 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 64px;
    font-weight: 400;
    line-height: 1.04;
    letter-spacing: -0.032em;
    color: #f4eef9;
    text-shadow: 0 4px 28px rgba(10, 8, 22, 0.65);
  }
  .subtitle {
    margin-top: 16px;
    color: #d6cae6;
    font-size: 24px;
    font-weight: 450;
    line-height: 1.35;
    letter-spacing: -0.012em;
    max-width: 580px;
  }
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 24px;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border: 1px solid #3a304a;
    border-radius: 999px;
    background: rgba(26, 22, 40, 0.88);
    color: #eee5f8;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: -0.005em;
  }
  .badge-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #c3a3ff;
  }
  .badge-dot.coral {
    background: #f4b099;
  }
  .chart-card {
    margin-top: 22px;
    width: 500px;
    padding: 16px 20px 14px;
    border: 1px solid #3a304a;
    border-radius: 16px;
    background: rgba(26, 22, 40, 0.86);
    box-shadow: 0 12px 32px rgba(8, 6, 18, 0.45);
  }
  .chart-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }
  .chart-card-title {
    font-size: 12px;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #b9afc9;
  }
  .chart-legend {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 12px;
    color: #d6cae6;
  }
  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .legend-swatch {
    width: 14px;
    height: 3px;
    border-radius: 2px;
  }
  .footer {
    display: flex;
    align-items: center;
    gap: 10px;
    color: #b9afc9;
    font-family: ui-monospace, 'SF Mono', Menlo, Monaco, Consolas, monospace;
    font-size: 16px;
    font-weight: 500;
    letter-spacing: 0.01em;
  }
  .footer-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #f4b099;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="fuji-bg"></div>
    <div class="overlay"></div>
    <div class="accent-glow"></div>
    <div class="frame"></div>

    <div class="content">
      <div>
        <div class="brand-pill">
          <span class="brand-mark"><span class="brand-mark-dot"></span></span>
          <span class="brand-pill-text">Japan Visa Predictions</span>
        </div>

        <div class="headline-group">
          <h1>Japan Visa Predictions</h1>
          <p class="subtitle">Processing Time Forecasts for Japan Immigration</p>
        </div>

        <div class="badges">
          <span class="badge"><span class="badge-dot coral"></span>Official e-Stat Data</span>
          <span class="badge"><span class="badge-dot"></span>Tokyo, Osaka, Nagoya &amp; All Offices</span>
          <span class="badge"><span class="badge-dot coral"></span>Updated Monthly</span>
        </div>

        <div class="chart-card">
          <div class="chart-card-head">
            <span class="chart-card-title">Backlog Burn-Down Outlook</span>
            <div class="chart-legend">
              <span class="legend-item">
                <span class="legend-swatch" style="background:#c3a3ff;"></span>Average pace
              </span>
              <span class="legend-item">
                <span class="legend-swatch" style="background:#f4b099;"></span>Weighted pace
              </span>
            </div>
          </div>
          <svg viewBox="0 0 460 76" width="460" height="76" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="curve-fill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#c3a3ff" stop-opacity="0.22" />
                <stop offset="100%" stop-color="#c3a3ff" stop-opacity="0" />
              </linearGradient>
            </defs>
            <!-- Subtle horizontal gridlines -->
            <line x1="0" y1="12" x2="460" y2="12" stroke="#3a304a" stroke-width="1" stroke-dasharray="3 4" />
            <line x1="0" y1="38" x2="460" y2="38" stroke="#3a304a" stroke-width="1" stroke-dasharray="3 4" />
            <line x1="0" y1="64" x2="460" y2="64" stroke="#3a304a" stroke-width="1" />

            <!-- Subtle shaded area under average curve -->
            <path d="M 8 12 C 96 18 190 36 376 64 L 8 64 Z" fill="url(#curve-fill)" />

            <!-- Observed solid actual segment -->
            <path d="M 8 12 C 58 14 106 20 156 29" fill="none" stroke="#f4eef9" stroke-width="3" stroke-linecap="round" />

            <!-- Average predicted burn-down -->
            <path d="M 156 29 C 228 41 304 53 376 64" fill="none" stroke="#c3a3ff" stroke-width="3" stroke-dasharray="7 5" stroke-linecap="round" />

            <!-- Weighted predicted burn-down -->
            <path d="M 156 29 C 242 39 332 52 426 64" fill="none" stroke="#f4b099" stroke-width="3" stroke-linecap="round" />

            <!-- Key points -->
            <circle cx="156" cy="29" r="4.5" fill="#f4eef9" />
            <circle cx="376" cy="64" r="5" fill="#c3a3ff" />
            <circle cx="426" cy="64" r="5.5" fill="#f4b099" />
          </svg>
        </div>
      </div>

      <div class="footer">
        <span class="footer-dot"></span>
        <span>jpvisapredict.com</span>
      </div>
    </div>
  </div>
</body>
</html>`
}

/**
 * Pack an array of PNG buffers into a valid multi-size ICO file (PNG-in-ICO format).
 * @param {Array<{ size: number, data: Buffer }>} entries
 * @returns {Buffer}
 */
function buildIcoBuffer(entries) {
  const headerSize = 6
  const dirEntrySize = 16
  const header = Buffer.alloc(headerSize)
  header.writeUInt16LE(0, 0) // Reserved
  header.writeUInt16LE(1, 2) // Type: 1 = ICO
  header.writeUInt16LE(entries.length, 4)

  const dirBuffers = []
  let offset = headerSize + dirEntrySize * entries.length

  for (const { size, data } of entries) {
    const dir = Buffer.alloc(dirEntrySize)
    dir.writeUInt8(size >= 256 ? 0 : size, 0) // width
    dir.writeUInt8(size >= 256 ? 0 : size, 1) // height
    dir.writeUInt8(0, 2) // color palette
    dir.writeUInt8(0, 3) // reserved
    dir.writeUInt16LE(1, 4) // color planes
    dir.writeUInt16LE(32, 6) // bits per pixel
    dir.writeUInt32LE(data.length, 8) // image data size
    dir.writeUInt32LE(offset, 12) // image data offset
    dirBuffers.push(dir)
    offset += data.length
  }

  return Buffer.concat([header, ...dirBuffers, ...entries.map((e) => e.data)])
}

function readPngDimensions(buffer) {
  // PNG signature is 8 bytes, IHDR chunk length (4) + 'IHDR' (4), then width (4) & height (4) big-endian
  const width = buffer.readUInt32BE(16)
  const height = buffer.readUInt32BE(20)
  return { width, height }
}

async function renderSvgToPng(page, svgMarkup, size, omitBackground = false) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(
    `<!doctype html><html><head><style>*{margin:0;padding:0;box-sizing:border-box;}html,body{width:${size}px;height:${size}px;overflow:hidden;background:transparent;}svg{display:block;width:${size}px;height:${size}px;}</style></head><body>${svgMarkup}</body></html>`,
    { waitUntil: 'load' }
  )
  return page.screenshot({
    type: 'png',
    omitBackground,
    clip: { x: 0, y: 0, width: size, height: size },
  })
}

async function main() {
  const iconsDir = path.join(rootDir, 'public', 'icons')
  await mkdir(iconsDir, { recursive: true })

  const fujiWebp = await readFile(
    path.join(rootDir, 'public', 'assets', 'fuji-dusk.webp')
  )
  const fujiDataUri = `data:image/webp;base64,${fujiWebp.toString('base64')}`

  // 1. Write vector app/icon.svg
  const roundedIconSvg = buildIconSvg({ rounded: true, maskable: false })
  const fullBleedIconSvg = buildIconSvg({ rounded: false, maskable: false })
  const maskableIconSvg = buildIconSvg({ rounded: false, maskable: true })

  const iconSvgPath = path.join(rootDir, 'app', 'icon.svg')
  await writeFile(iconSvgPath, roundedIconSvg, 'utf8')

  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ deviceScaleFactor: 1 })
    const page = await context.newPage()

    // 2. Render icons
    const iconTargets = [
      {
        file: path.join(rootDir, 'app', 'apple-touch-icon.png'),
        svg: fullBleedIconSvg,
        size: 180,
      },
      {
        file: path.join(rootDir, 'public', 'apple-touch-icon.png'),
        svg: fullBleedIconSvg,
        size: 180,
      },
      {
        file: path.join(iconsDir, 'icon-192.png'),
        svg: fullBleedIconSvg,
        size: 192,
      },
      {
        file: path.join(iconsDir, 'icon-512.png'),
        svg: fullBleedIconSvg,
        size: 512,
      },
      {
        file: path.join(iconsDir, 'icon-maskable-512.png'),
        svg: maskableIconSvg,
        size: 512,
      },
    ]

    for (const target of iconTargets) {
      const png = await renderSvgToPng(page, target.svg, target.size, false)
      await writeFile(target.file, png)
      const dims = readPngDimensions(png)
      console.log(
        `Generated ${path.relative(rootDir, target.file)}: ${dims.width}x${dims.height} (${png.length} bytes)`
      )
    }

    // 3. Render multi-size app/favicon.ico (16x16, 32x32, 48x48)
    const icoEntries = []
    for (const size of [16, 32, 48]) {
      const data = await renderSvgToPng(page, roundedIconSvg, size, true)
      icoEntries.push({ size, data })
    }
    const icoBuffer = buildIcoBuffer(icoEntries)
    const faviconPath = path.join(rootDir, 'app', 'favicon.ico')
    await writeFile(faviconPath, icoBuffer)
    console.log(
      `Generated ${path.relative(rootDir, faviconPath)}: frames 16, 32, 48 (${icoBuffer.length} bytes)`
    )

    // 4. Render 1200x630 OpenGraph & Twitter banners
    await page.setViewportSize({ width: 1200, height: 630 })
    await page.setContent(buildSocialBannerHtml(fujiDataUri), {
      waitUntil: 'load',
    })
    const bannerPng = await page.screenshot({
      type: 'png',
      clip: { x: 0, y: 0, width: 1200, height: 630 },
    })
    const bannerDims = readPngDimensions(bannerPng)

    for (const name of ['opengraph-image.png', 'twitter-image.png']) {
      const outPath = path.join(rootDir, 'app', name)
      await writeFile(outPath, bannerPng)
      console.log(
        `Generated ${path.relative(rootDir, outPath)}: ${bannerDims.width}x${bannerDims.height} (${bannerPng.length} bytes)`
      )
    }
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
