interface CardPromptInput {
  description: string;
  occasion: string;
  customOccasion?: string | null;
  artStyle: string;
  customStyle?: string | null;
}

const buildCardPrompt = (input: CardPromptInput): string => {
  const occasion = input.customOccasion?.trim()
    ? input.customOccasion.trim()
    : input.occasion.trim();
  const artStyle = input.customStyle?.trim()
    ? input.customStyle.trim()
    : input.artStyle.trim();
  const description = input.description.trim();

  const sections: string[] = [
    'You are designing the front cover for a printed greeting card.',
    'Use the first uploaded photo as the visual reference and match the framing of the second image for final dimensions.',
  ];

  if (occasion) {
    sections.push(`This card celebrates ${occasion}.`);
  }

  if (description) {
    sections.push(`Spotlight this concept: ${description}.`);
  }

  if (artStyle) {
    sections.push(
      `Render the artwork in a ${artStyle} aesthetic with cohesive colors, lighting, and depth.`
    );
  }

  sections.push(
    'Deliver a polished, print-ready card design with thoughtful composition and typography when appropriate.'
  );

  return sections.join('\n');
};

export { buildCardPrompt };
export type { CardPromptInput };
