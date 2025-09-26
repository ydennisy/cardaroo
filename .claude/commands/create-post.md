---
description:
  Create a Cardaroo blog post for an upcoming celebration (2–3 weeks out).
  Optionally force a specific event via arguments.
argument-hint: '[event name | leave empty to auto-pick]'
---

# Goal

Create a short, punchy, light-hearted Cardaroo blog post for a global
event/celebration happening ~2–3 weeks from _today_ (Europe/London). If an event
is provided between `<event></event>` tags, _force_ that event and skip
discovery.

# Hard rules

- Only read **file names / titles** from `frontend/content/blog/**`. **Do NOT
  open full blog files.**
- Follow the frontmatter schema from `frontend/content.config.ts`.
- **IMPORTANT**: The `date` field in the frontmatter MUST be today's date (the
  publication date), NOT the event/celebration date. Use format: YYYY-MM-DD.
- New posts go in `frontend/content/blog/**`; images go in
  `frontend/public/blog/**`.
- Filename must be indexed and include the current year suffix, e.g.
  `01.new-years-day-25.md`.
- Use **`pnpm script:generate-blog-card`** to generate one sample Cardaroo card
  for the post image, passing the Cardaroo logo:
  - `--images=frontend/public/cardaroo.webp`
  - `--prompt="<custom prompt for the selected event>"`
- Tone: short, punchy, light, useful. Naturally tie back to custom cards (don't
  force it).

# Procedure

1. Read the existing event blog titles (runs of previous posts) located in
   `frontend/content/blog/**`.
2. Search the web to find events & celebrations which are around 2-3 weeks away
   from today and we have not yet written a blog post about.
3. Pick the most relevant event or celebration and research the web to find
   novel ideas, facts and concepts about this event.
4. Generate a sample Cardaroo card for the selected event/celebration, using the
   script `pnpm script:generate-blog-card`, pass in the Cardaroo logo
   (`frontend/public/cardaroo.webp`) as the `--images=` and a custom `--prompt=`
   based on the event/celebration and finally a `--style=` which is best to be
   something animated vs realistic.
5. Write a short, punchy, light-hearted post on this event. Tie back to gifting
   custom cards where possible, but do not force it, the focus is to make
   something people will want to read. Use the generated card from **step 4** as
   the image for this blog post. **Ensure the frontmatter `date` field uses
   today's date (publication date) in YYYY-MM-DD format, NOT the event date.**

# Event (optional)

<event>
   $ARGUMENTS
</event>
