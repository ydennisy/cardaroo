import { test, expect } from '@playwright/test';

const imageBase64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';
const imageBuffer = Buffer.from(imageBase64, 'base64');

test('card creation to checkout flow', async ({ page }) => {
  test.setTimeout(300000);
  await page.goto('/create');
  await page.setInputFiles('input[type="file"]', {
    name: 'image.png',
    mimeType: 'image/png',
    buffer: imageBuffer,
  });
  await page.click('text=Continue');
  await page.fill('textarea', 'e2e test card');
  await page.getByText('Birthday').click();
  await page.getByText('Cartoon').click();
  const [generateRes] = await Promise.all([
    page.waitForResponse('**/generate-card'),
    page.click('text=Generate Card'),
  ]);
  const { result: card } = await generateRes.json();
  const useGcloud = process.env.USE_GCLOUD_STORAGE === 'true';
  if (useGcloud) {
    expect(card.url).toContain('https://storage.googleapis.com');
  } else {
    expect(card.url).toContain('http://localhost');
  }
  await page.getByText('Your Card is Ready!').waitFor();
  await page.click('text=Choose Delivery');
  await page.getByText('Physical Card').click();
  const quoteRes = await page.waitForResponse('**/get-quote*');
  const { quotes } = await quoteRes.json();
  expect(quotes.length).toBeGreaterThan(0);
  await page.locator('input[type="radio"]').first().check();
  await page.click('text=Continue to Delivery Address');
  await page.getByPlaceholder('John').fill('John');
  await page.getByPlaceholder('Doe').fill('Doe');
  await page.getByPlaceholder('123 Main Street').fill('10 Downing St');
  await page.getByPlaceholder('London').first().fill('London');
  await page.getByPlaceholder('Greater London').fill('London');
  await page.getByPlaceholder('SW1A 1AA').fill('SW1A 2AA');
  const [orderRes, checkoutRes] = await Promise.all([
    page.waitForResponse('**/orders'),
    page.waitForResponse(
      (resp) =>
        resp.url().includes('/orders/') && resp.url().endsWith('/checkout')
    ),
    page.click('text=Proceed to Payment'),
  ]);
  expect(orderRes.ok()).toBeTruthy();
  const { order } = await orderRes.json();
  expect(order.id).toBeTruthy();
  expect(checkoutRes.url()).toContain(`/orders/${order.id}/checkout`);
  const { result: checkout } = await checkoutRes.json();
  expect(checkout.checkoutUrl ?? checkout.url).toBeTruthy();
});
