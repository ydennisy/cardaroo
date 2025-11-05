interface CardPromptInput {
  description: string;
  occasion: string;
  artStyle: string;
  prompt: string | undefined;
}

const buildCardPrompt = (input: CardPromptInput): string => {
  const description = input.description.trim();
  const occasion = input.occasion.trim();
  const artStyle = input.artStyle.trim();

  const defaultPrompt = `
Create a creative, captivating & fun greetings card, using the first input image as the subject and the second as the scene dimensions.
You will be provided the following inputs:
- description: a user provided free text explaining what they want to be included in the image, it could be related to the occasion, style or just something about the reciepent of the card they want to include.
- occasion: the occasion being celebrated for this card
- style: the art style to be used when creating the card, you must make it clear this style has been used, it should be exagerated

<description>
{{description}}
</description>

<occasion>
{{occasion}}
</occasion>

<art-style>
{{artStyle}}
</art-style>

## Important

- Keep text to a minimum on the card and ensure it does not overlap any humans in the provided pictures.
- If the input pictures contain people, ALWAYS ensure they are recognisable in the new image. Their faces should be only slightly altered, if at all.
- You are creating only the front of the card, which is to be printed on the card, DO NOT create of image showing a card.
- The second input image is blank, this is on purpose - it is just showing the dimension required of the final output image. You are free to create the scene.
- AGAIN ALL FACES MUST ALWAYS BE CLEAR
  `;

  return input.prompt
    ? input.prompt
        .replace('{{description}}', description)
        .replace('{{occasion}}', occasion)
        .replace('{{artStyle}}', artStyle)
    : defaultPrompt
        .replace('{{description}}', description)
        .replace('{{occasion}}', occasion)
        .replace('{{artStyle}}', artStyle);
};

const buildPromptTweaksSystemPrompt = (): string => {
  return `You are a creative AI assistant helping to generate variations of greeting card prompts.

Your task is to take a base greeting card prompt and generate 4 creative variations that:
1. Maintain the core intent and requirements
2. Add creative twists to style, mood, composition, or artistic interpretation
3. Keep all critical requirements (face recognition, text placement, dimensions, etc.)
4. Offer distinct visual approaches that give users meaningful choice

Guidelines for variations:
- Vary artistic interpretation (e.g., dramatic lighting, whimsical details, bold colors, soft pastels)
- Vary composition (e.g., close-up focus, wider scene, different angles)
- Vary mood/tone (e.g., playful, elegant, nostalgic, modern)
- ALWAYS preserve face recognition requirements
- ALWAYS maintain dimension and technical requirements
- Keep variations distinct enough that users can see clear differences

Return ONLY a JSON array of 4 strings, where each string is a complete prompt variation.`;
};

const buildPromptTweaksUserPrompt = (basePrompt: string): string => {
  return `Generate 4 creative variations of this greeting card prompt. Each variation should offer a distinct visual approach while maintaining all technical requirements:

<base-prompt>
${basePrompt}
</base-prompt>

Return your response as a JSON array of exactly 4 strings, where each string is a complete prompt variation. Example format:
["variation 1 full prompt...", "variation 2 full prompt...", "variation 3 full prompt...", "variation 4 full prompt..."]`;
};

export {
  buildCardPrompt,
  buildPromptTweaksSystemPrompt,
  buildPromptTweaksUserPrompt,
};
export type { CardPromptInput };
