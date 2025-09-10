import { test, expect } from '@playwright/test';

test.describe('Create Card Page', () => {
  test('should display the create page with upload step initially', async ({
    page,
  }) => {
    await page.goto('/create');

    // Check that the page loads with the correct title
    await expect(page.locator('h1')).toContainText('Create Your AI Card');

    // Check that upload step is active
    const uploadStep = page
      .locator('[data-testid="step-upload"]')
      .or(page.locator('text=Upload'));
    await expect(uploadStep).toBeVisible();

    // Check for file upload area
    const uploadArea = page
      .locator('input[type="file"]')
      .or(page.locator('[data-testid="file-upload"]'))
      .or(page.locator('text="Upload Image"'))
      .first();
    await expect(uploadArea).toBeVisible();
  });

  test('should show progress steps', async ({ page }) => {
    await page.goto('/create');

    // Check that all steps are displayed
    const steps = ['Upload', 'Customize', 'Generate', 'Send'];

    for (const step of steps) {
      await expect(page.locator(`text=${step}`).first()).toBeVisible();
    }
  });

  test('should have proper form structure', async ({ page }) => {
    await page.goto('/create');

    // The page should have some form of interactive elements
    // This is a basic test to ensure the page renders properly
    const pageContent = page.locator('body');
    await expect(pageContent).toBeVisible();

    // Should have some kind of card creation interface
    const hasCreateInterface = await page
      .locator('input, button, select, textarea')
      .count();
    expect(hasCreateInterface).toBeGreaterThan(0);
  });

  test('should be accessible', async ({ page }) => {
    await page.goto('/create');

    // Basic accessibility check - page should have a title
    await expect(page).toHaveTitle(/.+/);

    // Page should have proper heading structure
    const headings = page.locator('h1, h2, h3, h4, h5, h6');
    const headingCount = await headings.count();
    expect(headingCount).toBeGreaterThan(0);
  });
});
