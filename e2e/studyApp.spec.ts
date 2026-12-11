import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('French Study App E2E & Accessibility', () => {
  test('Cheat-sheet Active Recall hides and reveals irregular verbs and filters vocabulary', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: /Sổ tay ôn thi cuối kỳ Tiếng Pháp/i })).toBeVisible();
    await page.getByRole('tab', { name: /Tra cứu nhanh/ }).click();
    await page.getByRole('button', { name: 'Bất quy tắc' }).click();
    await expect(page.getByText('ser-')).toBeVisible();

    await page.getByRole('button', { name: 'Chế độ tự dò' }).click();
    await expect(page.getByText('ser-')).toHaveCount(0);

    await page.getByRole('button', { name: 'Hiện nội dung: Dò gốc' }).first().click();
    await expect(page.getByText('ser-')).toBeVisible();

    await page.getByRole('button', { name: /Từ vựng \(48\)/ }).click();
    // Diacritic-insensitive search ('etage' matches "l'étage")
    await page.getByLabel('Tìm kiếm từ vựng tiếng Pháp hoặc tiếng Việt').fill('etage');
    await expect(page.getByText("l'étage")).toBeVisible();

    await page.getByLabel('Tìm kiếm từ vựng tiếng Pháp hoặc tiếng Việt').fill('parapluie');
    await expect(page.getByText('un parapluie')).toBeVisible();
    await expect(page.getByText('le salon')).toHaveCount(0);
  });

  test('Hardening: Reset clears local state, Arrow keys switch WAI-ARIA tabs, and extreme inputs do not overflow', async ({
    page,
  }) => {
    const consoleIssues: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => consoleIssues.push(`[pageerror] ${err.message}`));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // Luyện tập có hướng dẫn is active by default; ArrowRight switches to Tra cứu nhanh, ArrowLeft returns
    const tabPractice = page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ });
    await expect(tabPractice).toHaveAttribute('aria-selected', 'true');
    await tabPractice.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Tra cứu nhanh/ })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(tabPractice).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toBeVisible();

    // Answer Q1 correctly, then click Đặt lại -> state must reset immediately without reload
    await page.keyboard.press('2');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();

    await page.getByRole('button', { name: 'Đặt lại' }).click();
    await page.getByRole('button', { name: 'Xác nhận xóa' }).click();
    await expect(page.getByTestId('correct-banner')).toHaveCount(0);
    await expect(page.getByLabel('Tiến độ hoàn thành')).toContainText('0/60');

    // Extreme 120-char + emoji input on Bài 3A should show wrong feedback without horizontal overflow
    await page.getByRole('button', { name: /Bài 3A \(10\)/ }).click();
    const conjInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await conjInput.fill(`${'longuephrase'.repeat(10)} 😅`);
    await conjInput.press('Enter');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(consoleIssues).toEqual([]);
  });

  test('All 3 exercise types, keyboard shortcuts (1-4, Enter, H/Alt+H), Attempt 1 hint, Mistake Queue reload & 0 console issues', async ({
    page,
  }, testInfo) => {
    const consoleIssues: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => consoleIssues.push(`[pageerror] ${err.message}`));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ })).toHaveAttribute('aria-selected', 'true');

    // 1a. Trắc nghiệm (Bài 1 Q1 & Q2) with keyboard H, 1-4, Enter
    await page.keyboard.press('h');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await expect(page.getByTestId('signal-highlight').first()).toContainText('Regarde le ciel tout noir');
    await page.keyboard.press('h');
    await expect(page.getByTestId('guided-hint-banner')).toHaveCount(0);

    // Attempt 1 wrong using '1' + 'Enter' -> highlights signal + shows hint, does NOT reveal answer
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await expect(page.getByTestId('signal-highlight').first()).toContainText('Regarde le ciel tout noir');
    await expect(page.getByTestId('revealed-banner')).toHaveCount(0);

    // Attempt 2 wrong using '3' + 'Enter' -> reveals B. va & adds to Mistake Queue
    await page.keyboard.press('3');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('revealed-banner')).toBeVisible();
    await expect(page.getByTestId('revealed-banner')).toContainText('B. va');
    await expect(page.getByTestId('mistake-badge')).toHaveText('1');

    // Advance to Q2 via Enter and answer correctly using '3' + 'Enter' (C. aurai)
    await page.keyboard.press('Enter');
    await expect(page.getByText('Câu 2')).toBeVisible();
    await page.keyboard.press('3');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('correct-banner')).toContainText('C. aurai');

    // 1b. Chia động từ (Bài 3A Q1) with Alt+H, typing + Enter
    await page.getByRole('button', { name: /Bài 3A \(10\)/ }).click();
    const conjInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await conjInput.focus();
    await page.keyboard.press('Alt+h');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await page.keyboard.press('Alt+h');
    await expect(page.getByTestId('guided-hint-banner')).toHaveCount(0);

    await conjInput.fill('sera');
    await conjInput.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('passage-blank-1')).toHaveText('sera');
    await conjInput.press('Enter');
    await expect(page.getByText('Câu 2')).toBeVisible();

    // 1c. Điền từ có bấm nút dấu tiếng Pháp (Bài 4 Q1)
    await page.getByRole('button', { name: /Bài 4 \(10\)/ }).click();
    const vocabInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await vocabInput.fill('acheterai');
    await vocabInput.press('Enter');
    await expect(page.getByTestId('accent-warning-banner')).toBeVisible();
    await expect(page.getByTestId('accent-warning-banner')).toContainText('Đúng gốc từ nhưng sai dấu');

    await vocabInput.fill('ach');
    await page.getByRole('button', { name: 'Chèn ký tự è' }).click();
    await vocabInput.type('terai');
    await vocabInput.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('correct-banner')).toContainText('achèterai');

    // 2. Reload page & verify Mistake Queue persistence + 2x graduation
    await page.reload();
    await expect(page.getByTestId('mistake-badge')).toHaveText('1');
    await page.getByRole('tab', { name: /Hàng đợi lỗi sai/ }).click();
    await expect(page.getByTestId('mistake-streak')).toContainText('0/2');
    await page.screenshot({ path: testInfo.outputPath('verify-mistake-queue.png'), fullPage: false });

    await page.keyboard.press('2');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('mistake-streak')).toContainText('1/2');

    await page.keyboard.press('Enter');
    await page.keyboard.press('2');
    await page.keyboard.press('Enter');
    await expect(page.getByText(/Không có lỗi sai nào trong hàng đợi/)).toBeVisible();
    await expect(page.getByTestId('mistake-badge')).toHaveCount(0);

    expect(consoleIssues).toEqual([]);
  });

  test('Passes WCAG 2.1 AA axe-core checks on all 3 tabs and avoids horizontal overflow across viewports', async ({
    page,
  }, testInfo) => {
    const consoleIssues: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => consoleIssues.push(`[pageerror] ${err.message}`));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Tab 1 (default): Practice (Bài 3A passage + conjugation input)
    await expect(page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: /Bài 3A \(10\)/ }).click();
    const axe1 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe1.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('verify-desktop-1280.png'), fullPage: false });

    // Tab 2: Cheat-sheet
    await page.getByRole('tab', { name: /Tra cứu nhanh/ }).click();
    const axe2 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe2.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);

    // Tab 3: Mistake Queue
    await page.getByRole('tab', { name: /Hàng đợi lỗi sai/ }).click();
    const axe3 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe3.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);

    // Check responsive breakpoints (including 1280px and 390px) for zero horizontal overflow
    for (const vp of [
      { width: 320, height: 640 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('tab', { name: /Tra cứu nhanh/ }).click();
    const axeMobileCheat = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axeMobileCheat.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('verify-cheatsheet-mobile-390.png'), fullPage: false });

    await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).click();
    await page.getByRole('button', { name: /Bài 4 \(10\)/ }).click();
    const axeMobilePractice = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axeMobilePractice.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);

    // Verify >= 44px mobile touch target height on accent key, primary CTA, and main tab
    const accentBox = await page.getByRole('button', { name: 'Chèn ký tự è' }).boundingBox();
    const checkBox = await page.getByRole('button', { name: 'Kiểm tra' }).boundingBox();
    const tabBox = await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).boundingBox();
    expect(accentBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(checkBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(tabBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    await page.screenshot({ path: testInfo.outputPath('verify-mobile-390.png'), fullPage: false });

    expect(consoleIssues).toEqual([]);
  });
});
