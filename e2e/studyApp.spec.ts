import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { allQuestions } from '../src/data/frenchData';
import type { StudyQuestion } from '../src/types/french';

async function findVisibleQuestion(page: Page): Promise<StudyQuestion> {
  const promptText = (
    await page.locator('section[aria-label^="Câu hỏi "] p[lang="fr"]').first().innerText()
  ).trim();
  const match = allQuestions.find((q) => q.prompt.trim() === promptText);
  if (!match) {
    throw new Error(`Could not match visible prompt in dataset: "${promptText}"`);
  }
  return match;
}

function optionKeyToDigit(key: string): string {
  const map: Record<string, string> = { A: '1', B: '2', C: '3', D: '4' };
  return map[key] ?? '1';
}

test.describe('French Study App E2E & Accessibility', () => {
  test('Cheat-sheet Active Recall hides and reveals irregular verbs and filters vocabulary', async ({ page }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Nội dung ôn tập chỉ dùng để luyện tập tư duy!' }),
    ).toBeVisible();
    await expect(page.getByLabel('Chọn bộ đề ôn tập')).toHaveCount(0);

    await page.getByRole('tab', { name: /Tra cứu nhanh/ }).click();
    await page.getByRole('button', { name: 'Bất quy tắc' }).click();
    await expect(page.getByText('ser-')).toBeVisible();

    await page.getByRole('button', { name: 'Chế độ tự dò' }).click();
    await expect(page.getByText('ser-')).toHaveCount(0);

    await page.getByRole('button', { name: 'Hiện nội dung: Dò gốc' }).first().click();
    await expect(page.getByText('ser-')).toBeVisible();

    await page.getByRole('button', { name: /Từ vựng \(48\)/ }).click();
    await page.getByLabel('Tìm kiếm từ vựng tiếng Pháp hoặc tiếng Việt').fill('etage');
    await expect(page.getByText("l'étage")).toBeVisible();

    await page.getByLabel('Tìm kiếm từ vựng tiếng Pháp hoặc tiếng Việt').fill('parapluie');
    await expect(page.getByText('un parapluie')).toBeVisible();
    await expect(page.getByText('le salon')).toHaveCount(0);
  });

  test('Hardening: Reset clears local state & stats, Arrow keys switch WAI-ARIA tabs, and extreme inputs do not overflow', async ({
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

    const tabPractice = page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ });
    await expect(tabPractice).toHaveAttribute('aria-selected', 'true');
    await tabPractice.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Tra cứu nhanh/ })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(tabPractice).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toBeVisible();

    // Filter to Bài 1 (15) and answer the current randomly shuffled question correctly
    await page.getByRole('button', { name: /Bài 1 \(15\)/ }).click();
    const firstQ = await findVisibleQuestion(page);
    await page.keyboard.press(optionKeyToDigit(firstQ.correctAnswer));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('stats-total-achieved')).toHaveText('1');
    await expect(page.getByTestId('stats-total-unachieved')).toHaveText('59');

    // Click Đặt lại -> local state & stats reset immediately without reload
    await page.getByRole('button', { name: 'Đặt lại' }).click();
    await page.getByRole('button', { name: 'Xác nhận xóa' }).click();
    await expect(page.getByTestId('correct-banner')).toHaveCount(0);
    await expect(page.getByTestId('stats-total-achieved')).toHaveText('0');
    await expect(page.getByTestId('stats-total-unachieved')).toHaveText('60');

    // Extreme 120-char + emoji input on Bài 3A should show hint without horizontal overflow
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

  test('All 3 exercise types (shuffled), keyboard shortcuts, Attempt 1 hint, stats table, Mistake Queue reload & 0 console issues', async ({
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
    await expect(page.getByTestId('stats-table')).toBeVisible();
    await expect(page.getByTestId('stats-total-achieved')).toHaveText('0');
    await expect(page.getByTestId('stats-total-unachieved')).toHaveText('60');

    // Verify "Trộn lại" reshuffle control works
    await page.getByRole('button', { name: 'Trộn lại' }).click();

    // 1a. Trắc nghiệm (Bài 1) with keyboard H, 1-4, Enter
    await page.getByRole('button', { name: /Bài 1 \(15\)/ }).click();
    const mcq1 = await findVisibleQuestion(page);
    const wrongKeys = (['A', 'B', 'C', 'D'] as const).filter((k) => k !== mcq1.correctAnswer);

    await page.keyboard.press('h');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await expect(page.getByTestId('signal-highlight').first()).toBeVisible();
    await page.keyboard.press('h');
    await expect(page.getByTestId('guided-hint-banner')).toHaveCount(0);

    // Attempt 1 wrong -> highlights signal + shows hint, does NOT reveal answer
    await page.keyboard.press(optionKeyToDigit(wrongKeys[0]));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await expect(page.getByTestId('revealed-banner')).toHaveCount(0);

    // Attempt 2 wrong -> reveals answer & adds to Mistake Queue
    await page.keyboard.press(optionKeyToDigit(wrongKeys[1]));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('revealed-banner')).toBeVisible();
    await expect(page.getByTestId('mistake-badge')).toHaveText('1');

    // Advance to next shuffled MCQ and answer correctly
    await page.keyboard.press('Enter');
    const mcq2 = await findVisibleQuestion(page);
    await page.keyboard.press(optionKeyToDigit(mcq2.correctAnswer));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('stats-total-achieved')).toHaveText('1');
    await expect(page.getByTestId('stats-total-unachieved')).toHaveText('59');

    // 1b. Chia động từ (Bài 3A) with Alt+H, typing + Enter
    await page.getByRole('button', { name: /Bài 3A \(10\)/ }).click();
    const conjQ = await findVisibleQuestion(page);
    const conjInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await conjInput.focus();
    await page.keyboard.press('Alt+h');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await page.keyboard.press('Alt+h');
    await expect(page.getByTestId('guided-hint-banner')).toHaveCount(0);

    await conjInput.fill(conjQ.correctAnswer);
    await conjInput.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('passage-blank-' + conjQ.blankNumber)).toHaveText(conjQ.correctAnswer);

    // 1c. Điền từ có bấm nút dấu tiếng Pháp (Bài 4 — find Q1 achèterai if not first, or navigate until Q1)
    await page.getByRole('button', { name: /Bài 4 \(10\)/ }).click();
    let b4Q = await findVisibleQuestion(page);
    while (b4Q.blankNumber !== 1) {
      await page.getByRole('button', { name: 'Tiếp' }).click();
      b4Q = await findVisibleQuestion(page);
    }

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
    await expect(page.getByTestId('stats-total-achieved')).toHaveText('3');
    await expect(page.getByTestId('stats-total-unachieved')).toHaveText('57');

    // 2. Reload page & verify Mistake Queue persistence + 2x graduation
    await page.reload();
    await expect(page.getByTestId('mistake-badge')).toHaveText('1');
    await page.getByRole('tab', { name: /Hàng đợi lỗi sai/ }).click();
    await expect(page.getByTestId('mistake-streak')).toContainText('0/2');
    await page.screenshot({ path: testInfo.outputPath('verify-mistake-queue.png'), fullPage: false });

    await page.keyboard.press(optionKeyToDigit(mcq1.correctAnswer));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('mistake-streak')).toContainText('1/2');

    await page.keyboard.press('Enter');
    await page.keyboard.press(optionKeyToDigit(mcq1.correctAnswer));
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

    // Tab 1 (default): Practice (Bài 3A passage + conjugation input + stats table)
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
