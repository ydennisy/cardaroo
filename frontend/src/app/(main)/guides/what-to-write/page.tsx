import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { getAllGuides } from '@/lib/guides';

const metadata: Metadata = {
  title: 'What to Write in a Card: Guides for Every Occasion',
  description:
    'Find the perfect words for any greeting card. Our guides include 100+ ready-to-use messages for birthdays, sympathy, weddings, and more.',
};

function GuidesHubPage() {
  const guides = getAllGuides();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: 'What to Write in a Card: Guides for Every Occasion',
        description:
          'Find the perfect words for any greeting card. Our guides include 100+ ready-to-use messages for birthdays, sympathy, weddings, and more.',
        url: 'https://cardaroo.shop/guides/what-to-write',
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
          },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mb-10 text-center">
        <h1 className="font-display mb-3 text-4xl font-bold">
          What to Write in a Card
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
          Stuck for words? Our guides are packed with ready-to-use messages for
          every occasion, from birthdays and weddings to sympathy and thank you
          cards.
        </p>
      </div>

      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((guide) => (
          <Link
            key={guide.slug}
            href={`/guides/what-to-write/${guide.slug}`}
            className="group overflow-hidden rounded-xl border border-border bg-card transition-all hover:shadow-lg"
          >
            {guide.image && (
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image
                  src={guide.image}
                  alt={guide.imageAlt || guide.title}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
              </div>
            )}
            <div className="p-5">
              <Badge variant="secondary" className="mb-2 text-xs capitalize">
                {guide.occasion}
              </Badge>
              <h2 className="font-display mb-2 text-lg font-semibold leading-tight group-hover:text-primary">
                {guide.title}
              </h2>
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {guide.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export { metadata };
export default GuidesHubPage;
