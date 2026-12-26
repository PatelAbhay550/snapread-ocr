# SnapRead

Bulk image OCR that runs in the browser. Upload several receipt, note or label photos at once and get clean, editable text for each one.

**Live:** [snapread-ocr.vercel.app](https://snapread-ocr.vercel.app)

No account. No server upload. Just text.

## Features

- **Batch upload:** drag and drop or browse for up to 20 images at once (PNG, JPG, WEBP, BMP, GIF; 15 MB max each).
- **Per-image progress:** watch every image move from queued to reading to done.
- **Editable results:** fix OCR mistakes directly in each result before exporting.
- **One-click export:** copy or download a single result, or copy/download the whole batch as one `.txt` file.
- **Multiple languages:** English, Hindi, Spanish, French, German and Portuguese.
- **Private by design:** OCR runs locally in a Web Worker. Images never leave the device.

## Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Tesseract.js](https://tesseract.js.org/) for browser-based OCR
- [Lucide](https://lucide.dev/) for action icons
- Local Manrope and Newsreader fonts via Fontsource

## Run locally

You need Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To check the production build:

```bash
npm run build
npm run preview
```

## How it works

1. Files are read with `URL.createObjectURL` and shown as thumbnails. They are not sent to an API.
2. A single Tesseract.js worker processes the queue one image at a time.
3. Progress messages from the worker update each result card.
4. The extracted text is kept in React state, where it can be edited, copied or downloaded.

The Tesseract.js worker, WebAssembly core and language data are downloaded from jsDelivr the first time OCR runs. The browser caches the language data after that. An internet connection is needed for that first engine download.

## Project structure

```text
src/
  App.tsx                  Page layout, upload input, drag/drop, copy and download actions
  components/
    UploadPanel.tsx        Upload and drop area, language picker
    ResultCard.tsx         Thumbnail, OCR status, editable text and export buttons
  hooks/
    useOcrQueue.ts         OCR worker lifecycle, file validation and processing queue
  types.ts                 Shared types, limits and language list
  styles.css               Responsive styles and motion
public/
  robots.txt               Crawl rules and sitemap reference
  sitemap.xml              Sitemap for the live URL
  og-image.jpg             Social share image (generated at build time)
scripts/
  build-og-image.mjs       Builds og-image.jpg from the text parts in og-image/
  og-image/                Base64 parts for the social share image
DESIGN.md                  Visual direction and design tokens
SEO.md                     SEO audit, keyword target and checks
```

## Deploy to Vercel

This is a static Vite app. Vercel detects the settings automatically:

- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`

Or use the CLI:

```bash
npm i -g vercel
vercel
vercel --prod
```

## License

[MIT](LICENSE)

Built with [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache-2.0).
