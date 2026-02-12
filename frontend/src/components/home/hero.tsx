import Link from 'next/link';
import { Button } from '@/components/ui/button';

function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-rose-50 via-amber-50/40 to-orange-50 px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-36">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Turn your photos into{' '}
          <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent">
            unforgettable
          </span>{' '}
          greeting cards
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
          Upload a photo, describe your vision, and our AI creates the perfect
          card. Send as a free e-card or order a premium printed card delivered
          worldwide.
        </p>
        <div className="mt-10">
          <Button
            asChild
            size="lg"
            className="bg-gradient-to-r from-primary to-rose-500 px-8 py-6 text-lg font-semibold shadow-lg transition-shadow hover:shadow-xl"
          >
            <Link href="/create">Start creating your card</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

export { Hero };
