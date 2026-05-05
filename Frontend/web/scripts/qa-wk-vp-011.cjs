const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.join(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), 'utf8');

function run() {
  const appSource = read('src/App.tsx');
  assert.match(appSource, /const loginPath = '\/auth\/login'/);
  assert.match(appSource, /Navigate to=\{loginPath\} replace/);
  assert.match(appSource, /Route path="\/login" element={<Navigate to=\{loginPath\} replace \/>}/);

  const themeSource = read('src/theme.ts');
  assert.match(themeSource, /main: '#0D9488'/);
  assert.match(themeSource, /main: '#1E293B'/);

  const cssSource = read('src/index.css');
  assert.match(cssSource, /--color-primary: #0D9488/);
  assert.match(cssSource, /--color-secondary: #334155/);

  const layoutSource = read('src/components/Layout.tsx');
  assert.match(layoutSource, /aria-label="Tenant Switcher"/);
  assert.match(layoutSource, /label="Dashboard"/);
  assert.match(layoutSource, /label="Upload"/);
  assert.match(layoutSource, /label="Job History"/);
  assert.match(layoutSource, /label="Settings"/);

  const uploadPageSource = read('src/pages/UploadPage.tsx');
  assert.match(uploadPageSource, /axios\.get\('\/api\/v1\/models', \{\s*params: \{ tenantId \},/s);
  assert.match(uploadPageSource, /formData\.append\('image', file\)/);
  assert.match(uploadPageSource, /formData\.append\('tenantId', tenantId\)/);
  assert.match(uploadPageSource, /formData\.append\('modelCategory', activeModel\.category\)/);
  assert.match(
    uploadPageSource,
    /axios\.post\('\/api\/v1\/jobs', \{\s*fileId: response\.data\.file\.id,\s*modelId: activeModel\.modelId,\s*modelType: activeModel\.category,\s*tenantId,/s,
  );
  assert.match(uploadPageSource, /aria-label="Diagnostic image upload dropzone"/);

  const loginPageSource = read('src/pages/LoginPage.tsx');
  assert.match(loginPageSource, /aria-label="Sign in with Azure Active Directory"/);

  console.log('WK-VP-011 QA passed');
}

try {
  run();
} catch (error) {
  console.error(error);
  process.exit(1);
}
