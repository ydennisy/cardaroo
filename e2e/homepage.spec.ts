import { test, expect } from '@playwright/test';

test.describe('Homepage', () => {
  test('should display the homepage with hero section and example cards', async ({
    page,
  }) => {
    await page.goto('/');

    // Check that the page loads and has the main heading
    await expect(page.locator('h2')).toHaveText(
      'Create Personalized AI Cards in Seconds'
    );

    // Check for the description text
    await expect(page.locator('p')).toContainText(
      'Upload your photo, describe your vision'
    );

    // Check that example cards are displayed
    const exampleCards = page.locator('.grid .group');
    await expect(exampleCards).toHaveCount(3);

    // Check first example card content
    const firstCard = exampleCards.first();
    await expect(firstCard.locator('h3')).toHaveText('Happy Birthday Sarah!');
    await expect(firstCard.locator('p').first()).toHaveText(
      'Hope your day is amazing'
    );

    // Check that the CTA button exists and has correct text
    const ctaButton = page.locator('a[href="/create"] button');
    await expect(ctaButton).toBeVisible();
    await expect(ctaButton).toContainText('Start Creating Your Card');
  });

  test('should navigate to create page when CTA button is clicked', async ({
    page,
  }) => {
    await page.goto('/');

    // Click the CTA button
    await page.locator('a[href="/create"] button').click();

    // Wait for navigation and check URL
    await expect(page).toHaveURL('/create');
  });

  test('should have responsive design with proper layout', async ({ page }) => {
    await page.goto('/');

    // Check that the page has proper mobile-first responsive classes
    const gridContainer = page.locator('.grid');
    await expect(gridContainer).toHaveClass(/grid-cols-1/);
    await expect(gridContainer).toHaveClass(/md:grid-cols-3/);

    // Check that cards have hover effects
    const firstCard = page.locator('.group').first();
    await expect(firstCard.locator('.transform')).toHaveClass(
      /group-hover:scale-105/
    );
  });
});
