ALTER TABLE "cards" ADD COLUMN "prompt" text NOT NULL DEFAULT '';--> statement-breakpoint
UPDATE "cards"
SET "prompt" =
  'You are designing the front cover for a printed greeting card.' || char(10) ||
  'Use the first uploaded photo as the visual reference and match the framing of the second image for final dimensions.' ||
  CASE
    WHEN trim(coalesce(nullif("custom_occasion", ''), "occasion")) <> '' THEN
      char(10) || 'This card celebrates ' || trim(coalesce(nullif("custom_occasion", ''), "occasion")) || '.'
    ELSE ''
  END ||
  CASE
    WHEN trim("description") <> '' THEN
      char(10) || 'Spotlight this concept: ' || trim("description") || '.'
    ELSE ''
  END ||
  CASE
    WHEN trim(coalesce(nullif("custom_style", ''), "art_style")) <> '' THEN
      char(10) || 'Render the artwork in a ' || trim(coalesce(nullif("custom_style", ''), "art_style")) || ' aesthetic with cohesive colors, lighting, and depth.'
    ELSE ''
  END ||
  char(10) || 'Deliver a polished, print-ready card design with thoughtful composition and typography when appropriate.'
WHERE "prompt" = '';
