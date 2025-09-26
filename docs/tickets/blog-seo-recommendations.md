# Cardaroo Blog SEO Audit & Recommendations

## Snapshot of the Current Setup

- Blog listing and detail pages already load Nuxt Content entries and expose key
  hero elements such as title, description, hero image, and tags, which
  establishes a solid baseline for
  discoverability.【F:frontend/app/pages/blog/index.vue†L1-L105】
  【F:frontend/app/pages/blog/[slug].vue†L54-L123】
- Front matter for existing posts includes optimized titles, descriptive
  summaries, topical tags, and alt text for the hero image, which are all
  positive SEO
  signals.【F:frontend/content/blog/01.global-handwashing-day-25.md†L1-L25】
  【F:frontend/content/blog/02.world-food-day-25.md†L1-L17】

## Key Opportunities

### 1. Strengthen Technical Metadata

- **Add canonical URLs** for both listing and article pages to avoid
  duplicate-content ambiguity once posts are shared or reprinted. Canonical tags
  can be set via `useHead` or extended `useSeoMeta` entries (e.g.,
  `link: [{ rel: 'canonical', href: canonicalUrl }]`).【F:frontend/app/pages/blog/index.vue†L17-L22】
  【F:frontend/app/pages/blog/[slug].vue†L35-L47】
- **Provide full Open Graph and Twitter card coverage**. Currently only title,
  description, and image are declared; specify `og:type: 'article'`, `og:url`,
  and platform-specific handles to unlock rich link previews on social
  platforms.【F:frontend/app/pages/blog/[slug].vue†L35-L47】
- **Emit article-level structured data (JSON-LD)** describing author, publish
  date, headline, image, and publisher. Nuxt's `useHead` supports injecting a
  `<script type="application/ld+json">` block that improves eligibility for rich
  results.【F:frontend/app/pages/blog/[slug].vue†L23-L47】
- **Surface publish metadata in HTML** (e.g., `<time datetime>` and meta tags
  for `article:published_time` and `article:tag`) so search engines can parse
  freshness and topical context.【F:frontend/app/pages/blog/[slug].vue†L35-L47】
  【F:frontend/content/blog/01.global-handwashing-day-25.md†L7-L15】

### 2. Expand Content Schema in Front Matter

- Introduce additional front matter properties—`author`, `readingTime`,
  `canonical`, `excerpt`, `relatedPosts`, and `faq`—and update the content
  schema accordingly so that every article contains richer data for both UX and
  SEO layers.【F:frontend/content/blog/01.global-handwashing-day-25.md†L1-L20】
  【F:frontend/content/blog/02.world-food-day-25.md†L1-L17】
  【F:frontend/content.config.ts†L1-L16】
- Encourage keyword-focused slugs and add optional `metaTitle`/`metaDescription`
  overrides for testing variant messaging without rewriting on-page
  copy.【F:frontend/content/blog/01.global-handwashing-day-25.md†L1-L22】

### 3. Improve Internal Linking & Navigation

- Add an "Related posts" module beneath each article that recommends other
  entries by shared tags. This keeps visitors exploring and distributes link
  equity across the blog.【F:frontend/app/pages/blog/[slug].vue†L95-L118】
- Include contextual in-line links inside the article body to relevant product
  pages or supporting resources to signal topical authority. The markdown
  content presently lacks internal references beyond the
  CTA.【F:frontend/content/blog/01.global-handwashing-day-25.md†L22-L82】
  【F:frontend/content/blog/02.world-food-day-25.md†L14-L56】
- Implement breadcrumb navigation (e.g., Home → Blog → Post) to clarify page
  hierarchy for both users and search
  engines.【F:frontend/app/pages/blog/[slug].vue†L54-L123】

### 4. Enhance On-Page Content Experience

- Generate a table of contents for posts longer than ~800 words to improve
  scannability and produce anchor links that Google can surface in
  sitelinks.【F:frontend/app/pages/blog/[slug].vue†L86-L93】
- Add "last updated" metadata and ensure the `<time>` element is present in the
  markup so freshness is
  explicit.【F:frontend/app/pages/blog/[slug].vue†L77-L83】
- Embed multimedia elements (video, interactive cards) when relevant and provide
  descriptive captions to increase engagement metrics.
- Consider appending an FAQ or Q&A section with schema support to capture People
  Also Ask opportunities, using front matter to define questions and
  answers.【F:frontend/content/blog/01.global-handwashing-day-25.md†L31-L82】

### 5. Performance & Image Delivery

- Serve hero images via an optimized image pipeline (`<NuxtImg>` with modifiers)
  to control dimensions and provide `srcset` for responsive delivery, improving
  LCP scores.【F:frontend/app/pages/blog/index.vue†L47-L60】
  【F:frontend/app/pages/blog/[slug].vue†L86-L93】
- Supply width/height attributes or aspect ratios to reduce layout shift on
  initial load.【F:frontend/app/pages/blog/index.vue†L53-L59】

### 6. Conversion Alignment

- Augment the existing CTA with event tracking (e.g., `data-analytics`
  attributes) and experiment with inline CTAs within the article body for
  readers who do not reach the footer
  module.【F:frontend/app/pages/blog/[slug].vue†L95-L111】

## Implementation Roadmap

1. Update the content schema (`content.config.ts`) to accept richer metadata,
   backfill existing posts, and expose new fields on listing/detail pages.
2. Extend the blog `[slug]` page to emit canonical links, structured data, and
   enhanced OG/Twitter metadata using the new front matter fields.
3. Add UX components for related posts, breadcrumbs, and optional table of
   contents; integrate responsive media handling across listings and article
   views.
4. Establish editorial guidelines covering keyword research, internal linking
   targets, and FAQ inclusion so new posts follow a consistent SEO playbook.
5. Monitor impact via Google Search Console and analytics dashboards, adjusting
   metadata or CTA placements based on click-through and engagement trends.
