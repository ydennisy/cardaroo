# Automated Content Generation Pipeline — Implementation Plan

## Overview

Build an automated pipeline to generate SEO-optimised "what to write in a [X] card"
guides at scale, hosted under a new `/guides/what-to-write/` section on the frontend.
The pipeline uses an LLM (Claude) to produce MDX content with structured message
examples, generates hero images via the existing Gemini API, and applies humanisation
techniques to avoid AI-detection penalties and improve search rankings.

## Current State Analysis

- **Frontend**: Next.js 16 with static export, MDX blog under
  `frontend/src/content/blog/`. New `.mdx` files auto-discovered, rendered, and
  included in the sitemap. 5 existing blog posts about awareness days.
- **Image generation**: Existing
  [generate-blog-card.ts](backend/scripts/generate-blog-card.ts) script generates
  WebP hero images via Gemini API. Outputs to `assets/blog-cards/`.
- **Content**: Zero "what to write" guides. Every major competitor has 10-30+ of these.
- **SEO**: Basic meta tags, BlogPosting schema on blog posts, auto-generated sitemap.
  No BreadcrumbList schema, no dedicated content hub pages.

### Key Discoveries

- Every competitor (Moonpig, Hallmark, Thortful, American Greetings, Papier) publishes
  "what to write" guides with 100-150 message examples, 2,500-3,500 words, dual-axis
  categorisation (tone + recipient)
- Blog content lib at [blog.ts](frontend/src/lib/blog.ts) reads MDX from disk with
  gray-matter frontmatter — the same pattern works for guides with a separate content
  directory
- Existing [generate-blog-card.ts](backend/scripts/generate-blog-card.ts) already
  handles image generation and WebP optimisation — can be imported as a module
- The `@google/genai` SDK (1.42.0) is already a backend dependency; Claude/Anthropic
  SDK is not yet installed and will be needed for content generation
- Static export (`output: 'export'`) means all guide pages are pre-rendered at build
  time — no server-side concerns

## Desired End State

After this plan is complete:

- **New route**: `/guides/what-to-write/` hub page listing all guides
- **New route**: `/guides/what-to-write/[slug]` individual guide pages
- **Content lib**: `frontend/src/lib/guides.ts` reading from
  `frontend/src/content/guides/what-to-write/`
- **Generation script**: `backend/scripts/generate-guide.ts` — CLI to generate a single
  guide MDX file with hero image
- **Config file**: `backend/scripts/guide-config.yaml` — defines all occasions,
  recipient groups, tones, and generation parameters
- **Batch script**: `backend/scripts/generate-all-guides.ts` — reads config, loops
  through occasions, calls the single-guide script
- **10 initial guides**: Birthday, Thank You, Sympathy, Wedding, Anniversary,
  Congratulations, Get Well Soon, Christmas, Valentine's Day, Mother's Day
- **Schema markup**: Article + BreadcrumbList on each guide page
- **Navigation**: "Guides" link added to header alongside "Blog"
- **Hero images**: AI-generated unique WebP image per guide

### Verification

- `pnpm typecheck` passes across both frontend and backend
- `pnpm test` passes
- `pnpm --filter frontend build` completes (static export generates all guide pages)
- Manual: each guide page renders correctly with hero image, table of contents, message
  examples, and CTAs

## What We're NOT Doing

- **Not building occasion landing/browse pages** — those are a separate initiative
- **Not modifying the existing blog** — blog stays as-is, guides are a new section
- **Not adding recipient sub-pages** (e.g., `/guides/what-to-write/birthday-card/for-mum`) — that's a follow-up
- **Not adding milestone pages** (e.g., 30th birthday) — follow-up after general guides rank
- **Not adding a CMS or database** — content stays as MDX files in the repo
- **Not changing the card creation flow** — guides link to `/create` as a CTA
- **Not adding comments, search, or user-generated content**

## Implementation Approach

Six phases, each producing a testable checkpoint. Phases 1-3 are frontend (new section,
content lib, page components). Phase 4 is the generation script. Phase 5 is hero image
generation. Phase 6 is generating the initial batch of guides and deploying.

---

## Phase 1: Frontend Content Infrastructure

### Overview

Create the content directory, content reading library, and TypeScript types for guides.
This mirrors the existing blog infrastructure pattern.

### Changes Required

#### 1. Content Directory

Create `frontend/src/content/guides/what-to-write/` directory.

#### 2. Guide Content Library

**New file**: `frontend/src/lib/guides.ts`

Follows the same pattern as [blog.ts](frontend/src/lib/blog.ts) but reads from the
guides directory and supports additional frontmatter fields.

```typescript
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const GUIDES_DIR = path.join(process.cwd(), 'src/content/guides/what-to-write');

interface GuideSection {
  id: string;
  title: string;
}

interface Guide {
  slug: string;
  title: string;
  description: string;
  date: string;
  dateModified: string;
  occasion: string;
  tags: string[];
  image: string;
  imageAlt: string;
  sections: GuideSection[];
  content: string;
}

function getAllGuides(): Guide[] {
  if (!fs.existsSync(GUIDES_DIR)) return [];
  const files = fs.readdirSync(GUIDES_DIR).filter((f) => f.endsWith('.mdx'));
  const guides = files.map((file) => {
    const slug = file.replace(/\.mdx$/, '');
    const raw = fs.readFileSync(path.join(GUIDES_DIR, file), 'utf-8');
    const { data, content } = matter(raw);
    return {
      slug,
      title: String(data.title ?? ''),
      description: String(data.description ?? ''),
      date: String(data.date ?? ''),
      dateModified: String(data.dateModified ?? data.date ?? ''),
      occasion: String(data.occasion ?? ''),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      image: String(data.image ?? ''),
      imageAlt: String(data.imageAlt ?? ''),
      sections: Array.isArray(data.sections) ? data.sections : [],
      content,
    };
  });
  guides.sort((a, b) => (a.date > b.date ? -1 : 1));
  return guides;
}

function getGuideBySlug(slug: string): Guide | null {
  const filePath = path.join(GUIDES_DIR, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);
  return {
    slug,
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    date: String(data.date ?? ''),
    dateModified: String(data.dateModified ?? data.date ?? ''),
    occasion: String(data.occasion ?? ''),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    image: String(data.image ?? ''),
    imageAlt: String(data.imageAlt ?? ''),
    sections: Array.isArray(data.sections) ? data.sections : [],
    content,
  };
}
```

#### 3. Test MDX File

Create a placeholder test guide at
`frontend/src/content/guides/what-to-write/birthday-card.mdx` with the correct
frontmatter structure so we can verify the content lib works during development.
This will be replaced by the generated version in Phase 6.

```yaml
---
title: 'What to Write in a Birthday Card: 100+ Message Ideas'
description: 'Find the perfect words for any birthday card. 100+ ready-to-use messages grouped by tone and relationship.'
date: 2026-02-19
dateModified: 2026-02-19
occasion: birthday
tags: ['birthday', 'what to write', 'card messages', 'greetings']
image: '/guides/what-to-write/birthday-card.webp'
imageAlt: 'Colourful birthday card with balloons and confetti'
sections:
  - id: short-and-sweet
    title: Short and Sweet Birthday Messages
  - id: funny
    title: Funny Birthday Messages
  - id: heartfelt
    title: Heartfelt Birthday Messages
---

## Short and Sweet Birthday Messages {#short-and-sweet}

Placeholder content for development.
```

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter frontend typecheck` passes
- [x] `pnpm --filter frontend test` passes

---

## Phase 2: Frontend Guide Pages

### Overview

Create the hub page (`/guides/what-to-write/`) and individual guide page
(`/guides/what-to-write/[slug]`). Add Article + BreadcrumbList schema, table of
contents with anchor links, and occasion-specific CTAs.

### Changes Required

#### 1. Hub Page

**New file**: `frontend/src/app/guides/what-to-write/page.tsx`

- Route: `/guides/what-to-write/`
- Calls `getAllGuides()` from the guides lib
- Renders a grid of guide cards (similar to blog listing)
- H1: "What to Write in a Card: Guides for Every Occasion"
- Introductory paragraph establishing value
- Cards show: hero image, title, description, occasion tag
- Schema: WebPage + BreadcrumbList (Home > Guides > What to Write)

**Metadata**:

```typescript
const metadata: Metadata = {
  title: 'What to Write in a Card: Guides for Every Occasion',
  description:
    'Find the perfect words for any greeting card. Our guides include 100+ ready-to-use messages for birthdays, sympathy, weddings, and more.',
};
```

#### 2. Individual Guide Page

**New file**: `frontend/src/app/guides/what-to-write/[slug]/page.tsx`

Follow the same pattern as [blog/[slug]/page.tsx](frontend/src/app/blog/[slug]/page.tsx)
but with these additions:

- **Table of contents**: Generated from the `sections` frontmatter array. Renders
  anchor links at the top of the article that jump to each H2.
- **Breadcrumb**: Visual breadcrumb below the back link:
  `Home > Guides > What to Write > [Occasion] Card`
- **Schema**: Article + BreadcrumbList (3-item hierarchy)
- **CTA section**: Same "Feeling inspired? Create your card" CTA as blog posts
- **Related guides**: Links to 2-3 other guides at the bottom

```typescript
// Schema structure
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Article',
      headline: guide.title,
      description: guide.description,
      datePublished: guide.date,
      dateModified: guide.dateModified,
      image: `https://cardaroo.shop${guide.image}`,
      author: {
        '@type': 'Organization',
        name: 'Cardaroo',
        url: 'https://cardaroo.shop',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Cardaroo',
        url: 'https://cardaroo.shop',
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://cardaroo.shop' },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: 'https://cardaroo.shop/guides/what-to-write' },
        { '@type': 'ListItem', position: 3, name: guide.title },
      ],
    },
  ],
};
```

#### 3. Table of Contents Component

**New file**: `frontend/src/components/guides/table-of-contents.tsx`

Renders anchor links from the `sections` array. Only Hallmark does this among
competitors — it's high-impact differentiation that reduces bounce rate on long pages.

```tsx
interface TableOfContentsProps {
  sections: Array<{ id: string; title: string }>;
}

function TableOfContents({ sections }: TableOfContentsProps) {
  return (
    <nav aria-label="Table of contents" className="mb-8 rounded-lg border border-border bg-muted/30 p-6">
      <h2 className="font-display mb-3 text-lg font-semibold">In this guide</h2>
      <ol className="space-y-2">
        {sections.map((section, i) => (
          <li key={section.id}>
            <a href={`#${section.id}`} className="text-sm text-muted-foreground hover:text-primary">
              {i + 1}. {section.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
```

#### 4. Images Directory

Create `frontend/public/guides/what-to-write/` for guide hero images.

#### 5. Navigation Update

**File**: [header.tsx](frontend/src/components/layout/header.tsx)

Add a "Guides" link alongside "Blog" in both desktop and mobile navigation.

```tsx
// Desktop nav — add before Blog link:
<Link
  href="/guides/what-to-write"
  className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
>
  Guides
</Link>
```

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter frontend typecheck` passes
- [x] `pnpm --filter frontend test` passes
- [x] `pnpm --filter frontend build` completes (static export renders the placeholder
  guide)

#### Manual Verification

- [ ] `/guides/what-to-write/` renders the hub page with the placeholder guide card
- [ ] `/guides/what-to-write/birthday-card` renders the guide with table of contents,
  breadcrumb, schema, and CTA
- [ ] Navigation shows "Guides" link in header (desktop + mobile)
- [x] Sitemap includes the new guide URLs

---

## Phase 3: Guide MDX Content Template

### Overview

Define the exact MDX content structure that the generation script will produce. This is
the "contract" between the generator (Phase 4) and the renderer (Phase 2). The template
is based on cross-competitor analysis of Moonpig, Hallmark, Thortful, American
Greetings, and Papier.

### Content Template

Each guide MDX file follows this structure:

```mdx
---
title: 'What to Write in a [Occasion] Card: [N]+ Message Ideas'
description: 'Find the perfect words for your [occasion] card. [N]+ ready-to-use messages grouped by tone and relationship.'
date: YYYY-MM-DD
dateModified: YYYY-MM-DD
occasion: [occasion-slug]
tags: ['[occasion]', 'what to write', 'card messages', 'greetings']
image: '/guides/what-to-write/[occasion]-card.webp'
imageAlt: '[Descriptive alt text for the hero image]'
sections:
  - id: short-and-sweet
    title: Short and Sweet [Occasion] Messages
  - id: funny
    title: Funny [Occasion] Messages
  - id: heartfelt
    title: Heartfelt [Occasion] Messages
  - id: for-friends
    title: '[Occasion] Messages for Friends'
  - id: for-family
    title: '[Occasion] Messages for Family'
  - id: for-colleagues
    title: '[Occasion] Messages for Colleagues'
  - id: tips
    title: 'Tips for Personalising Your [Occasion] Card'
---

[Intro paragraph — 80-120 words. Emotional context for the occasion. Acknowledge the
challenge of finding the right words. Promise: copy-ready examples below.]

## Short and Sweet [Occasion] Messages {#short-and-sweet}

[Brief 2-3 sentence intro to the section]

1. [Message example]
2. [Message example]
...10-15 examples

## Funny [Occasion] Messages {#funny}

[Brief intro]

1. [Message example]
...10-15 examples

## Heartfelt [Occasion] Messages {#heartfelt}

[Brief intro]

1. [Message example]
...15-20 examples

## [Occasion] Messages for Friends {#for-friends}

[Brief intro]

1. [Message example]
...8-12 examples

## [Occasion] Messages for Family {#for-family}

[Brief intro]

### For Mum

1. [Message]
...5-8 examples

### For Dad

1. [Message]
...5-8 examples

### For Partner

1. [Message]
...5-8 examples

## [Occasion] Messages for Colleagues {#for-colleagues}

[Brief intro]

1. [Message example]
...8-10 examples

## Tips for Personalising Your [Occasion] Card {#tips}

[150-200 words of prose guidance. No numbered examples. Include a contextual link to
/create as a CTA.]
```

### Target Metrics Per Guide

| Metric | Target |
| --- | --- |
| Total words | 2,500-3,500 |
| Message examples | 100-150 |
| H2 sections | 6-8 |
| H3 sub-sections | 2-4 (under Family) |

### Occasion-Specific Adaptations

The section structure adapts to the occasion:

| Occasion | Adaptation |
| --- | --- |
| Sympathy | Replace tone sections with circumstance: "Loss of Parent", "Loss of Pet", "Sudden Loss". Add "What NOT to Write" section. |
| Wedding | Add "Wedding Card Etiquette" section before messages. Use formality axis (Casual/Formal/Funny) instead of pure tone. |
| Christmas | Add "Religious Christmas Messages" and "Non-Religious Christmas Messages" sections. |
| Thank You | Add "Thank You for a Gift" and "Thank You for Help" circumstance sections. |

### Success Criteria

This phase produces no code — it's a specification. Success is verified when Phase 4
produces output matching this template.

---

## Phase 4: Content Generation Script

### Overview

Build a CLI script and a config-driven batch runner that generates guide MDX files using
Claude. The script includes humanisation techniques embedded in the system prompt to
produce natural, high-quality content.

### Changes Required

#### 1. Install Anthropic SDK

Add `@anthropic-ai/sdk` as a dev dependency in the backend package:

```bash
pnpm --filter backend add -D @anthropic-ai/sdk
```

#### 2. Guide Configuration

**New file**: `backend/scripts/guide-config.yaml`

Defines all occasions and their generation parameters:

```yaml
defaults:
  messageCount: 120
  wordCount: 3000
  model: claude-sonnet-4-20250514

occasions:
  - slug: birthday-card
    occasion: Birthday
    label: birthday
    sections:
      - id: short-and-sweet
        title: Short and Sweet Birthday Messages
        count: 12
      - id: funny
        title: Funny Birthday Messages
        count: 12
      - id: heartfelt
        title: Heartfelt Birthday Messages
        count: 18
      - id: for-friends
        title: Birthday Messages for Friends
        count: 10
      - id: for-family
        title: Birthday Messages for Family
        count: 18
        subsections:
          - For Mum
          - For Dad
          - For Partner
      - id: for-colleagues
        title: Birthday Messages for Colleagues
        count: 10
      - id: milestone
        title: Milestone Birthday Messages
        count: 10
      - id: tips
        title: Tips for Personalising Your Birthday Card
        type: prose

  - slug: thank-you-card
    occasion: Thank You
    label: thank you
    sections:
      - id: short-and-sweet
        title: Short and Sweet Thank You Messages
        count: 12
      - id: heartfelt
        title: Heartfelt Thank You Messages
        count: 15
      - id: funny
        title: Funny Thank You Messages
        count: 10
      - id: for-a-gift
        title: Thank You Messages for a Gift
        count: 12
      - id: for-help
        title: Thank You Messages for Help or Support
        count: 10
      - id: for-colleagues
        title: Thank You Messages for Colleagues
        count: 10
      - id: tips
        title: Tips for Writing a Genuine Thank You
        type: prose

  - slug: sympathy-card
    occasion: Sympathy
    label: sympathy
    adaptations: |
      Use circumstance-of-loss as the primary taxonomy instead of tone.
      Include a "What NOT to Write in a Sympathy Card" section.
      Tone should be gentle and respectful throughout.
    sections:
      - id: general-condolences
        title: General Sympathy Messages
        count: 15
      - id: loss-of-parent
        title: Sympathy Messages for Loss of a Parent
        count: 12
      - id: loss-of-partner
        title: Sympathy Messages for Loss of a Partner
        count: 10
      - id: loss-of-child
        title: Sympathy Messages for Loss of a Child
        count: 8
      - id: loss-of-pet
        title: Sympathy Messages for Loss of a Pet
        count: 8
      - id: sudden-loss
        title: Sympathy Messages for a Sudden Loss
        count: 8
      - id: what-not-to-write
        title: What NOT to Write in a Sympathy Card
        type: prose
      - id: tips
        title: Tips for Writing a Sympathy Card
        type: prose

  - slug: wedding-card
    occasion: Wedding
    label: wedding
    adaptations: |
      Add an etiquette section before the messages covering: how to address a
      wedding card, when to send it, and whether to include money.
      Use formality as the primary grouping (Casual, Formal, Funny) rather than
      pure tone categories.
    sections:
      - id: etiquette
        title: Wedding Card Etiquette
        type: prose
      - id: casual
        title: Casual Wedding Messages
        count: 12
      - id: formal
        title: Formal Wedding Messages
        count: 12
      - id: funny
        title: Funny Wedding Messages
        count: 10
      - id: for-family
        title: Wedding Messages for Family Members
        count: 12
        subsections:
          - For a Sibling
          - For Your Child
      - id: for-friends
        title: Wedding Messages for Friends
        count: 10
      - id: for-colleagues
        title: Wedding Messages for Colleagues
        count: 8
      - id: tips
        title: Tips for Personalising Your Wedding Card
        type: prose

  - slug: anniversary-card
    occasion: Anniversary
    label: anniversary

  - slug: congratulations-card
    occasion: Congratulations
    label: congratulations

  - slug: get-well-soon-card
    occasion: Get Well Soon
    label: get well soon

  - slug: christmas-card
    occasion: Christmas
    label: Christmas
    adaptations: |
      Include both religious and non-religious message sections.
      Add a section for funny Christmas messages.

  - slug: valentines-day-card
    occasion: Valentine's Day
    label: Valentine's Day
    adaptations: |
      Group by relationship stage: new relationship, long-term partner, spouse.
      Include both romantic and lighthearted/funny messages.

  - slug: mothers-day-card
    occasion: Mother's Day
    label: Mother's Day
    adaptations: |
      Include sections for: biological mum, stepmum, mother-in-law, grandmother,
      and someone who is like a mum.

# Occasions to add in future batches:
# - fathers-day-card
# - new-baby-card
# - new-home-card
# - retirement-card
# - graduation-card
# - good-luck-card
# - leaving-card
# - engagement-card
# - easter-card
```

For occasions without explicit `sections` defined (anniversary, congratulations, get
well soon), the script uses a default section template matching the birthday structure,
substituting the occasion name.

#### 3. Single Guide Generation Script

**New file**: `backend/scripts/generate-guide.ts`

CLI: `pnpm --filter backend script:generate-guide birthday-card`

This is the core generation script. It:

1. Reads the occasion config from `guide-config.yaml`
2. Builds a system prompt with humanisation rules (see below)
3. Calls Claude to generate the MDX content
4. Writes the MDX file to `frontend/src/content/guides/what-to-write/[slug].mdx`
5. Generates frontmatter from the config

**System prompt structure** (the humanisation rules are critical):

```
You are a greeting card copywriter for Cardaroo, a UK-based custom greeting
card company. You write warm, practical guides helping people find the right
words for their cards.

VOICE AND STYLE RULES:
- Write in British English (colour, personalise, mum not mom)
- Use a warm, conversational tone — like a thoughtful friend giving advice
- Vary sentence length dramatically: mix very short sentences (3-5 words)
  with longer flowing ones (20-30 words). Never write three sentences of
  similar length in a row.
- Start sentences with different words. Never begin consecutive sentences
  with the same word or pattern.
- Use contractions naturally (you're, it's, they'll, won't, can't)
- Include occasional rhetorical questions
- Reference specific UK cultural touchpoints where natural (Sunday roast,
  cuppa, bank holidays, etc.)

LANGUAGE TO AVOID (these are AI writing tells):
- Never use: "delve", "tapestry", "landscape", "multifaceted", "holistic",
  "synergy", "leverage", "paradigm", "robust", "streamline", "cutting-edge",
  "game-changer", "in today's world", "in the realm of", "it's important to
  note", "whether you're", "at the end of the day", "without further ado"
- Never start with "In a world where..." or "When it comes to..."
- Avoid list-style intros like "Here are X ways to..."
- Don't use filler phrases: "It goes without saying", "Needless to say",
  "As we all know"
- Never use the word "explore" as a verb for reading/learning
- Don't use em dashes more than twice per guide

MESSAGE EXAMPLE RULES:
- Each message must be 1-3 sentences (greeting card length, not letter length)
- Messages must be distinct — no two should express the same sentiment with
  different words
- Include messages that reference specific situations (e.g., "Hope the new
  job is treating you well" rather than just "Congratulations on your
  achievement")
- Mix tones within sections: not every "funny" message needs a punchline,
  some can be wryly observational
- At least 20% of messages should feel specific enough that someone would
  say "that's exactly what I wanted to say"
- Do NOT number the messages or use bullet points — present each message as
  a standalone paragraph in its own blockquote

STRUCTURAL RULES:
- Each H2 section needs a 2-3 sentence intro before the messages
- The intro paragraph should be 80-120 words
- The "Tips" section should be 150-200 words of genuine advice, not generic
  platitudes
- Include one natural mention of Cardaroo in the tips section with a link to
  /create
- H2 headings must include an {#anchor-id} suffix for table of contents links

OUTPUT FORMAT:
- Output valid MDX (Markdown with no JSX components)
- Do NOT include frontmatter — it will be added separately
- Do NOT include the H1 title — it comes from frontmatter
- Start directly with the intro paragraph
```

**Humanisation techniques embedded in the pipeline**:

| Technique | Implementation |
| --- | --- |
| Burstiness (varied sentence length) | Explicit instruction in system prompt + post-generation check |
| Specific details over generic | Prompt requires UK cultural references and situational specificity |
| AI-tell word blacklist | 30+ banned words/phrases in system prompt |
| Contraction usage | Required in system prompt |
| Voice consistency | Persona definition ("thoughtful friend") with specific preferences |
| Structural variety | Different section intros, not all following the same pattern |
| E-E-A-T signals | Author attribution in schema, tips section with genuine advice |
| Unique message formatting | Blockquotes instead of numbered lists (differentiates from competitors) |

#### 4. Batch Generation Script

**New file**: `backend/scripts/generate-all-guides.ts`

CLI: `pnpm --filter backend script:generate-all-guides`

Reads `guide-config.yaml`, loops through all occasions, calls `generate-guide.ts` for
each with a delay between calls to respect rate limits.

```typescript
// Pseudocode:
import { parse } from 'yaml';
import { generateGuide } from './generate-guide.js';

async function main() {
  const config = parse(fs.readFileSync('scripts/guide-config.yaml', 'utf-8'));

  for (const occasion of config.occasions) {
    console.log(`generating guide: ${occasion.slug}`);
    await generateGuide(occasion, config.defaults);
    // 5-second delay between generations to respect rate limits
    await new Promise((r) => setTimeout(r, 5000));
  }
}
```

#### 5. Package.json Scripts

**File**: [backend/package.json](backend/package.json)

Add new script entries:

```json
"script:generate-guide": "tsx --env-file=.env scripts/generate-guide.ts",
"script:generate-all-guides": "tsx --env-file=.env scripts/generate-all-guides.ts"
```

#### 6. Environment Variable

Add `ANTHROPIC_API_KEY` to the backend `.env` file and
[config.ts](backend/src/config.ts) for the Claude API.

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter backend typecheck` passes
- [ ] `pnpm --filter backend test` passes
- [ ] `pnpm --filter backend script:generate-guide birthday-card` produces a valid MDX
  file at `frontend/src/content/guides/what-to-write/birthday-card.mdx`

#### Manual Verification

- [ ] Generated MDX file has correct frontmatter structure
- [ ] Content has 100+ message examples across 6-8 sections
- [ ] Word count is 2,500-3,500
- [ ] Content reads naturally — no obvious AI tells
- [ ] H2 headings have auto-generated IDs via rehype-slug (adapted from plan's `{#anchor-id}`)
- [ ] Message examples are distinct (no repetitive sentiment)
- [ ] British English throughout (colour, personalise, mum)

---

## Phase 5: Hero Image Generation

### Overview

Extend the generation pipeline to produce a unique hero image per guide using the
existing Gemini image generation API. Reuses
[generate-blog-card.ts](backend/scripts/generate-blog-card.ts) as a module.

### Changes Required

#### 1. Integrate Image Generation into Guide Script

**File**: `backend/scripts/generate-guide.ts`

After generating the MDX content, the script:

1. Calls `generateBlogCard()` from `generate-blog-card.ts` with an occasion-specific
   prompt
2. Saves the output to `frontend/public/guides/what-to-write/[slug].webp`

```typescript
import { generateBlogCard } from './generate-blog-card.js';

// After MDX generation:
const imagePrompt = `Create a warm, inviting hero image for a "${occasion.occasion}" greeting card guide.
  Show an artistic scene related to ${occasion.label} with soft, celebratory colours.
  The image should feel editorial and premium, like a magazine feature illustration.
  Do NOT include any text or letters in the image.`;

await generateBlogCard({
  prompt: imagePrompt,
  style: 'Soft watercolour illustration with warm tones. Clean, uncluttered composition suitable as a blog hero banner.',
  outputName: `../../frontend/public/guides/what-to-write/${occasion.slug}`,
});
```

#### 2. Image Prompt Config

Add optional `imagePrompt` field to `guide-config.yaml` for occasion-specific overrides:

```yaml
occasions:
  - slug: sympathy-card
    occasion: Sympathy
    imagePrompt: >
      Create a gentle, respectful hero image for a sympathy card guide.
      Show soft flowers (lilies, white roses) with muted, peaceful colours.
      Convey comfort and care without being morbid.
```

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter backend typecheck` passes

#### Manual Verification

- [ ] Running the guide script generates both an MDX file and a WebP hero image
- [ ] Hero image is at `frontend/public/guides/what-to-write/[slug].webp`
- [ ] Image is WebP format, reasonable file size (< 200KB)
- [ ] Image is appropriate for the occasion (not tone-deaf)

---

## Phase 6: Generate Initial Batch and Ship

### Overview

Generate all 10 initial guides, verify quality, build the frontend, and deploy.

### Steps

1. **Generate all guides**:
   ```bash
   pnpm --filter backend script:generate-all-guides
   ```

2. **Verify build**:
   ```bash
   pnpm --filter frontend build
   ```
   This should statically render all 10 guide pages plus the hub page.

3. **Spot-check quality**: Review 2-3 guides manually for:
   - Natural language (no AI tells)
   - Correct structure matching the template
   - Appropriate cultural references
   - Message variety and specificity
   - Working anchor links in table of contents

4. **Run formatting**:
   ```bash
   pnpm format
   ```

5. **Commit and deploy**:
   ```bash
   git add frontend/src/content/guides/ frontend/public/guides/
   git commit -m "feat(frontend): add 10 what-to-write guides with hero images"
   ```

### Success Criteria

#### Automated Verification

- [ ] `pnpm typecheck` passes
- [ ] `pnpm test` passes
- [ ] `pnpm --filter frontend build` completes successfully
- [ ] `pnpm format` reports no changes needed

#### Manual Verification

- [ ] All 10 guide pages render at `/guides/what-to-write/[slug]`
- [ ] Hub page at `/guides/what-to-write/` lists all 10 guides
- [ ] Table of contents anchor links work on each guide
- [ ] Hero images display correctly
- [ ] Schema markup validates (test with Google Rich Results Test)
- [ ] Breadcrumb renders correctly
- [ ] CTA links to `/create` work
- [ ] Sitemap includes all new URLs
- [ ] "Guides" link appears in header navigation

---

## Testing Strategy

### Unit Tests

- `frontend/src/lib/guides.ts` — test `getAllGuides()` and `getGuideBySlug()` with a
  fixture MDX file (same pattern as blog tests if they exist)

### Integration Tests

- None needed — the static build itself validates that all MDX files parse and render

### Manual Testing Steps

1. `pnpm typecheck` — type safety across both packages
2. `pnpm test` — existing tests still pass
3. `pnpm --filter frontend build` — static export completes
4. `pnpm --filter frontend preview` — browse all guide pages locally
5. Verify schema with Google Rich Results Test on 2-3 guide URLs
6. Check sitemap includes all guide URLs
7. Read through 2-3 guides for content quality

## Performance Considerations

- **Static export**: All guide pages are pre-rendered HTML — no runtime performance
  concern
- **Hero images**: WebP format, optimised quality (80), should be < 200KB each
- **Build time**: 10 additional pages adds minimal build time (< 5 seconds)
- **Rate limits**: Batch script includes 5-second delay between Claude API calls to
  avoid rate limits; image generation has a 3-second delay
- **Content freshness**: `dateModified` in frontmatter should be updated when guides
  are regenerated to signal freshness to search engines

## Future Considerations

These are out of scope but worth noting for follow-up work:

1. **Milestone sub-pages**: `/guides/what-to-write/birthday-card/30th` — Thortful's
   approach for long-tail SEO
2. **Recipient sub-pages**: `/guides/what-to-write/birthday-card/for-mum`
3. **Internal linking**: Cross-link guides to each other and to future occasion landing
   pages
4. **Content refresh cycle**: Re-generate guides quarterly with updated `dateModified`
5. **Analytics**: Track which guides drive traffic and card creation conversions
6. **Expanded occasions**: 10+ more occasions defined in config but not yet generated

## References

- Competitor SEO research:
  `docs/features/research/2026-02-19-competitor-seo-content-analysis.md`
- Image pipeline research:
  `docs/features/research/2026-02-19-image-generation-pipeline.md`
- Image pipeline cleanup plan:
  `docs/features/plans/2026-02-19-image-generation-pipeline.md`
- Existing blog infrastructure: [frontend/src/lib/blog.ts](frontend/src/lib/blog.ts)
- Existing image generation script:
  [backend/scripts/generate-blog-card.ts](backend/scripts/generate-blog-card.ts)
