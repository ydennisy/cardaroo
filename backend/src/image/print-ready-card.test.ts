import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { createPrintReadyCard } from './print-ready-card.js';

type Rect = { x: number; y: number; w: number; h: number };

const buildPanelRects = (width: number, height: number) => {
  const step = width / 4;
  const cut = (index: number) => Math.round(index * step);
  const xs = [cut(0), cut(1), cut(2), cut(3), width];
  const makeRect = (index: number): Rect => {
    const startX = xs[index] ?? 0;
    const endX = xs[index + 1] ?? width;
    return {
      x: startX,
      y: 0,
      w: endX - startX,
      h: height,
    };
  };

  return {
    outerRear: makeRect(0),
    outerFront: makeRect(1),
    insideFront: makeRect(2),
    insideBack: makeRect(3),
  };
};

describe('createPrintReadyCard', () => {
  it('places the Carderoo logo on the outer rear panel', async () => {
    const frontBuffer = await sharp({
      create: { width: 100, height: 100, channels: 3, background: '#ffffff' },
    })
      .png()
      .toBuffer();
    const frontBase64 = frontBuffer.toString('base64');

    const logoBuffer = await sharp({
      create: { width: 10, height: 10, channels: 3, background: '#000000' },
    })
      .png()
      .toBuffer();
    const logoDataUrl = `data:image/png;base64,${logoBuffer.toString('base64')}`;

    const result = await createPrintReadyCard(frontBase64, {
      logoUrl: logoDataUrl,
    });

    const card = sharp(result);
    const metadata = await card.metadata();

    if (metadata.width === undefined || metadata.height === undefined) {
      throw new Error('missing card dimensions');
    }

    expect(metadata.width).toBe(4937);
    expect(metadata.height).toBe(1854);

    const rects = buildPanelRects(metadata.width, metadata.height);
    const outerRear = rects.outerRear;

    const panelBuffer = await card
      .extract({
        left: outerRear.x,
        top: outerRear.y,
        width: outerRear.w,
        height: outerRear.h,
      })
      .raw()
      .toBuffer();

    const hasNonWhitePixel = panelBuffer.some((value) => value !== 255);

    expect(hasNonWhitePixel).toBe(true);
  });
});
