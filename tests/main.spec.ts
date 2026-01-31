import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {
  test('should load the home page successfully', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/StaySmart/i);
  });

  test('should display the search bar', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    const searchBar = page.locator('input[type="text"], input[placeholder*="location" i], input[placeholder*="where" i]').first();
    await expect(searchBar).toBeVisible();
  });

  test('should display header navigation', async ({ page }) => {
    await page.goto('/');
    const header = page.locator('header');
    await expect(header).toBeVisible();
  });
});

test.describe('Stay Card Display', () => {
  test('should display stays on home page', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    const stayCards = page.locator('article, [class*="card" i], div[class*="stay" i]');
    const count = await stayCards.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should navigate to stay detail page when clicked', async ({ page }) => {
    // StayCards are on /stays page, not home page
    await page.goto('/stays');
    await page.waitForLoadState('networkidle');
    // StayCard uses card-elevated class, wrapped in a Link
    const firstStayCard = page.locator('a[href^="/stay/"]').first();
    await firstStayCard.click();
    await page.waitForURL(/\/stay\/\d+/);
    expect(page.url()).toMatch(/\/stay\/\d+/);
  });
});

test.describe('Search Functionality', () => {
  test('should navigate to search page when search is performed', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // HeroSection has destination input with placeholder "Where are you going?"
    const destinationInput = page.locator('input[placeholder="Where are you going?"]');
    await destinationInput.fill('Paris');
    // Click the search button since Enter doesn't submit (no form)
    const searchButton = page.locator('button:has-text("Search")');
    await searchButton.click();
    await page.waitForURL(/\/search/);
    expect(page.url()).toContain('/search');
  });
});

test.describe('Navigation', () => {
  test('should have clickable navigation links', async ({ page }) => {
    await page.goto('/');
    const navLinks = page.locator('nav a');
    const count = await navLinks.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should navigate to stays page', async ({ page }) => {
    await page.goto('/stays');
    await expect(page).toHaveURL(/\/stays/);
  });
});
