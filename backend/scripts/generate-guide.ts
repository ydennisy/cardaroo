#!/usr/bin/env node

import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { parse as parseYaml } from 'yaml';
import { config } from '../src/config.js';
import { generateBlogCard } from './generate-blog-card.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const CONFIG_PATH = join(__dirname, 'guide-config.yaml');
const OUTPUT_DIR = join(
  __dirname,
  '../../frontend/src/content/guides/what-to-write'
);
const IMAGE_OUTPUT_DIR = join(
  __dirname,
  '../../frontend/public/guides/what-to-write'
);

interface Section {
  id: string;
  title: string;
  count?: number;
  type?: string;
  subsections?: string[];
}

interface OccasionConfig {
  slug: string;
  occasion: string;
  label: string;
  adaptations?: string;
  sections?: Section[];
  imagePrompt?: string;
}

interface GuideConfig {
  defaults: {
    messageCount: number;
    wordCount: number;
    model: string;
  };
  occasions: OccasionConfig[];
}

const SYSTEM_PROMPT = `You are a greeting card copywriter for Cardaroo, a UK-based custom greeting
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
- Present each message as a standalone paragraph in its own blockquote (using >)

STRUCTURAL RULES:
- Each H2 section needs a 2-3 sentence intro before the messages
- The intro paragraph should be 80-120 words
- The "Tips" section should be 150-200 words of genuine advice, not generic
  platitudes
- Include one natural mention of Cardaroo in the tips section with a link to
  /create
- Do NOT use {#anchor-id} suffixes on headings — IDs are generated automatically

OUTPUT FORMAT:
- Output valid MDX (Markdown with no JSX components)
- Do NOT include frontmatter — it will be added separately
- Do NOT include the H1 title — it comes from frontmatter
- Start directly with the intro paragraph`;

function buildDefaultSections(occasion: string): Section[] {
  return [
    {
      id: 'short-and-sweet',
      title: `Short and Sweet ${occasion} Messages`,
      count: 12,
    },
    { id: 'funny', title: `Funny ${occasion} Messages`, count: 12 },
    { id: 'heartfelt', title: `Heartfelt ${occasion} Messages`, count: 18 },
    {
      id: 'for-friends',
      title: `${occasion} Messages for Friends`,
      count: 10,
    },
    {
      id: 'for-family',
      title: `${occasion} Messages for Family`,
      count: 18,
      subsections: ['For Mum', 'For Dad', 'For Partner'],
    },
    {
      id: 'for-colleagues',
      title: `${occasion} Messages for Colleagues`,
      count: 10,
    },
    {
      id: 'tips',
      title: `Tips for Personalising Your ${occasion} Card`,
      type: 'prose',
    },
  ];
}

function buildSectionInstructions(sections: Section[]): string {
  return sections
    .map((section) => {
      if (section.type === 'prose') {
        return `## ${section.title}\n(Write 150-200 words of prose guidance. No numbered examples.)`;
      }
      const subsectionNote = section.subsections
        ? `\nInclude H3 subsections: ${section.subsections.join(', ')}`
        : '';
      return `## ${section.title}\n(Write a 2-3 sentence intro, then ${section.count ?? 10} messages as blockquotes)${subsectionNote}`;
    })
    .join('\n\n');
}

function buildFrontmatter(
  occasion: OccasionConfig,
  sections: Section[]
): string {
  const today = new Date().toISOString().split('T')[0];
  const totalMessages = sections
    .filter((s) => s.type !== 'prose')
    .reduce((sum, s) => sum + (s.count ?? 10), 0);

  // Build section IDs that match rehype-slug output (slugified heading text)
  const frontmatterSections = sections.map((s) => ({
    id: slugify(s.title),
    title: s.title,
  }));

  const frontmatter = {
    title: `What to Write in a ${occasion.occasion} Card: ${totalMessages}+ Message Ideas`,
    description: `Find the perfect words for your ${occasion.label} card. ${totalMessages}+ ready-to-use messages grouped by tone and relationship.`,
    date: today,
    dateModified: today,
    occasion: occasion.label,
    tags: [occasion.label, 'what to write', 'card messages', 'greetings'],
    image: `/guides/what-to-write/${occasion.slug}.webp`,
    imageAlt: `Illustration for a ${occasion.label} greeting card guide`,
    sections: frontmatterSections,
  };

  const lines = [
    '---',
    `title: "${frontmatter.title}"`,
    `description: "${frontmatter.description}"`,
    `date: ${frontmatter.date}`,
    `dateModified: ${frontmatter.dateModified}`,
    `occasion: "${frontmatter.occasion}"`,
    `tags: [${frontmatter.tags.map((t) => `"${t}"`).join(', ')}]`,
    `image: '${frontmatter.image}'`,
    `imageAlt: "${frontmatter.imageAlt}"`,
    'sections:',
    ...frontmatter.sections.map(
      (s) => `  - id: ${s.id}\n    title: ${s.title}`
    ),
    '---',
  ];

  return lines.join('\n');
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function generateGuide(
  occasion: OccasionConfig,
  defaults: GuideConfig['defaults']
): Promise<void> {
  const sections = occasion.sections ?? buildDefaultSections(occasion.occasion);
  const sectionInstructions = buildSectionInstructions(sections);

  const userPrompt = `Write a complete "What to Write in a ${occasion.occasion} Card" guide.

Target: ${defaults.wordCount} words, ${defaults.messageCount}+ message examples.

${occasion.adaptations ? `OCCASION-SPECIFIC ADAPTATIONS:\n${occasion.adaptations}\n` : ''}
SECTIONS TO INCLUDE:

${sectionInstructions}

Remember: start with an 80-120 word intro paragraph (no heading), then the H2 sections.
Each message should be in its own blockquote (> Message text here).
Do NOT include frontmatter or the H1 title.`;

  console.log(`  calling gemini (${defaults.model})...`);

  const llm = new GoogleGenAI({
    vertexai: true,
    project: config.GOOGLE_CLOUD_PROJECT,
    location: config.GOOGLE_CLOUD_LOCATION,
  });

  const result = await llm.models.generateContent({
    model: defaults.model,
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    config: {
      systemInstruction: SYSTEM_PROMPT,
      temperature: 1.0,
      maxOutputTokens: 16384,
    },
  });

  const content = result.text;
  if (!content) {
    throw new Error('no content returned from gemini');
  }

  // Build complete MDX file
  const frontmatter = buildFrontmatter(occasion, sections);
  const mdx = `${frontmatter}\n\n${content.trim()}\n`;

  // Write to output
  const outputPath = join(OUTPUT_DIR, `${occasion.slug}.mdx`);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(outputPath, mdx, 'utf-8');

  // Quick stats
  const wordCount = content.split(/\s+/).length;
  const messageCount = (content.match(/^>/gm) ?? []).length;
  console.log(
    `  ✓ wrote ${outputPath} (${wordCount} words, ${messageCount} messages)`
  );

  // Generate hero image
  console.log('  generating hero image...');
  const imagePrompt =
    occasion.imagePrompt ??
    `Create a warm, inviting hero image for a "${occasion.occasion}" greeting card guide. Show an artistic scene related to ${occasion.label} with soft, celebratory colours. The image should feel editorial and premium, like a magazine feature illustration. Do NOT include any text or letters in the image.`;

  fs.mkdirSync(IMAGE_OUTPUT_DIR, { recursive: true });

  await generateBlogCard({
    prompt: imagePrompt,
    style:
      'Soft watercolour illustration with warm tones. Clean, uncluttered composition suitable as a blog hero banner.',
    outputName: `../../frontend/public/guides/what-to-write/${occasion.slug}`,
  });

  console.log(`  ✓ hero image saved`);
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
usage: pnpm --filter backend script:generate-guide <occasion-slug>

examples:
  pnpm --filter backend script:generate-guide birthday-card
  pnpm --filter backend script:generate-guide sympathy-card
`);
    process.exit(0);
  }

  const slug = args[0];
  const rawConfig = fs.readFileSync(CONFIG_PATH, 'utf-8');
  const guideConfig = parseYaml(rawConfig) as GuideConfig;

  const occasion = guideConfig.occasions.find((o) => o.slug === slug);
  if (!occasion) {
    console.error(`error: unknown occasion "${slug}"`);
    console.error(
      `available: ${guideConfig.occasions.map((o) => o.slug).join(', ')}`
    );
    process.exit(1);
  }

  console.log(`generating guide: ${occasion.slug}`);
  await generateGuide(occasion, guideConfig.defaults);
  console.log('✓ done');
}

// Export for programmatic use
export { generateGuide, type OccasionConfig, type GuideConfig };

// Run CLI if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
