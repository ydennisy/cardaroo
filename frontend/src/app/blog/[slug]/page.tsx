import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getAllPosts, getPostBySlug } from '@/lib/blog';
import { notFound } from 'next/navigation';

interface PageProps {
  params: Promise<{ slug: string }>;
}

function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      images: post.image ? [{ url: post.image }] : [],
      type: 'article',
      publishedTime: post.date,
    },
  };
}

async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    image: post.image ? `https://cardaroo.shop${post.image}` : undefined,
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
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="mb-8">
        <Link
          href="/blog"
          className="mb-4 inline-block text-sm text-muted-foreground hover:text-foreground"
        >
          &larr; Back to blog
        </Link>
        <h1 className="font-display mb-4 text-3xl font-bold leading-tight sm:text-4xl">
          {post.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <time className="text-sm text-muted-foreground">
            {new Date(post.date).toLocaleDateString('en-GB', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </time>
          {post.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </header>

      {post.image && (
        <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded-xl">
          <Image
            src={post.image}
            alt={post.imageAlt || post.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 768px"
            priority
          />
        </div>
      )}

      <div className="prose prose-lg max-w-none prose-headings:font-display prose-a:text-primary">
        <MDXRemote source={post.content} />
      </div>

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
    </article>
  );
}

export { generateStaticParams, generateMetadata };
export default BlogPostPage;
