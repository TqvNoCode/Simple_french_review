import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { allQuestions, verbConjugationDb } from '../src/data/frenchData';
import {
  buildConjugationDrillQuestion,
  CONJUGATION_TENSE_LABELS,
} from '../src/lib/conjugationEngine';
import type { ConjugationTenseKey, FrenchSubject, StudyQuestion } from '../src/types/french';

function resolveVisibleConjugationPrompt(promptText: string): StudyQuestion | undefined {
  const match = promptText.match(/^\[([^\]]+)\]\s+(\S+)\s+______\s+\((.+)\)$/);
  if (!match) return undefined;

  const [, tenseLabel, subjectRaw, verbLabel] = match;
  const tenseEntry = (Object.entries(CONJUGATION_TENSE_LABELS) as Array<[ConjugationTenseKey, string]>)
    .find(([, label]) => label === tenseLabel);
  if (!tenseEntry) return undefined;

  const negMatch = verbLabel.match(/^ne\s+(.+)\s+pas$/);
  const polarity = negMatch ? 'negative' : 'affirmative';
  const infinitive = (negMatch ? negMatch[1] : verbLabel).trim();
  const verb = verbConjugationDb.find((v) => v.infinitive === infinitive);
  if (!verb) return undefined;

  return buildConjugationDrillQuestion({
    verb,
    subject: subjectRaw as FrenchSubject,
    tense: tenseEntry[0],
    polarity,
  });
}

async function findVisibleQuestion(page: Page): Promise<StudyQuestion> {
  const promptText = (
    await page.locator('section[aria-label^="Câu hỏi "] p[lang="fr"]').first().innerText()
  ).trim();
  const match =
    allQuestions.find((q) => q.prompt.trim() === promptText) ??
    resolveVisibleConjugationPrompt(promptText);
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
  test('4-tab order ends with Tra cứu nhanh and Active Recall + 15 irregular participles + search work', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Nội dung ôn tập chỉ dùng để luyện tập tư duy!' }),
    ).toBeVisible();
    await expect(page.getByLabel('Chọn bộ đề ôn tập')).toHaveCount(0);

    const githubLink = page.getByRole('link', { name: /GitHub/ });
    await expect(githubLink).toBeVisible();
    await expect(githubLink).toHaveAttribute(
      'href',
      'https://github.com/TqvNoCode/Simple_french_review',
    );

    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(4);
    await expect(tabs.nth(0)).toContainText('Luyện tập có hướng dẫn');
    await expect(tabs.nth(1)).toContainText('Hàng đợi lỗi sai');
    await expect(tabs.nth(2)).toContainText('Thống kê');
    await expect(tabs.nth(3)).toContainText('Tra cứu nhanh');

    await tabs.nth(3).click();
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

  test('Hardening: Header Đạt/Chưa đạt starts at 0, Reset clears state, Arrow keys switch 4 WAI-ARIA tabs', async ({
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

  test('Unified 5 practice categories (incl. Chia động từ 18), removed red-box headers, Mistake Queue reload & Stats', async ({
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

    // Verify 5 filter pills appear in exact requested order (Chia động từ before Trắc nghiệm)
    const filterButtons = page.locator('#panel-practice > div > div').first().locator('button[aria-pressed]');
    await expect(filterButtons).toHaveCount(5);
    await expect(filterButtons.nth(0)).toHaveText('Tất cả (93)');
    await expect(filterButtons.nth(1)).toHaveText('Chia động từ (18)');
    await expect(filterButtons.nth(2)).toHaveText('Trắc nghiệm (40)');
    await expect(filterButtons.nth(3)).toHaveText('Điền từ (30)');
    await expect(filterButtons.nth(4)).toHaveText('Tìm lỗi sai (5)');

    await page.getByRole('button', { name: 'Trộn lại' }).click();

    // 1. Trắc nghiệm (40): verify clean French prompts (no BÀI X, no raw markdown/spoiler), Attempt 1 -> Chưa đạt = 1
    await page.getByRole('button', { name: 'Trắc nghiệm (40)' }).click();
    await expect(page.locator('section[aria-label^="Câu hỏi "]')).not.toContainText(/BÀI \d|\*\(/);
    await page.screenshot({ path: testInfo.outputPath('verify-mcq-clean.png'), fullPage: false });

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

    // Attempt 2 wrong -> reveals answer, Chưa đạt stays 1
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

    // 2. Điền từ (30): verify passage header + wordbank caption removed, Alt+H, AccentToolbar on achèterai
    await page.getByRole('button', { name: 'Điền từ (30)' }).click();
    let fillQ = await findVisibleQuestion(page);
    while (fillQ.id !== 'ex1-b4-q01') {
      await page.getByRole('button', { name: 'Tiếp' }).click();
      fillQ = await findVisibleQuestion(page);
    }
    await expect(page.getByText('Kho từ cho sẵn')).toHaveCount(0);
    await expect(page.getByText(/BÀI 4:/)).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath('verify-fill-clean.png'), fullPage: false });

    const fillInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await fillInput.focus();
    await page.keyboard.press('Alt+h');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await page.keyboard.press('Alt+h');
    await expect(page.getByTestId('guided-hint-banner')).toHaveCount(0);

    await fillInput.fill('acheterai');
    await fillInput.press('Enter');
    await expect(page.getByTestId('accent-warning-banner')).toBeVisible();

    await fillInput.fill('ach');
    await page.getByRole('button', { name: 'Chèn ký tự è' }).click();
    await fillInput.type('terai');
    await fillInput.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('passage-blank-1')).toHaveText('achèterai');

    // 3. Tìm lỗi sai (5): verify section header removed
    await page.getByRole('button', { name: 'Tìm lỗi sai (5)' }).click();
    await expect(page.getByText(/BÀI 5:/)).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath('verify-error-clean.png'), fullPage: false });
    const errQ = await findVisibleQuestion(page);
    const errInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await errInput.fill(errQ.correctAnswer);
    await errInput.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('header-achieved-count')).toHaveText('3');

    // 4. Chia động từ (18): inside PracticeView with unified QuestionCard UI, no 18-verb panel
    await page.getByRole('button', { name: 'Chia động từ (18)' }).click();
    await expect(page.getByText('Luyện chia 18 động từ trọng tâm')).toHaveCount(0);
    const conjQ = await findVisibleQuestion(page);
    expect(conjQ.sectionId).toBe('conj');

    // Verify machine picked at least one negative prompt (`ne <verb> pas`) in the 18-card set
    let sawNegative = conjQ.prompt.includes('(ne ');
    const conjInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await conjInput.fill(conjQ.correctAnswer);
    await conjInput.press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('header-achieved-count')).toHaveText('4');
    await page.screenshot({ path: testInfo.outputPath('verify-conjugation-unified.png'), fullPage: false });

    if (!sawNegative) {
      for (let i = 0; i < 17; i += 1) {
        await page.getByRole('button', { name: 'Tiếp', exact: true }).click();
        const nextConj = await findVisibleQuestion(page);
        if (nextConj.prompt.includes('(ne ')) {
          sawNegative = true;
          break;
        }
      }
    }
    expect(sawNegative).toBe(true);

    // Fail one conjugation item on attempt 1 so MistakeQueue also tests conjugation reload persistence
    await page.getByRole('button', { name: 'Tiếp', exact: true }).click();
    await findVisibleQuestion(page);
    const conjFailInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await conjFailInput.fill('mauvaise reponse test');
    await conjFailInput.press('Enter');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await expect(page.getByTestId('header-failed-count')).toHaveText('2');
    await expect(page.getByTestId('mistake-badge')).toHaveText('2');

    // 5. Dedicated Thống kê tab with donut chart & 4 rows (including Chia động từ)
    await page.getByRole('tab', { name: /Thống kê/ }).click();
    await expect(page.getByTestId('stats-donut-chart')).toBeVisible();
    await expect(page.getByTestId('stats-table')).toContainText('Chia động từ');
    await expect(page.getByTestId('stats-total-achieved')).toHaveText('4');
    await expect(page.getByTestId('stats-total-failed')).toHaveText('2');
    await page.screenshot({ path: testInfo.outputPath('verify-stats-quiet.png'), fullPage: false });

    // 6. Reload & verify both MCQ + Conjugation persist in MistakeQueue and can graduate
    await page.reload();
    await expect(page.getByTestId('header-achieved-count')).toHaveText('4');
    await expect(page.getByTestId('header-failed-count')).toHaveText('2');
    await expect(page.getByTestId('mistake-badge')).toHaveText('2');

    await page.getByRole('tab', { name: /Hàng đợi lỗi sai/ }).click();
    await expect(page.getByTestId('mistake-streak')).toContainText('0/2');

    // Graduate first queued item (2 consecutive clean attempts)
    const qItem1 = await findVisibleQuestion(page);
    if (qItem1.type === 'mcq') {
      await page.keyboard.press(optionKeyToDigit(qItem1.correctAnswer));
      await page.keyboard.press('Enter');
    } else {
      const mInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
      await mInput.fill(qItem1.correctAnswer);
      await mInput.press('Enter');
    }
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('mistake-streak')).toContainText('1/2');
    await page.keyboard.press('Enter');

    // Next card is evaluated cleanly regardless of queue order
    const qAfterNext = await findVisibleQuestion(page);
    if (qAfterNext.type === 'mcq') {
      await page.keyboard.press(optionKeyToDigit(qAfterNext.correctAnswer));
      await page.keyboard.press('Enter');
    } else {
      const mInput2 = page.getByLabel('Đáp án tiếng Pháp của bạn:');
      await mInput2.fill(qAfterNext.correctAnswer);
      await mInput2.press('Enter');
    }
    await expect(page.getByTestId('correct-banner')).toBeVisible();

    expect(consoleIssues).toEqual([]);
  });

  test('Passes WCAG 2.1 AA axe-core checks on all 4 tabs and avoids horizontal overflow across viewports', async ({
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

    for (const tabRegex of [
      /Luyện tập có hướng dẫn/,
      /Hàng đợi lỗi sai/,
      /Thống kê/,
      /Tra cứu nhanh/,
    ]) {
      await page.getByRole('tab', { name: tabRegex }).click();
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
    }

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
    await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).click();
    await page.getByRole('button', { name: 'Chia động từ (18)' }).click();
    const axeMobilePractice = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axeMobilePractice.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('verify-mobile-conjugation.png'), fullPage: false });

    expect(consoleIssues).toEqual([]);
  });

  test('Persists practice question, per-category position, and attempts across tab switches and page reload + 2-streak mistake consistency on reshuffle', async ({
    page,
  }) => {
    const consoleIssues: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => consoleIssues.push(`[pageerror] ${err.message}`));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Answer questions 1-3 cleanly in Tất cả (93) and advance to question 4
    for (let i = 0; i < 3; i += 1) {
      const q = await findVisibleQuestion(page);
      if (q.type === 'mcq') {
        await page.keyboard.press(optionKeyToDigit(q.correctAnswer));
        await page.keyboard.press('Enter');
      } else {
        const input = page.getByLabel('Đáp án tiếng Pháp của bạn:');
        await input.fill(q.correctAnswer);
        await input.press('Enter');
      }
      await expect(page.getByTestId('correct-banner')).toBeVisible();
      await page.keyboard.press('Enter');
    }

    await expect(page.locator('#panel-practice')).toContainText('4 / 93');
    const q4 = await findVisibleQuestion(page);
    if (q4.type !== 'mcq') {
      await page.getByLabel('Đáp án tiếng Pháp của bạn:').fill('brouillon');
    } else {
      await page.keyboard.press('h');
      await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    }

    // Switch to Tra cứu nhanh -> Bất quy tắc, then switch back to Luyện tập có hướng dẫn
    await page.getByRole('tab', { name: /Tra cứu nhanh/ }).click();
    await page.getByRole('button', { name: 'Bất quy tắc' }).click();
    await expect(page.getByText('ser-')).toBeVisible();

    await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).click();
    await expect(page.locator('#panel-practice')).toContainText('4 / 93');
    const q4AfterTab = await findVisibleQuestion(page);
    expect(q4AfterTab.id).toBe(q4.id);

    if (q4.type !== 'mcq') {
      await expect(page.getByLabel('Đáp án tiếng Pháp của bạn:')).toHaveValue('brouillon');
    } else {
      await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    }

    // Previous question 3 still shows solved banner
    await page.getByRole('button', { name: 'Trước', exact: true }).click();
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await page.getByRole('button', { name: 'Tiếp', exact: true }).click();
    await expect(page.locator('#panel-practice')).toContainText('4 / 93');

    // Switch category pills -> remembers separate position per category
    await page.getByRole('button', { name: 'Trắc nghiệm (40)' }).click();
    await page.getByRole('button', { name: 'Tiếp', exact: true }).click();
    await expect(page.locator('#panel-practice')).toContainText('2 / 40');
    const mcqQ2 = await findVisibleQuestion(page);

    await page.getByRole('button', { name: 'Điền từ (30)' }).click();
    await expect(page.locator('#panel-practice')).toContainText('1 / 30');

    await page.getByRole('button', { name: 'Trắc nghiệm (40)' }).click();
    await expect(page.locator('#panel-practice')).toContainText('2 / 40');
    expect((await findVisibleQuestion(page)).id).toBe(mcqQ2.id);

    // Reload page (F5) -> restores exact category, question 2/40, and Tất cả position 4/93
    await page.reload();
    await expect(page.locator('#panel-practice')).toContainText('2 / 40');
    expect((await findVisibleQuestion(page)).id).toBe(mcqQ2.id);

    await page.getByRole('button', { name: 'Tất cả (93)' }).click();
    await expect(page.locator('#panel-practice')).toContainText('4 / 93');
    expect((await findVisibleQuestion(page)).id).toBe(q4.id);

    // Mistake queue 2-streak consistency after Trộn lại (Hướng A)
    await page.getByRole('button', { name: 'Tìm lỗi sai (5)' }).click();
    const errQ = await findVisibleQuestion(page);
    const errInput = page.getByLabel('Đáp án tiếng Pháp của bạn:');
    await errInput.fill('faux');
    await errInput.press('Enter');
    await expect(page.getByTestId('guided-hint-banner')).toBeVisible();
    await expect(page.getByTestId('header-failed-count')).toHaveText('1');

    // Reshuffle -> resets to question 1/5 while preserving Đạt/Chưa đạt
    await page.getByRole('button', { name: 'Trộn lại' }).click();
    await expect(page.locator('#panel-practice')).toContainText('1 / 5');
    await expect(page.getByTestId('header-achieved-count')).toHaveText('3');
    await expect(page.getByTestId('header-failed-count')).toHaveText('1');

    // Find that same failed question in the reshuffled deck and answer cleanly once -> 1/2 (still failed!)
    let current = await findVisibleQuestion(page);
    while (current.id !== errQ.id) {
      await page.getByRole('button', { name: 'Tiếp', exact: true }).click();
      current = await findVisibleQuestion(page);
    }
    await page.getByLabel('Đáp án tiếng Pháp của bạn:').fill(errQ.correctAnswer);
    await page.getByLabel('Đáp án tiếng Pháp của bạn:').press('Enter');
    await expect(page.getByTestId('correct-banner')).toBeVisible();
    await expect(page.getByTestId('header-failed-count')).toHaveText('1');
    await expect(page.getByTestId('header-achieved-count')).toHaveText('3');

    // Mistake queue tab reflects 1/2 streak and allows 2nd clean answer to graduate
    await page.getByRole('tab', { name: /Hàng đợi lỗi sai/ }).click();
    await expect(page.getByTestId('mistake-streak')).toContainText('1/2');
    await page.getByLabel('Đáp án tiếng Pháp của bạn:').fill(errQ.correctAnswer);
    await page.getByLabel('Đáp án tiếng Pháp của bạn:').press('Enter');
    await expect(page.getByTestId('header-failed-count')).toHaveText('0');
    await expect(page.getByTestId('header-achieved-count')).toHaveText('4');

    // Reset clears both progress and practice session
    await page.getByRole('button', { name: 'Đặt lại' }).click();
    await page.getByRole('button', { name: 'Xác nhận xóa' }).click();
    await expect(page.getByTestId('header-achieved-count')).toHaveText('0');
    await expect(page.getByTestId('header-failed-count')).toHaveText('0');
    await page.getByRole('tab', { name: /Luyện tập có hướng dẫn/ }).click();
    await expect(page.locator('#panel-practice')).toContainText('1 / 93');

    expect(consoleIssues).toEqual([]);
  });
});
