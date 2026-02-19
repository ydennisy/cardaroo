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

function parseGuide(slug: string, raw: string): Guide {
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

function getAllGuides(): Guide[] {
  if (!fs.existsSync(GUIDES_DIR)) return [];
  const files = fs.readdirSync(GUIDES_DIR).filter((f) => f.endsWith('.mdx'));
  const guides = files.map((file) => {
    const slug = file.replace(/\.mdx$/, '');
    const raw = fs.readFileSync(path.join(GUIDES_DIR, file), 'utf-8');
    return parseGuide(slug, raw);
  });
  guides.sort((a, b) => (a.date > b.date ? -1 : 1));
  return guides;
}

function getGuideBySlug(slug: string): Guide | null {
  const filePath = path.join(GUIDES_DIR, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf-8');
  return parseGuide(slug, raw);
}

export { getAllGuides, getGuideBySlug };
export type { Guide, GuideSection };
