import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(webRoot, '..', '..');
const artifactDir = path.join(webRoot, '.artifacts', 'browser-smoke');

const baseUrl = process.env.VITE_SMOKE_BASE_URL || 'http://127.0.0.1:5173';
const executablePath =
  process.env.PLAYWRIGHT_BROWSER_PATH ||
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const sampleImagePath =
  process.env.VITE_SMOKE_IMAGE_PATH || path.join(repoRoot, 'var', 'smoke-test.png');

const waitForEnabled = async (page, locator, timeoutMs = 20000) => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (await locator.isEnabled()) {
      return;
    }

    await page.waitForTimeout(250);
  }

  throw new Error('Timed out waiting for execute button to become enabled.');
};

await fs.mkdir(artifactDir, { recursive: true });
await fs.access(sampleImagePath);

const browser = await chromium.launch({
  executablePath,
  headless: true,
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 1200 },
});

const page = await context.newPage();

try {
  await page.goto(`${baseUrl}/upload`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('text=Digital Specimen', { timeout: 30000 });
  await page.waitForSelector('text=Diagnostic Model', { timeout: 30000 });

  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles(sampleImagePath);
  await page.waitForSelector(`text=${path.basename(sampleImagePath)}`, { timeout: 15000 });

  const executeButton = page.getByRole('button', { name: 'Execute Diagnostic Pipeline' });
  await waitForEnabled(page, executeButton);
  await executeButton.click();

  await page.waitForSelector('text=Registration Successful', { timeout: 60000 });
  const uploadScreenshotPath = path.join(artifactDir, 'vite-upload-success.png');
  await page.screenshot({ path: uploadScreenshotPath, fullPage: true });

  const observeButton = page.getByRole('button', { name: 'Observe Interpretation' });
  await observeButton.click();

  await page.waitForURL(/\/results\//, { timeout: 30000 });
  await page.waitForSelector('text=Diagnostic Report', { timeout: 30000 });
  await page.waitForFunction(
    () =>
      document.body.innerText.includes('Finalized') ||
      document.body.innerText.includes('Execution Failed'),
    undefined,
    { timeout: 45000 },
  );

  const finalStatus = (await page.locator('body').innerText()).includes('Finalized')
    ? 'completed'
    : 'failed';
  const resultsScreenshotPath = path.join(artifactDir, 'vite-results.png');
  await page.screenshot({ path: resultsScreenshotPath, fullPage: true });

  const jobUrl = page.url();
  const caseIdMatch = (await page.locator('body').innerText()).match(/Case ID:\s*([A-Za-z0-9_:-]+)/);
  const caseId = caseIdMatch?.[1] || jobUrl.split('/results/').at(-1) || '';

  await page.goto(`${baseUrl}/jobs`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('text=Diagnostic Archive', { timeout: 30000 });
  await page.waitForSelector(`text=${caseId.substring(0, 8)}`, { timeout: 30000 });
  const jobsScreenshotPath = path.join(artifactDir, 'vite-jobs.png');
  await page.screenshot({ path: jobsScreenshotPath, fullPage: true });

  console.log(
    JSON.stringify(
      {
        success: true,
        base_url: baseUrl,
        job_url: jobUrl,
        case_id: caseId,
        final_status: finalStatus,
        artifacts: {
          upload: uploadScreenshotPath,
          results: resultsScreenshotPath,
          jobs: jobsScreenshotPath,
        },
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
