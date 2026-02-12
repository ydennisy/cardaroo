import Image from 'next/image';

const sampleCards = [
  {
    originalSrc: '/sample-cards/james-original.jpg',
    generatedSrc: '/sample-cards/james-generated.webp',
    originalAlt: 'Original photo of James that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring James',
    title: 'Happy Birthday',
    description: 'James loves nothing more than tennis',
  },
  {
    originalSrc: '/sample-cards/tom-original.jpg',
    generatedSrc: '/sample-cards/tom-generated.webp',
    originalAlt: 'Original photo of Tom that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring Tom',
    title: 'Congratulations',
    description: 'A man who loves his ice cream',
  },
  {
    originalSrc: '/sample-cards/alex-original.jpg',
    generatedSrc: '/sample-cards/alex-generated.webp',
    originalAlt: 'Original photo of Alex that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring Alex',
    title: 'Getting Hitched!',
    description: 'Loves the white power ranger',
  },
  {
    originalSrc: '/sample-cards/dennis-original.jpg',
    generatedSrc: '/sample-cards/dennis-generated.webp',
    originalAlt: 'Original photo of Dennis that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring Dennis',
    title: 'Merry Christmas',
    description: 'Who does not love santa?',
  },
  {
    originalSrc: '/sample-cards/paul-original.jpg',
    generatedSrc: '/sample-cards/paul-generated.webp',
    originalAlt: 'Original photo of Paul that inspired the card design',
    generatedAlt: 'AI-generated greeting card featuring Paul',
    title: 'Happy Birthday',
    description: 'West Ham are waiting for your call',
  },
];

function CardShowcase() {
  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <h2 className="font-display text-center text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          See what people are creating
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
          Every card is uniquely generated from your photo and description
        </p>

        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {sampleCards.slice(0, 3).map((card) => (
            <div key={card.title + card.description} className="group">
              <div className="relative overflow-hidden rounded-2xl shadow-lg ring-1 ring-border transition-shadow group-hover:shadow-xl">
                <div className="aspect-[5/7]">
                  <Image
                    src={card.generatedSrc}
                    alt={card.generatedAlt}
                    fill
                    className="object-contain bg-white"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
                <div className="absolute right-3 top-3 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1 text-xs font-semibold text-white shadow">
                  Generated
                </div>
                <div className="absolute -bottom-2 left-3 z-10 -rotate-6 transition-transform group-hover:rotate-0 group-hover:scale-110">
                  <div className="h-20 w-16 overflow-hidden rounded-lg shadow-xl ring-2 ring-white">
                    <Image
                      src={card.originalSrc}
                      alt={card.originalAlt}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                  <div className="absolute -bottom-1 -right-1 rounded-full bg-gradient-to-r from-primary to-rose-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                    Original
                  </div>
                </div>
              </div>
              <div className="mt-6 text-center">
                <h3 className="font-display text-xl font-bold text-foreground">
                  {card.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {card.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export { CardShowcase };
