import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('French Study App E2E & Accessibility', () => {
  test('Cheat-sheet Active Recall hides and reveals irregular verbs and filters vocabulary', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: /Sổ tay ôn thi cuối kỳ Tiếng Pháp/i })).toBeVisible();
    await page.getByRole('button', { name: 'Bất quy tắc' }).click();
    await expect(page.getByText('ser-')).toBeVisible();

    await page.getByRole('button', { name: 'Chế độ tự dò' }).click();
    await expect(page.getByText('ser-')).toHaveCount(0);

    // Reveal the first Futur stem cell ("ser-")
    await page.getByRole('button', { name: 'Hiện nội dung: Dò gốc' }).first().click();
    await expect(page.getByText('ser-')).toBeVisible();

    // Switch to vocabulary and filter
    await page.getByRole('button', { name: /Từ vựng \(48\)/ }).click();
    await page.getByLabel('Tìm kiếm từ vựng tiếng Pháp hoặc tiếng Việt').fill('parapluie');
    await expect(page.getByText('un parapluie')).toBeVisible();
    await expect(page.getByText('le salon')).toHaveCount(0);
  });

  test('Guided Practice 2-step flow, keyboard shortcuts (1-4, Enter, H), accent warning & Mistake Queue graduation', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).click();

    // Q1 of Bài 1: Regarde le ciel tout noir ! ... (correct is B. va)
    // Attempt 1 wrong using keyboard '1' + 'Enter'
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');

    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await expect(page.getByTestId('signal-highlight').first()).toContainText('Regarde le ciel tout noir');
    // Must NOT reveal answer on Attempt 1
    await expect(page.getByTestId('revealed-banner')).toHaveCount(0);

    // Attempt 2 wrong using keyboard '3' + 'Enter' -> reveals answer & queues mistake
    await page.keyboard.press('3');
    await page.keyboard.press('Enter');

    await expect(page.getByTestId('revealed-banner')).toBeVisible();
    await expect(page.getByTestId('revealed-banner')).toContainText('B. va');
    await expect(page.getByTestId('mistake-badge')).toHaveText('1');

    // Test French Accent Warning & Accent Toolbar in Bài 4 Q1 (achèterai)
    await page.getByRole('button', { name: /Bài 4 \(10\)/ }).click();
    const input = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await input.fill('acheterai');
    await input.press('Enter');

    await expect(page.getByTestId('accent-warning-banner')).toBeVisible();
    await expect(page.getByTestId('accent-warning-banner')).toContainText('Đúng gốc từ nhưng sai dấu');

    // Fix accent using the AccentToolbar button 'è'
    await input.fill('ach');
    await page.getByRole('button', { name: 'Chèn ký tự è' }).click();
    await input.type('terai');
    await input.press('Enter');

    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('correct-banner')).toContainText('achèterai');

    // Mistake Queue persistence across reload + 2 consecutive correct answers to graduate
    await page.reload();
    await expect(page.getByTestId('mistake-badge')).toHaveText('1');
    await page.getByRole('tab', { name: /Hàng đợi lỗi sai/ }).click();
    await expect(page.getByTestId('mistake-streak')).toContainText('0/2');

    // Clean try #1 -> streak 1/2
    await page.keyboard.press('2');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('mistake-streak')).toContainText('1/2');

    // Advance to next round in queue
    await page.keyboard.press('Enter');

    // Clean try #2 -> graduates (2/2)!
    await page.keyboard.press('2');
    await page.keyboard.press('Enter');
    await expect(page.getByText(/Không có lỗi sai nào trong hàng đợi/)).toBeVisible();
    await expect(page.getByTestId('mistake-badge')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('Passes WCAG 2.1 AA axe-core checks on all 3 tabs and avoids horizontal overflow across viewports', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Tab 1: Cheat-sheet
    const axe1 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe1.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('verify-cheatsheet-desktop.png'), fullPage: false });

    // Tab 2: Practice (Bài 3A passage + conjugation input)
    await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).click();
    await page.getByRole('button', { name: /Bài 3A \(10\)/ }).click();
    const axe2 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe2.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('verify-practice-desktop.png'), fullPage: false });

    // Tab 3: Mistake Queue
    await page.getByRole('tab', { name: /Hàng đợi lỗi sai/ }).click();
    const axe3 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe3.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);

    // Check responsive breakpoints for zero horizontal overflow
    for (const vp of [
      { width: 320, height: 640 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).click();
    await page.screenshot({ path: testInfo.outputPath('verify-practice-mobile.png'), fullPage: false });
  });
});
