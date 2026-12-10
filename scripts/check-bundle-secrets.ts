import fs from 'fs';
import path from 'path';

const distDir = path.resolve(process.cwd(), 'dist');

if (!fs.existsSync(distDir)) {
  console.error('Secret scan FAILED: dist/ directory does not exist.');
  process.exit(1);
}

const SKIP_FILES = new Set(['server.cjs', 'server.cjs.map']);
const SCAN_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.html', '.css', '.json']);

interface SecretRule {
  name: string;
  regex: RegExp;
}

const SECRET_RULES: SecretRule[] = [
  { name: 'Google API key prefix ("AIza")', regex: /AIza[0-9A-Za-z_-]{0,40}/g },
  { name: 'GEMINI_API_KEY identifier/value', regex: /\bGEMINI_API_KEY\b/g },
  { name: 'TURNSTILE_SECRET identifier/value', regex: /\bTURNSTILE_SECRET\b/g },
  { name: 'ADMIN_PASSWORD identifier/value', regex: /\bADMIN_PASSWORD\b/g },
  { name: 'SESSION_SECRET identifier/value', regex: /\bSESSION_SECRET\b/g },
  {
    name: 'Hardcoded secret/key assignment',
    regex: /\b(?:api_?key|apikey|secret_?key|client_?secret|private_?key|turnstile_?secret|admin_?password)\s*[:=]\s*["'][^"']{4,}["']/gi,
  },
  {
    name: 'Standalone secret keyword literal',
    regex: /["'](?:secret|my_gemini_api_key|api_secret)["']/gi,
  },
  {
    name: 'OpenAI/Anthropic style key prefix',
    regex: /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}\b/g,
  },
];

// Also check actual runtime secret values if set in process.env during build
const runtimeSecrets: Array<{ name: string; value: string }> = [
  { name: 'process.env.GEMINI_API_KEY', value: process.env.GEMINI_API_KEY || '' },
  { name: 'process.env.ADMIN_PASSWORD', value: process.env.ADMIN_PASSWORD || '' },
  { name: 'process.env.TURNSTILE_SECRET', value: process.env.TURNSTILE_SECRET || '' },
  { name: 'process.env.SESSION_SECRET', value: process.env.SESSION_SECRET || '' },
].filter((item) => item.value.length >= 6);

const filesToScan: string[] = [];

function walk(dir: string): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else {
      const rel = path.relative(distDir, full);
      if (SKIP_FILES.has(rel)) continue;
      if (SCAN_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        filesToScan.push(full);
      }
    }
  }
}

walk(distDir);

if (filesToScan.length === 0) {
  console.error('Secret scan FAILED: No frontend bundle files found in dist/.');
  process.exit(1);
}

// Public Firebase Web config apiKey is browser-scoped by design; exclude only that exact literal from AIza/apiKey rule checks.
let publicFirebaseWebApiKey = '';
const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    if (typeof parsed?.apiKey === 'string' && /^AIza[0-9A-Za-z_-]{10,}$/.test(parsed.apiKey)) {
      publicFirebaseWebApiKey = parsed.apiKey;
    }
  } catch {
    // Ignore parse error
  }
}

const findings: string[] = [];

for (const filePath of filesToScan) {
  const rel = path.relative(process.cwd(), filePath);
  const content = fs.readFileSync(filePath, 'utf-8');

  for (const envSecret of runtimeSecrets) {
    if (content.includes(envSecret.value)) {
      findings.push(`${rel}: contains literal value of ${envSecret.name}`);
    }
  }

  const ruleScanContent = publicFirebaseWebApiKey
    ? content
        .replace(
          new RegExp(
            `(?:api_?key)\\s*[:=]\\s*["']${publicFirebaseWebApiKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`,
            'gi'
          ),
          'apiKey:"FIREBASE_PUBLIC_WEB_KEY"'
        )
        .split(publicFirebaseWebApiKey)
        .join('FIREBASE_PUBLIC_WEB_KEY')
    : content;

  for (const rule of SECRET_RULES) {
    rule.regex.lastIndex = 0;
    const match = rule.regex.exec(ruleScanContent);
    if (match) {
      findings.push(`${rel}: matched ${rule.name} ("${match[0].slice(0, 32)}...")`);
    }
  }
}

if (findings.length > 0) {
  console.error(`Bundle secret scan FAILED with ${findings.length} finding(s):`);
  for (const f of findings) {
    console.error(`  - ${f}`);
  }
  process.exit(1);
}

console.log(`Bundle secret scan passed: 0 secrets found across ${filesToScan.length} built file(s) in dist/.`);
