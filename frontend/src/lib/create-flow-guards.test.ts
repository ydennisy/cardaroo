import { describe, expect, it } from 'vitest';
import {
  getNextCreateStep,
  getSafeCreateStep,
  hasRequiredCardData,
} from './create-flow-guards';

describe('hasRequiredCardData', () => {
  it('returns true when all required fields are non-empty', () => {
    expect(
      hasRequiredCardData({
        description: 'A warm birthday card',
        occasion: 'birthday',
        artStyle: 'watercolor',
      })
    ).toBe(true);
  });

  it('returns false for whitespace-only values', () => {
    expect(
      hasRequiredCardData({
        description: ' ',
        occasion: 'birthday',
        artStyle: 'watercolor',
      })
    ).toBe(false);
  });
});

describe('getSafeCreateStep', () => {
  it('redirects to upload when no image is present', () => {
    expect(
      getSafeCreateStep('generate', {
        hasUpload: false,
        hasCardData: false,
        hasSelectedCard: false,
      })
    ).toBe('upload');
  });

  it('redirects to customize when card details are missing', () => {
    expect(
      getSafeCreateStep('fulfill', {
        hasUpload: true,
        hasCardData: false,
        hasSelectedCard: false,
      })
    ).toBe('customize');
  });

  it('redirects to generate when no card is selected', () => {
    expect(
      getSafeCreateStep('fulfill', {
        hasUpload: true,
        hasCardData: true,
        hasSelectedCard: false,
      })
    ).toBe('generate');
  });

  it('allows navigating backward to earlier completed steps', () => {
    expect(
      getSafeCreateStep('customize', {
        hasUpload: true,
        hasCardData: true,
        hasSelectedCard: true,
      })
    ).toBe('customize');
  });
});

describe('getNextCreateStep', () => {
  it('does not regress to a stale query step after local step advances', () => {
    expect(
      getNextCreateStep({
        currentStep: 'customize',
        queryStep: 'upload',
        previousQueryStep: 'upload',
        prerequisites: {
          hasUpload: true,
          hasCardData: false,
          hasSelectedCard: false,
        },
      })
    ).toBe('customize');
  });

  it('respects a newly changed query step and guards it safely', () => {
    expect(
      getNextCreateStep({
        currentStep: 'upload',
        queryStep: 'generate',
        previousQueryStep: 'upload',
        prerequisites: {
          hasUpload: true,
          hasCardData: false,
          hasSelectedCard: false,
        },
      })
    ).toBe('customize');
  });
});
