# SnapRead SEO audit

Audit date: 2026-12-26

## Target search intent

Primary query: `image to text OCR`

Related queries:

- `free image to text`
- `browser OCR`
- `image to text without upload`
- `receipt to text`

The page already serves this intent with a working tool. The changes below make that clear to search engines and help the page earn clicks without changing the core upload flow.

## Findings before changes

| Area | Issue | Priority |
|------|-------|----------|
| Crawlability | `/robots.txt` returned 404. | High |
| Indexation | `/sitemap.xml` returned 404. | High |
| Indexation | No canonical link. | High |
| On-page | Title put the unknown brand first and did not include the primary query. The old title also used an em dash. | High |
| On-page | Meta description was 113 characters and did not include the primary query or a clear action. | Medium |
| On-page | H1 did not include the target concept. | Medium |
| Content | The page had little explanatory copy and no follow-up answers. | Medium |
| Social | No `og:url`, `og:image`, or Twitter card tags. | Medium |
| Structured data | No JSON-LD. | Medium |
| Trust | No visible explanation of limits, privacy, or OCR accuracy. | Medium |

## Changes made

- Added `public/robots.txt` with a sitemap reference.
- Added `public/sitemap.xml` with the canonical home URL.
- Added a self-referencing canonical URL, robots meta tag, Open Graph tags, and Twitter card tags in `index.html`.
- Added a 1200 by 630 social image at `public/og-image.jpg`.
- Changed the title to `Free Image to Text OCR in Your Browser | SnapRead` (49 characters) and the meta description to 160 characters.
- Changed the H1 to `Image to text, read in seconds.` and added `image OCR` to the first paragraph.
- Added a short FAQ section with six questions about use, privacy, price, formats, export, and accuracy. This content gives the page useful depth and matches the structured data.
- Added JSON-LD with `WebSite`, `WebApplication`, and `FAQPage` nodes.
- Added the live site, robots, sitemap, social image, and this audit to the README project structure.

## Checks

- `npm run build` passes.
- JSON-LD parses and contains all three nodes and six FAQ entries.
- No em dashes in the changed copy.
- Desktop 1440px and mobile 390px show no horizontal overflow.
- FAQ items open and close with native `<details>` controls.
- Live production checks are recorded in the pull request that merged this work.

## Not measured

PageSpeed Insights returned a daily quota error. Lighthouse could not start locally because the container has no Chrome system libraries. Search Console and Bing Webmaster Tools are not connected. Field Core Web Vitals, index status, and query performance are therefore unmeasured. Submit the sitemap in both tools after deploy and review field data after 28 days.

## Next content opportunities

These are follow-up ideas only. They are not part of this change.

- A receipt to text guide that shows how to get the clearest photo before OCR.
- A screenshot to text guide for desktop and mobile users.
- A page that explains how browser OCR keeps images on the device.
