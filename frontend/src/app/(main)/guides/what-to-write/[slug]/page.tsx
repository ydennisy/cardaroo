import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { MDXRemote } from 'next-mdx-remote/rsc';
import rehypeSlug from 'rehype-slug';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableOfContents } from '@/components/guides/table-of-contents';
import { getAllGuides, getGuideBySlug } from '@/lib/guides';
import { notFound } from 'next/navigation';

interface PageProps {
  params: Promise<{ slug: string }>;
}

function generateStaticParams() {
  return getAllGuides().map((guide) => ({ slug: guide.slug }));
}

async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    openGraph: {
      title: guide.title,
      description: guide.description,
      images: guide.image ? [{ url: guide.image }] : [],
      type: 'article',
      publishedTime: guide.date,
      modifiedTime: guide.dateModified,
    },
  };
}

async function GuidePage({ params }: PageProps) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const allGuides = getAllGuides();
  const relatedGuides = allGuides
    .filter((g) => g.slug !== guide.slug)
    .slice(0, 3);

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
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://cardaroo.shop',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'What to Write Guides',
            item: 'https://cardaroo.shop/guides/what-to-write',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: guide.title,
          },
        ],
      },
    ],
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="mb-8">
        <Link
          href="/guides/what-to-write"
          className="mb-4 inline-block text-sm text-muted-foreground hover:text-foreground"
        >
          &larr; Back to guides
        </Link>

        {/* breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-4">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <li>
              <Link href="/" className="hover:text-foreground">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/guides/what-to-write"
                className="hover:text-foreground"
              >
                Guides
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-foreground">{guide.occasion} Card</li>
          </ol>
        </nav>

        <h1 className="font-display mb-4 text-3xl font-bold leading-tight sm:text-4xl">
          {guide.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <time className="text-sm text-muted-foreground">
            {new Date(guide.date).toLocaleDateString('en-GB', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </time>
          {guide.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </header>

      {guide.image && (
        <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded-xl">
          <Image
            src={guide.image}
            alt={guide.imageAlt || guide.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 768px"
            priority
          />
        </div>
      )}

      {guide.sections.length > 0 && (
        <TableOfContents sections={guide.sections} />
      )}

      <div className="prose prose-lg max-w-none prose-headings:font-display prose-a:text-primary">
        <MDXRemote
          source={guide.content}
          options={{ mdxOptions: { rehypePlugins: [rehypeSlug] } }}
        />
      </div>

      {/* cta */}
      <div className="mt-12 rounded-xl bg-primary/5 p-8 text-center">
        <h2 className="font-display mb-2 text-2xl font-bold">
          Feeling inspired?
        </h2>
        <p className="mb-4 text-muted-foreground">
          Create a personalised AI greeting card from your own photos.
        </p>
        <Button asChild size="lg">
          <Link href="/create">Create your card</Link>
        </Button>
      </div>

      {/* related guides */}
      {relatedGuides.length > 0 && (
        <div className="mt-12 border-t border-border pt-8">
          <h2 className="font-display mb-4 text-xl font-semibold">
            More guides
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {relatedGuides.map((related) => (
              <Link
                key={related.slug}
                href={`/guides/what-to-write/${related.slug}`}
                className="rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
              >
                <Badge variant="secondary" className="mb-2 text-xs capitalize">
                  {related.occasion}
                </Badge>
                <h3 className="font-display text-sm font-semibold leading-tight">
                  {related.title}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export { generateStaticParams, generateMetadata };
export default GuidePage;
