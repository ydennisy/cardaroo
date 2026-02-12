import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { getAllPosts } from '@/lib/blog';

const metadata: Metadata = {
  title: 'Blog',
  description:
    'Stories, tips, and inspiration for sending thoughtful greeting cards to the people you love.',
};

function BlogPage() {
  const posts = getAllPosts();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 text-center">
        <h1 className="font-display mb-3 text-4xl font-bold">Blog</h1>
        <p className="text-lg text-muted-foreground">
          Stories, tips, and inspiration for thoughtful greetings
        </p>
      </div>

      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="group overflow-hidden rounded-xl border border-border bg-card transition-all hover:shadow-lg"
          >
            {post.image && (
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image
                  src={post.image}
                  alt={post.imageAlt || post.title}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
              </div>
            )}
            <div className="p-5">
              <p className="mb-2 text-xs text-muted-foreground">
                {new Date(post.date).toLocaleDateString('en-GB', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
              <h2 className="font-display mb-2 text-lg font-semibold leading-tight group-hover:text-primary">
                {post.title}
              </h2>
              <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
                {post.description}
              </p>
              <div className="flex flex-wrap gap-1">
                {post.tags.slice(0, 3).map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export { metadata };
export default BlogPage;
