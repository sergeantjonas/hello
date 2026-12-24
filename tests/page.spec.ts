import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { helloSchema } from '../src/contract/hello.ts';

const running = (page: Page) => page.getByRole('region', { name: 'What is running' });

const states = [
  {
    name: 'with the data',
    open: async (page: Page) => {
      await page.goto('/');
      await expect(running(page).getByText('Answering')).toBeVisible();
    },
  },
  {
    name: 'with the error',
    open: async (page: Page) => {
      await page.route('**/api/hello', (route) => route.fulfill({ status: 500 }));
      await page.goto('/');
      await expect(page.getByRole('alert')).toBeVisible();
    },
  },
];

test('shows what the API answers', async ({ page, request }) => {
  const hello = helloSchema.parse(await (await request.get('/api/hello')).json());

  await page.goto('/');

  await expect(running(page).getByText(hello.name, { exact: true })).toBeVisible();
  await expect(running(page).getByText(hello.commit.slice(0, 12))).toBeVisible();
  await expect(running(page).locator('time')).toHaveAttribute('datetime', hello.startedAt);
});

test('shows an error when the API fails, and the data after a retry', async ({ page }) => {
  let failing = true;
  await page.route('**/api/hello', (route) =>
    failing ? route.fulfill({ status: 500 }) : route.continue(),
  );

  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('The server did not answer');

  failing = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(running(page).getByText('Answering')).toBeVisible();
  await expect(page.getByRole('alert')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'What is running' })).toBeFocused();
});

test('keeps the data when checking again fails', async ({ page }) => {
  let failing = false;
  await page.route('**/api/hello', (route) =>
    failing ? route.fulfill({ status: 500 }) : route.continue(),
  );
  await page.goto('/');
  await expect(running(page).getByText('Answering')).toBeVisible();

  failing = true;
  const again = page.getByRole('button', { name: 'Check again' });
  // By keyboard: Safari does not move focus to a button that is clicked.
  await again.focus();
  await again.press('Enter');

  await expect(page.getByRole('alert')).toContainText('did not answer this time');
  await expect(running(page).locator('time')).toBeVisible();
  await expect(again).toBeFocused();
});

for (const state of states) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`has no accessibility errors ${state.name}, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await state.open(page);

      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });
  }

  test(`does not scroll sideways ${state.name}`, async ({ page }) => {
    await state.open(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
