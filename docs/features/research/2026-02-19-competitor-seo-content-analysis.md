---
date: 2026-02-19T12:00:00Z
researcher: Claude
git_commit: 9459364dd9fe7b3c1c8adcaaf91ad444f6a06536
branch: main
repository: gcards
topic: 'Competitor SEO & Content Strategy Analysis for Cardaroo'
tags: [research, seo, content-strategy, competitors, marketing]
status: complete
last_updated: 2026-02-19
last_updated_by: Claude
---

# Research: Competitor SEO & Content Strategy Analysis for Cardaroo

**Date**: 2026-02-19T12:00:00Z **Researcher**: Claude **Git Commit**:
9459364dd9fe7b3c1c8adcaaf91ad444f6a06536 **Branch**: main **Repository**: gcards

## Research Question

How are competitor greeting card websites driving traffic through SEO and
content? What content and strategies do they have that Cardaroo currently lacks?

## Summary

Cardaroo currently has a minimal content footprint: 5 blog posts (all about
awareness days/observances), 5 card occasions, no occasion landing pages, no
recipient sub-pages, and no informational "what to write" guides. Every major
competitor — Moonpig, Thortful, Funky Pigeon, Papier, Greeting Card Universe,
and Cardly — has converged on a common set of SEO strategies that Cardaroo does
not yet employ. The most impactful gaps are: (1) "what to write" guides
targeting high-volume informational queries, (2) occasion-specific landing pages
with editorial content, (3) recipient sub-pages for long-tail targeting, and (4)
a seasonal content calendar tied to key holidays.

---

## Cardaroo Current State

### Pages & Routes

| Route          | Purpose                     |
| -------------- | --------------------------- |
| `/`            | Home / landing page         |
| `/create`      | 4-step card creation wizard |
| `/blog`        | Blog listing (5 posts)      |
| `/blog/[slug]` | Individual blog posts       |
| `/privacy`     | Privacy policy              |
| `/opt-out`     | Analytics opt-out           |
| `/success`     | Order confirmation          |
| `/cancel`      | Payment cancellation        |
| `/ecards/[id]` | E-card viewer               |

### Card Occasions (5 total)

Birthday, Anniversary, Thank You, Congratulations, Get Well Soon

### Art Styles (5 total)

Cartoon, Realistic, Watercolor, Vintage, Modern

### Blog Content (5 posts)

All posts are about awareness days / observances, published September-October
2025:

1. Day of the Dead (Oct 16, 2025)
2. Global Handwashing Day (Sep 24, 2025)
3. Remembrance Day (Oct 22, 2025)
4. World Food Day (Sep 26, 2025)
5. World Mental Health Day (Sep 26, 2025)

### Current SEO Setup

- **Meta tags**: Title, description, OpenGraph (basic)
- **Schema**: Organization + OnlineStore (root), BlogPosting (blog posts)
- **Sitemap**: Auto-generated via `next-sitemap` (~10 URLs)
- **robots.txt**: Allows all crawlers

### What's Missing (vs. Competitors)

- No "what to write" guides
- No occasion landing/browse pages (users go straight to a creation wizard)
- No recipient sub-pages (cards for mum, dad, partner, etc.)
- No seasonal hub pages (Christmas, Valentine's Day, Mother's Day, etc.)
- No age/milestone pages (30th birthday, 50th anniversary, etc.)
- No FAQ content or FAQ schema
- No BreadcrumbList schema on navigation paths
- No Product schema on card pages
- No customer reviews or AggregateRating schema
- No gift guides or lifestyle content
- No internal linking hub-and-spoke model
- Only 5 occasions (competitors have 15-25+)
- Only 5 blog posts (competitors have 50-200+)

---

## Competitor Analysis

### Competitors Researched

| Competitor             | Market  | Key Strength                                                 |
| ---------------------- | ------- | ------------------------------------------------------------ |
| Moonpig                | UK / US | Deep category taxonomy, 37+ recipient sub-pages per occasion |
| Thortful               | UK      | Niche "what to write" content, creator marketplace           |
| Funky Pigeon           | UK      | Licensed brands (Disney, Harry Potter), data-driven PR       |
| Papier                 | UK / US | Premium editorial content ("The Fold")                       |
| Greeting Card Universe | US      | Programmatic SEO (49k+ age-specific pages)                   |
| Cardly                 | Multi   | B2B comparison pages, location-based content                 |

### Universal Patterns Across All Competitors

Every competitor employs these strategies:

1. **"What to Write" guides** — The single most consistent content type
2. **Occasion category pages** — Dedicated landing pages per occasion
3. **Recipient sub-pages** — `/cards/birthday/for-her`,
   `/cards/birthday/for-mum`
4. **Blog with SEO focus** — Two-track: transactional guides + lifestyle content
5. **Breadcrumb navigation** — With BreadcrumbList schema markup
6. **Internal linking** — Hub-and-spoke model connecting occasions, recipients,
   and guides

---

## Gap Analysis: Actionable Opportunities

### 1. "What to Write" Guides (HIGH PRIORITY)

**What competitors do**: Every competitor publishes "what to write in a [X]
card" guides. These target high-volume informational queries with strong
commercial intent. Examples:

- Moonpig: 10+ guides with 100+ message examples each
- Thortful: 20+ guides including niche topics (Ramadan, miscarriage, new dog)
- American Greetings: 30+ guides organized by occasion and holiday
- Papier: Premium editorial guides with tonal variations

**What Cardaroo lacks**: Zero "what to write" guides.

**Content structure competitors use**:

- Introduction establishing emotional context
- Message examples grouped by tone (funny, heartfelt, formal)
- Message examples grouped by recipient relationship
- Embedded product CTAs linking to relevant card categories
- Internal links to related occasions and guides

**Suggested initial topics** (by search volume priority):

1. What to write in a birthday card
2. What to write in a thank you card
3. What to write in a sympathy card
4. What to write in a wedding card
5. What to write in an anniversary card
6. What to write in a congratulations card
7. What to write in a get well soon card
8. What to write in a Christmas card
9. What to write in a Valentine's Day card
10. What to write in a Mother's Day card

**Competitor links**:

- [Moonpig Birthday Guide](https://www.moonpig.com/uk/blog/gifts-and-wishes/what-to-write-in-a-birthday-card/)
- [American Greetings Hub](https://www.americangreetings.com/inspiration/what-to-write)
- [Hallmark Sympathy Guide](https://ideas.hallmark.com/articles/sympathy-ideas/what-to-write-in-a-sympathy-card/)
- [Thortful What to Write Category](https://www.thortful.com/blog/category/what-to-write/)
- [Papier Wedding Card Guide](https://www.papier.com/cards/what-to-write-wedding-card/)

---

### 2. Occasion Landing Pages (HIGH PRIORITY)

**What competitors do**: Dedicated landing pages for each occasion that combine
editorial content, product browsing, and sub-navigation. These pages serve as
SEO entry points for high-volume keywords like "birthday cards" and "sympathy
cards".

**What Cardaroo lacks**: No occasion browse pages. The only path to cards is the
`/create` wizard.

**Content competitors include on occasion pages**:

- H1 with occasion keyword ("Birthday Cards", "Sympathy Cards")
- 100-200 word editorial introduction
- Sub-category navigation (by recipient, age, style, sentiment)
- Breadcrumb navigation (`Home > Cards > Birthday Cards`)
- Product grid with filtering
- Cross-links to related blog content ("What to write" guides)

**Competitor examples**:

- [Moonpig Birthday Cards](https://www.moonpig.com/uk/personalised-cards/birthday/)
- [Thortful Birthday Cards](https://www.thortful.com/cards/birthday)
- [Funky Pigeon Birthday Cards](https://www.funkypigeon.com/cards/birthday-cards)

---

### 3. Expanded Occasions (HIGH PRIORITY)

**What competitors cover** (15-25 occasions):

Cardaroo has 5 occasions. Competitors commonly support:

- **Currently missing from Cardaroo**: Wedding, New Baby, New Home, New Job,
  Sympathy, Thinking of You, Good Luck, Leaving/Farewell, Just Because,
  Engagement, Christening/Baptism, Retirement, Graduation, Sorry/Apology
- **Seasonal/holiday occasions**: Christmas, Valentine's Day, Mother's Day,
  Father's Day, Easter, Halloween, Thanksgiving, Diwali, Eid, Hanukkah

Moonpig covers 17+ occasions. Thortful covers 20+. Funky Pigeon covers 15+.

---

### 4. Recipient Sub-Pages (MEDIUM PRIORITY)

**What competitors do**: Dedicated pages for every recipient relationship
(`/cards/birthday/for-mum`, `/cards/birthday/for-colleague`). Moonpig has 37+
recipient sub-pages just for birthday cards.

**What Cardaroo lacks**: No recipient-based navigation or pages.

**Common recipient categories**:

For Her, For Him, For Mum, For Dad, For Sister, For Brother, For Wife, For
Husband, For Girlfriend, For Boyfriend, For Friend, For Colleague, For Grandma,
For Grandad, For Daughter, For Son, For Niece, For Nephew, For Partner, For
Teacher

**Competitor examples**:

- [Moonpig Birthday For Her](https://www.moonpig.com/uk/personalised-cards/birthday/for-her/)
- [Papier Birthday For Him](https://www.papier.com/cards/birthday-cards/for-him/)
- [Cardly Birthday For Mum](https://www.cardly.net/united-kingdom/occasion/birthday/for-mum)

---

### 5. Seasonal Hub Pages (MEDIUM PRIORITY)

**What competitors do**: Dedicated hub pages for major holidays that aggregate
cards, gifts, and editorial content. These are prepared months in advance and
target high-volume seasonal keywords.

**What Cardaroo lacks**: No seasonal or holiday pages.

**Key seasonal moments** (by commercial importance in UK market):

1. Christmas (biggest single event)
2. Mother's Day (March, UK)
3. Valentine's Day (February)
4. Father's Day (June)
5. Easter
6. Halloween

**Competitor examples**:

- [Moonpig Christmas Hub](https://www.moonpig.com/us/christmas/)
- [Hallmark Valentine's Day Hub](https://www.hallmark.com/valentines-day/)
- [Hallmark Mother's Day Hub](https://ideas.hallmark.com/mothers-day-ideas/)

---

### 6. Enhanced Schema Markup (MEDIUM PRIORITY)

**What competitors use**:

| Schema Type     | Purpose                       | Cardaroo Status |
| --------------- | ----------------------------- | --------------- |
| Organization    | Brand identity                | Has             |
| OnlineStore     | E-commerce identity           | Has             |
| BlogPosting     | Blog articles                 | Has             |
| BreadcrumbList  | Navigation paths in SERPs     | Missing         |
| Product         | Individual card product pages | Missing         |
| AggregateRating | Star ratings in SERPs         | Missing         |
| FAQPage         | FAQ rich snippets             | Missing         |
| WebPage         | Informational hub pages       | Missing         |

**Impact**: Review stars (AggregateRating) in search results can drive "20-30%
more organic traffic" per Trustpilot research. Breadcrumbs improve click-through
rates by providing navigation context in SERPs.

**Sources**:

- [Trustpilot Rich Snippets Guide](https://business.trustpilot.com/blog/get-seen-in-search/rich-snippets-stars-for-product-reviews-can-boost-seo)
- [Ecommerce Structured Data Guide](https://www.hypotenuse.ai/blog/structured-data-for-ecommerce-websites-a-complete-guide)

---

### 7. Blog Content Strategy Expansion (MEDIUM PRIORITY)

**Current state**: Cardaroo's 5 blog posts are all about awareness days (Global
Handwashing Day, World Food Day, etc.). These are low-search-volume topics with
weak commercial intent.

**What competitors blog about** (by traffic potential):

1. **"What to write" guides** — Highest commercial intent (see gap #1)
2. **Gift guides** — "Best birthday gifts for mum", "Valentine's Day gift ideas"
3. **Occasion education** — "How is Mother's Day celebrated around the world?"
4. **Seasonal content** — "Christmas card messages 2026", "When is Mother's Day
   2026?"
5. **Lifestyle content** — Broader topics that build topical authority
6. **Data/PR pieces** — Original research for link building (Funky Pigeon
   approach)

**Proven results**: Thortful achieved 34,000+ organic sessions in a single month
after launching 20 targeted blog articles across "what to write", gift guides,
and occasion content categories. They publish 2 articles per week on a rolling
3-month content calendar.

**Source**:
[Thortful Content Strategy Case Study](https://connective3.com/work/thortful-content-strategy/)

---

### 8. Age/Milestone Pages (LOWER PRIORITY)

**What competitors do**: Dedicated pages for milestone ages (18th, 21st, 30th,
40th, 50th, 60th birthday cards). Greeting Card Universe has 49,000+ age-
specific pages.

**What Cardaroo lacks**: No age or milestone-based navigation.

**Common milestone pages**: 1st, 18th, 21st, 30th, 40th, 50th, 60th, 70th, 80th
birthday. 1st, 10th, 25th (Silver), 50th (Gold) anniversary.

---

### 9. FAQ Content (LOWER PRIORITY)

**What competitors do**: FAQ sections on key pages (often with FAQPage schema)
covering questions like:

- "How long does delivery take?"
- "Can I add my own photo?"
- "What card sizes are available?"
- "How do I write a good birthday message?"

**What Cardaroo lacks**: No FAQ page or FAQ sections on existing pages.

---

### 10. Internal Linking Architecture (LOWER PRIORITY)

**What competitors do**: Hub-and-spoke linking model:

- Occasion hub page links to → recipient sub-pages, age pages, style pages
- Blog "what to write" guides link to → relevant occasion category pages
- Category pages link to → related "what to write" guides
- Mega-menu provides site-wide internal links to all key categories

**What Cardaroo lacks**: Minimal internal linking. Header has only Blog and
Create links. No cross-linking between blog posts and the card creation flow.

---

## Priority Ranking Summary

| #   | Opportunity                   | Priority | Effort | Impact |
| --- | ----------------------------- | -------- | ------ | ------ |
| 1   | "What to write" guides        | HIGH     | Medium | High   |
| 2   | Occasion landing pages        | HIGH     | High   | High   |
| 3   | Expanded occasions            | HIGH     | Medium | High   |
| 4   | Recipient sub-pages           | MEDIUM   | High   | Medium |
| 5   | Seasonal hub pages            | MEDIUM   | Medium | High   |
| 6   | Enhanced schema markup        | MEDIUM   | Low    | Medium |
| 7   | Blog content strategy pivot   | MEDIUM   | Medium | High   |
| 8   | Age/milestone pages           | LOWER    | Medium | Medium |
| 9   | FAQ content + schema          | LOWER    | Low    | Low    |
| 10  | Internal linking architecture | LOWER    | Low    | Medium |

---

## Key Industry Sources

- [Funky Pigeon SEO Case Study](https://www.seolady.co.uk/funky-pigeon-seo-case-study/)
  — on-page optimization strategy
- [Type A Media Funky Pigeon Case Study](https://typeamedia.net/case-studies/funky-pigeon/)
  — link-building campaign (162 links, 40% revenue increase)
- [Thortful Content Strategy Case Study](https://connective3.com/work/thortful-content-strategy/)
  — 34k organic sessions from 20 blog articles
- [Salience 2025 Greeting Card Industry Report](https://salience.co.uk/insight/reports/greetings-cards/)
  — UK market visibility rankings
- [BrightEdge: Hallmark on User-First Marketing](https://www.brightedge.com/blog/user-first-marketing)
  — Hallmark's SEO philosophy
- [Trustpilot Rich Snippets Guide](https://business.trustpilot.com/blog/get-seen-in-search/rich-snippets-stars-for-product-reviews-can-boost-seo)
  — review schema impact

## Competitor Content Reference Links

### Moonpig

- [Birthday Cards](https://www.moonpig.com/uk/personalised-cards/birthday/)
- [Birthday For Her](https://www.moonpig.com/uk/personalised-cards/birthday/for-her/)
- [Sympathy Cards](https://www.moonpig.com/uk/personalised-cards/sympathy/)
- [Christmas Hub](https://www.moonpig.com/us/christmas/)
- [Blog](https://www.moonpig.com/uk/blog/)
- [What to Write Birthday](https://www.moonpig.com/uk/blog/gifts-and-wishes/what-to-write-in-a-birthday-card/)

### Thortful

- [Birthday Cards](https://www.thortful.com/cards/birthday)
- [Blog](https://www.thortful.com/blog/)
- [What to Write Category](https://www.thortful.com/blog/category/what-to-write/)

### Funky Pigeon

- [Birthday Cards](https://www.funkypigeon.com/cards/birthday-cards)
- [Blog](https://www.funkypigeon.com/blog/)

### Papier

- [Birthday Cards](https://www.papier.com/cards/birthday-cards/)
- [The Fold (Blog)](https://www.papier.com/thefold/)
- [Wedding Card Guide](https://www.papier.com/cards/what-to-write-wedding-card/)

### American Greetings

- [What to Write Hub](https://www.americangreetings.com/inspiration/what-to-write)

### Hallmark

- [Ideas Hub](https://ideas.hallmark.com/categories/)
- [Sympathy Writing Guide](https://ideas.hallmark.com/articles/sympathy-ideas/what-to-write-in-a-sympathy-card/)

### Greeting Card Universe

- [Birthday Cards](https://www.greetingcarduniverse.com/birthday-cards)
- [On This Day Cards](https://www.greetingcarduniverse.com/on-this-day-birthday-cards)

### Cardly

- [Articles](https://www.cardly.net/articles)
- [B2B Comparison Pages](https://www.cardly.net/business/why-cardly/why-cardly-vs-handwrytten)

## Open Questions

- What is Cardaroo's current organic search traffic volume and top keywords?
- Are there plans to expand beyond the current 5 occasions in the card creation
  system?
- Is there capacity/budget for regular content production (2+ articles/week)?
- Should the blog strategy focus on UK market first given GBP is first currency?
- Would a gallery/showcase of generated cards be feasible as a form of
  user-generated content?
