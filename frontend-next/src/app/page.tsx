import { Hero } from '@/components/home/hero';
import { CardShowcase } from '@/components/home/card-showcase';
import { HowItWorks } from '@/components/home/how-it-works';

function HomePage() {
  return (
    <>
      <Hero />
      <CardShowcase />
      <HowItWorks />
    </>
  );
}

export { HomePage as default };
