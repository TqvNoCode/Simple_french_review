import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { allQuestions, verbConjugationDb } from '../src/data/frenchData';
import { buildConjugationDrillQuestion } from '../src/lib/conjugationEngine';
import type { ConjugationTenseKey, FrenchSubject, StudyQuestion } from '../src/types/french';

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
  test('5-tab order ends with Tra cứu nhanh and Active Recall + 15 irregular participles + search work', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Nội dung ôn tập chỉ dùng để luyện tập tư duy!' }),
    ).toBeVisible();
    await expect(page.getByLabel('Chọn bộ đề ôn tập')).toHaveCount(0);

    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(5);
    await expect(tabs.nth(0)).toContainText('Luyện tập có hướng dẫn');
    await expect(tabs.nth(1)).toContainText('Chia động từ');
    await expect(tabs.nth(2)).toContainText('Hàng đợi lỗi sai');
    await expect(tabs.nth(3)).toContainText('Thống kê');
    await expect(tabs.nth(4)).toContainText('Tra cứu nhanh');

    await tabs.nth(4).click();
    await page.getByRole('button', { name: 'Bất quy tắc' }).click();
    await expect(page.getByText('ser-')).toBeVisible();
    await expect(page.getByText('15 động từ')).toBeVisible();
    await expect(page.getByText('boire')).toBeVisible();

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

  test('Hardening: Header Đạt/Chưa đạt starts at 0, Reset clears state, Arrow keys switch 5 WAI-ARIA tabs', async ({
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

    await expect(page.getByTestId('header-achieved-count')).toHaveText('0');
    await expect(page.getByTestId('header-failed-count')).toHaveText('0');

    const tabPractice = page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ });
    await expect(tabPractice).toHaveAttribute('aria-selected', 'true');
    await tabPractice.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Chia động từ/ })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Hàng đợi lỗi sai/ })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Thống kê/ })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Tra cứu nhanh/ })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(tabPractice).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toBeVisible();

    // Filter to Trắc nghiệm (40) and answer correctly -> Đạt = 1, Chưa đạt = 0
    await page.getByRole('button', { name: 'Trắc nghiệm (40)' }).click();
    const firstQ = await findVisibleQuestion(page);
    await page.keyboard.press(optionKeyToDigit(firstQ.correctAnswer));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('header-achieved-count')).toHaveText('1');
    await expect(page.getByTestId('header-failed-count')).toHaveText('0');

    // Click Đặt lại -> local state & counters reset immediately without reload
    await page.getByRole('button', { name: 'Đặt lại' }).click();
    await page.getByRole('button', { name: 'Xác nhận xóa' }).click();
    await expect(page.getByTestId('correct-banner')).toHaveCount(0);
    await expect(page.getByTestId('header-achieved-count')).toHaveText('0');
    await expect(page.getByTestId('header-failed-count')).toHaveText('0');

    // Extreme 120-char + emoji input on Điền từ (30) should increment Chưa đạt = 1 without overflow
    await page.getByRole('button', { name: 'Điền từ (30)' }).click();
    const conjInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await conjInput.fill(`${'longuephrase'.repeat(10)} 😅`);
    await conjInput.press('Enter');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await expect(page.getByTestId('header-failed-count')).toHaveText('1');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(consoleIssues).toEqual([]);
  });

  test('All 3 grouped categories, Attempt 1 Chưa đạt, Stats charts, Mistake Queue reload & 0 console issues', async ({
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
    await expect(page.getByTestId('header-achieved-count')).toHaveText('0');
    await expect(page.getByTestId('header-failed-count')).toHaveText('0');

    // Verify grouped filters exist with exact counts (60 EX1 + 15 EX2 Bài 1B = 75)
    await expect(page.getByRole('button', { name: 'Tất cả (75)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Trắc nghiệm (40)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Điền từ (30)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tìm lỗi sai (5)' })).toBeVisible();

    await page.getByRole('button', { name: 'Trộn lại' }).click();

    // 1. Trắc nghiệm (40): H hint, Attempt 1 wrong -> Chưa đạt becomes 1 immediately!
    await page.getByRole('button', { name: 'Trắc nghiệm (40)' }).click();
    const mcq1 = await findVisibleQuestion(page);
    const wrongKeys = (['A', 'B', 'C', 'D'] as const).filter((k) => k !== mcq1.correctAnswer);

    await page.keyboard.press('h');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await page.keyboard.press('h');
    await expect(page.getByTestId('guided-hint-banner')).toHaveCount(0);

    await page.keyboard.press(optionKeyToDigit(wrongKeys[0]));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await expect(page.getByTestId('revealed-banner')).toHaveCount(0);
    await expect(page.getByTestId('header-failed-count')).toHaveText('1');
    await expect(page.getByTestId('mistake-badge')).toHaveText('1');

    // Attempt 2 wrong -> reveals answer, Chưa đạt stays 1 (no double count)
    await page.keyboard.press(optionKeyToDigit(wrongKeys[1]));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('revealed-banner')).toBeVisible();
    await expect(page.getByTestId('header-failed-count')).toHaveText('1');

    // Advance & answer next MCQ cleanly -> Đạt = 1
    await page.keyboard.press('Enter');
    const mcq2 = await findVisibleQuestion(page);
    await page.keyboard.press(optionKeyToDigit(mcq2.correctAnswer));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('header-achieved-count')).toHaveText('1');

    // 2. Điền từ (30): Alt+H, accent mismatch warning + AccentToolbar 'è' on ex1-b4-q01 (achèterai)
    await page.getByRole('button', { name: 'Điền từ (30)' }).click();
    let fillQ = await findVisibleQuestion(page);
    while (fillQ.id !== 'ex1-b4-q01') {
      await page.getByRole('button', { name: 'Tiếp' }).click();
      fillQ = await findVisibleQuestion(page);
    }

    const fillInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await fillInput.focus();
    await page.keyboard.press('Alt+h');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await page.keyboard.press('Alt+h');
    await expect(page.getByTestId('guided-hint-banner')).toHaveCount(0);

    await fillInput.fill('acheterai');
    await fillInput.press('Enter');
    await expect(page.getByTestId('accent-warning-banner')).toBeVisible();
    await expect(page.getByTestId('accent-warning-banner')).toContainText('Đúng gốc từ nhưng sai dấu');

    await fillInput.fill('ach');
    await page.getByRole('button', { name: 'Chèn ký tự è' }).click();
    await fillInput.type('terai');
    await fillInput.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('passage-blank-1')).toHaveText('achèterai');

    // 3. Tìm lỗi sai (5)
    await page.getByRole('button', { name: 'Tìm lỗi sai (5)' }).click();
    const errQ = await findVisibleQuestion(page);
    const errInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await errInput.fill(errQ.correctAnswer);
    await errInput.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('header-achieved-count')).toHaveText('3');
    await expect(page.getByTestId('header-failed-count')).toHaveText('1');

    // 4. Dedicated Thống kê tab with donut chart & table
    await page.getByRole('tab', { name: /Thống kê/ }).click();
    await expect(page.getByTestId('stats-donut-chart')).toBeVisible();
    await expect(page.getByTestId('stats-table')).toBeVisible();
    await expect(page.getByTestId('stats-total-achieved')).toHaveText('3');
    await expect(page.getByTestId('stats-total-failed')).toHaveText('1');
    await page.screenshot({ path: testInfo.outputPath('verify-stats-desktop.png'), fullPage: false });

    // 5. Reload & verify Mistake Queue persistence + 2x graduation -> Đạt becomes 4, Chưa đạt becomes 0
    await page.reload();
    await expect(page.getByTestId('header-achieved-count')).toHaveText('3');
    await expect(page.getByTestId('header-failed-count')).toHaveText('1');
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
    await expect(page.getByTestId('header-achieved-count')).toHaveText('4');
    await expect(page.getByTestId('header-failed-count')).toHaveText('0');

    expect(consoleIssues).toEqual([]);
  });

  test('Conjugation drill tab supports tense & negative filters, guided hint, and keyboard workflow', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await page.getByRole('tab', { name: /Chia động từ/ }).click();
    await page.getByRole('button', { name: 'Futur simple' }).click();
    await page.getByRole('button', { name: 'Phủ định' }).click();

    await expect(page.getByText('Phủ định (ne ... pas)')).toBeVisible();

    const promptParagraph = page.locator('#panel-conjugation article p.font-serif').first();
    const subjectText = (await promptParagraph.locator('span[lang="fr"]').innerText()).trim() as FrenchSubject;
    const infText = (await promptParagraph.locator('strong[lang="fr"]').innerText()).trim();
    const verbEntry = verbConjugationDb.find((v) => v.infinitive === infText);
    if (!verbEntry) {
      throw new Error(`Unknown verb in conjugation drill UI: ${infText}`);
    }

    const expected = buildConjugationDrillQuestion({
      verb: verbEntry,
      subject: subjectText,
      tense: 'futur_simple' satisfies ConjugationTenseKey,
      polarity: 'negative',
    });

    const drillInput = page.locator('#conjugation-drill-input');
    await drillInput.fill('je ne sais pas du tout');
    await drillInput.press('Enter');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();

    await drillInput.fill(expected.correctAnswer);
    await drillInput.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByText('Đúng: 1')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('verify-conjugation-desktop.png'), fullPage: false });

    await page.keyboard.press('Enter');
    await expect(page.getByTestId('correct-banner')).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: testInfo.outputPath('verify-conjugation-mobile.png'), fullPage: false });
  });

  test('Passes WCAG 2.1 AA axe-core checks on all 5 tabs and avoids horizontal overflow across viewports', async ({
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

    // Scan all 5 tabs on desktop
    for (const tabRegex of [
      /Luyện tập có hướng dẫn/,
      /Chia động từ/,
      /Hàng đợi lỗi sai/,
      /Thống kê/,
      /Tra cứu nhanh/,
    ]) {
      await page.getByRole('tab', { name: tabRegex }).click();
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
    }

    await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).click();
    await page.getByRole('button', { name: 'Điền từ (30)' }).click();
    await page.screenshot({ path: testInfo.outputPath('verify-desktop-1280.png'), fullPage: false });

    // Check responsive breakpoints (320px-1440px)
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
    await page.getByRole('tab', { name: /Thống kê/ }).click();
    const axeMobileStats = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axeMobileStats.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('verify-stats-mobile.png'), fullPage: false });

    await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).click();
    await page.getByRole('button', { name: 'Điền từ (30)' }).click();
    await page.screenshot({ path: testInfo.outputPath('verify-mobile-390.png'), fullPage: false });

    expect(consoleIssues).toEqual([]);
  });
});
