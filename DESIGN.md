# SnapRead design direction

A paper-first utility for turning a batch of photos into text. The upload panel is the product, so the page stays short and puts it in the first screen.

## Decisions

- **Color:** warm paper, dark ink, and one orange signal color. Orange marks the headline emphasis, the upload action, and active progress. Semantic green and red appear only on real states.
- **Layout:** two-column hero on desktop, stacked on mobile. The upload panel sits on the right; batch results appear directly below once files are added. No marketing sections repeat what the tool already shows.
- **Typography:** Newsreader for the headline and result headings gives the page an editorial, paper-like voice. Manrope carries controls and labels. Monospace is reserved for OCR text, where alignment matters.
- **Surfaces:** the upload panel is the only persistent elevated surface. Result cards use borders and sit flat. The drag overlay and toast lift only because they float above the page.
- **Radii:** 24px for the upload panel, 16px for drop targets, 10px for controls, 6px for status labels. Shape follows role instead of making everything a pill.
- **Icons:** only for actions and states that benefit from a mark: upload, add, remove, copy, download, retry, clear, and alerts. Decorative badges, sparkles, and checkmark bullets are omitted.
- **Motion:** loading and processing feedback only. No looping decoration. Reduced-motion preferences remove non-essential motion.
- **Copy:** short, direct, and honest about what runs where. No invented metrics, fake receipt data, or decorative labels.

## Tokens

```css
:root {
  --paper: #f5f1e7;
  --paper-deep: #ebe4d5;
  --surface: #fffdf8;
  --ink: #14231d;
  --ink-soft: #38473f;
  --muted: #5f6a63;
  --line: #ddd5c5;
  --line-strong: #c7bca9;
  --accent: #d64a1e;
  --accent-deep: #ad3510;
  --accent-soft: #f6e0d5;
  --mint: #d9f0e0;
  --mint-deep: #1f6847;
  --danger: #b43a2e;
  --danger-soft: #fbe5e0;
}
```
