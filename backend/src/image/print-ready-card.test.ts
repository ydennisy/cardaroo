import { describe, it, expect, vi, afterEach } from 'vitest';
import { createPrintReadyCard } from './print-ready-card';
import sharp from 'sharp';

// Mock the config module to prevent it from parsing process.env
vi.mock('../config.js', () => ({
  config: {
    CARDAROO_LOGO_URL: undefined,
  },
}));

// Import the mocked config so we can manipulate it in tests
import { config } from '../config.js';

// A base64-encoded 1x1 transparent PNG
const TEST_IMAGE_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

describe('createPrintReadyCard', () => {
  afterEach(() => {
    // Reset the config to its default mocked state after each test
    config.CARDAROO_LOGO_URL = undefined;
  });

  it('should place the Cardaroo logo on the back of the card', async () => {
    const outputBuffer = await createPrintReadyCard(TEST_IMAGE_BASE64);
    const outputImage = sharp(outputBuffer);
    const metadata = await outputImage.metadata();

    // The card template is split into 4 panels horizontally. The back panel is the first one.
    const panelWidth = Math.round((metadata.width ?? 0) / 4);
    const panelHeight = metadata.height ?? 0;

    // Extract the back panel
    const backPanelBuffer = await outputImage
      .extract({ left: 0, top: 0, width: panelWidth, height: panelHeight })
      .toBuffer();

    const backPanelImage = sharp(backPanelBuffer);
    const stats = await backPanelImage.stats();

    // The logo is black and white, and the background is white. If the logo is present,
    // the average color of the panel should not be pure white (255).
    // This is a simple heuristic to confirm the logo was composited.
    const averageColor = (stats.channels[0].mean + stats.channels[1].mean + stats.channels[2].mean) / 3;
    expect(averageColor).toBeLessThan(255);
  });

  it('should fetch the logo from the URL specified in config', async () => {
    // This is a real 1x1 transparent PNG.
    const transparentPixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    const logoUrl = `data:image/png;base64,${transparentPixel}`;

    config.CARDAROO_LOGO_URL = logoUrl;

    const outputBuffer = await createPrintReadyCard(TEST_IMAGE_BASE64);
    const outputImage = sharp(outputBuffer);
    const metadata = await outputImage.metadata();

    const panelWidth = Math.round((metadata.width ?? 0) / 4);
    const panelHeight = metadata.height ?? 0;

    const backPanelBuffer = await outputImage
      .extract({ left: 0, top: 0, width: panelWidth, height: panelHeight })
      .toBuffer();

    const stats = await sharp(backPanelBuffer).stats();
    const averageColor = (stats.channels[0].mean + stats.channels[1].mean + stats.channels[2].mean) / 3;

    // With a transparent logo, the back panel should be pure white.
    expect(averageColor).toBeCloseTo(255);
  });
});