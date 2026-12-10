import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'tests', 'fixtures', 'ocr');
fs.mkdirSync(OUT_DIR, { recursive: true });

function findChromiumExecutable() {
  const candidates = [
    '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
    '/ms-playwright/chromium-1247/chrome-linux64/chrome',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not locate Playwright Chromium binary.');
}

const CASES = [
  {
    id: 'ocr-01',
    filename: '01-clean-english-serif.png',
    category: 'clean-printed',
    lang: 'eng',
    width: 1200,
    height: 460,
    groundTruth:
      'Technical documentation should explain complex concepts in plain language so every engineer on the team can ship reliable updates without guesswork.',
    html: `<div style="padding:56px 64px;background:#ffffff;color:#111827;font-family:'DejaVu Serif',Georgia,serif;font-size:32px;line-height:1.55;">
      Technical documentation should explain complex concepts in plain language so every engineer on the team can ship reliable updates without guesswork.
    </div>`,
  },
  {
    id: 'ocr-02',
    filename: '02-clean-english-sans.png',
    category: 'clean-printed',
    lang: 'eng',
    width: 1200,
    height: 440,
    groundTruth:
      'Consistent heading hierarchy helps search engines understand page structure and lets screen reader users jump straight to the answers they need.',
    html: `<div style="padding:56px 64px;background:#ffffff;color:#0f172a;font-family:'DejaVu Sans',Arial,sans-serif;font-size:31px;line-height:1.5;">
      Consistent heading hierarchy helps search engines understand page structure and lets screen reader users jump straight to the answers they need.
    </div>`,
  },
  {
    id: 'ocr-03',
    filename: '03-clean-english-small-dpi.png',
    category: 'clean-printed',
    lang: 'eng',
    width: 460,
    height: 180,
    groundTruth:
      'Small scanned text upscales smoothly to match high-resolution optical recognition targets.',
    html: `<div style="padding:20px 24px;background:#ffffff;color:#111111;font-family:'DejaVu Sans',sans-serif;font-size:15px;line-height:1.45;">
      Small scanned text upscales smoothly to match high-resolution optical recognition targets.
    </div>`,
  },
  {
    id: 'ocr-04',
    filename: '04-clean-english-numbers-urls.png',
    category: 'clean-printed',
    lang: 'eng',
    width: 1200,
    height: 420,
    groundTruth:
      'Invoice #4821 dated March 14, 2026 shows a balance of $1,249.50 due by April 30. Contact billing@aiseoranktools.com for details.',
    html: `<div style="padding:56px 64px;background:#ffffff;color:#111827;font-family:'DejaVu Sans',sans-serif;font-size:30px;line-height:1.6;">
      Invoice #4821 dated March 14, 2026 shows a balance of $1,249.50 due by April 30. Contact billing@aiseoranktools.com for details.
    </div>`,
  },
  {
    id: 'ocr-05',
    label: 'clean-printed',
    filename: '05-clean-english-twopara.png',
    category: 'clean-printed',
    lang: 'eng',
    width: 1200,
    height: 560,
    groundTruth:
      'Automated builds verify link targets, structured metadata, and reading time calculations before release.\n\nReviewers can inspect every change directly inside the continuous integration summary report.',
    html: `<div style="padding:52px 64px;background:#ffffff;color:#111827;font-family:'DejaVu Sans',sans-serif;font-size:29px;line-height:1.55;">
      <p style="margin:0 0 28px 0;">Automated builds verify link targets, structured metadata, and reading time calculations before release.</p>
      <p style="margin:0;">Reviewers can inspect every change directly inside the continuous integration summary report.</p>
    </div>`,
  },
  {
    id: 'ocr-06',
    filename: '06-screenshot-light-ui.png',
    category: 'screenshot',
    lang: 'eng',
    width: 1100,
    height: 440,
    groundTruth:
      'Weekly Crawl Audit Summary\n\nTotal Indexed Pages: 1,420\nBroken Internal Links: 0\nCanonical Tags Verified: 100%',
    html: `<div style="padding:44px;background:#f1f5f9;font-family:'DejaVu Sans',sans-serif;">
      <div style="background:#ffffff;border:2px solid #cbd5e1;border-radius:14px;padding:36px 40px;color:#0f172a;">
        <div style="font-size:30px;font-weight:700;margin-bottom:22px;">Weekly Crawl Audit Summary</div>
        <div style="font-size:24px;line-height:1.7;">
          <div>Total Indexed Pages: 1,420</div>
          <div>Broken Internal Links: 0</div>
          <div>Canonical Tags Verified: 100%</div>
        </div>
      </div>
    </div>`,
  },
  {
    id: 'ocr-07',
    filename: '07-screenshot-dark-ui.png',
    category: 'screenshot',
    lang: 'eng',
    width: 1100,
    height: 420,
    groundTruth:
      'Server Health Monitor\n\nPrimary Endpoint: Online\nAverage Latency: 42 ms\nSSL Certificate Valid Until: November 2027',
    html: `<div style="padding:44px;background:#0f172a;font-family:'DejaVu Sans',sans-serif;">
      <div style="background:#1e293b;border:2px solid #334155;border-radius:14px;padding:34px 40px;color:#f8fafc;">
        <div style="font-size:30px;font-weight:700;margin-bottom:20px;">Server Health Monitor</div>
        <div style="font-size:24px;line-height:1.7;">
          <div>Primary Endpoint: Online</div>
          <div>Average Latency: 42 ms</div>
          <div>SSL Certificate Valid Until: November 2027</div>
        </div>
      </div>
    </div>`,
  },
  {
    id: 'ocr-08',
    filename: '08-screenshot-code-terminal.png',
    category: 'screenshot',
    lang: 'eng',
    width: 1100,
    height: 360,
    groundTruth:
      'npm run lint\nnpm run build\nAll 240 unit tests passed in 3.8 seconds.',
    html: `<div style="padding:48px 56px;background:#ffffff;color:#111827;font-family:'DejaVu Sans Mono',monospace;font-size:26px;line-height:1.7;">
      <div>npm run lint</div>
      <div>npm run build</div>
      <div>All 240 unit tests passed in 3.8 seconds.</div>
    </div>`,
  },
  {
    id: 'ocr-09',
    filename: '09-screenshot-article-header.png',
    category: 'screenshot',
    lang: 'eng',
    width: 1120,
    height: 420,
    groundTruth:
      'How Fast Pages Improve Organic Traffic\n\nCompressing large hero photos and removing unused fonts helps visitors load articles quickly on mobile connections.',
    html: `<div style="padding:48px 60px;background:#f8fafc;color:#0f172a;font-family:'DejaVu Sans',sans-serif;">
      <div style="font-size:34px;font-weight:700;margin-bottom:20px;">How Fast Pages Improve Organic Traffic</div>
      <div style="font-size:25px;line-height:1.6;color:#334155;">Compressing large hero photos and removing unused fonts helps visitors load articles quickly on mobile connections.</div>
    </div>`,
  },
  {
    id: 'ocr-10',
    filename: '10-skewed-photo-neg4deg.png',
    category: 'skewed-photo',
    lang: 'eng',
    width: 1250,
    height: 520,
    groundTruth:
      'Deskew calibration straightens photographed pages that were captured slightly off-axis during mobile scanning sessions.',
    html: `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#e7e2d8;padding:48px;box-sizing:border-box;">
      <div style="transform:rotate(-4.2deg);background:#f7f3eb;padding:48px 56px;border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,0.08);color:#1c1917;font-family:'DejaVu Serif',serif;font-size:30px;line-height:1.55;">
        Deskew calibration straightens photographed pages that were captured slightly off-axis during mobile scanning sessions.
      </div>
    </div>`,
  },
  {
    id: 'ocr-11',
    filename: '11-skewed-photo-pos5deg.png',
    category: 'skewed-photo',
    lang: 'eng',
    width: 1250,
    height: 540,
    groundTruth:
      'Receipt Number: 7749\n\nMerchant: Horizon Office Supply\nPayment Method: Corporate Card\nTotal Paid: $84.20',
    html: `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#e5e7eb;padding:44px;box-sizing:border-box;">
      <div style="transform:rotate(5.0deg);background:#fafafa;padding:44px 64px;color:#111827;font-family:'DejaVu Sans',sans-serif;font-size:27px;line-height:1.65;">
        <div><strong>Receipt Number: 7749</strong></div>
        <div style="margin-top:14px;">Merchant: Horizon Office Supply</div>
        <div>Payment Method: Corporate Card</div>
        <div>Total Paid: $84.20</div>
      </div>
    </div>`,
  },
  {
    id: 'ocr-12',
    filename: '12-skewed-photo-neg3deg.png',
    category: 'skewed-photo',
    lang: 'eng',
    width: 1240,
    height: 500,
    groundTruth:
      'Chapter Four: Indexing Rules\n\nWildcard directives in robots files require exact longest-match precedence testing before production rollout.',
    html: `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#ebe6dc;padding:44px;box-sizing:border-box;">
      <div style="transform:rotate(-3.4deg);background:#faf6ee;padding:44px 56px;color:#1f2937;font-family:'DejaVu Serif',serif;font-size:28px;line-height:1.55;">
        <div style="font-weight:700;margin-bottom:16px;">Chapter Four: Indexing Rules</div>
        <div>Wildcard directives in robots files require exact longest-match precedence testing before production rollout.</div>
      </div>
    </div>`,
  },
  {
    id: 'ocr-13',
    filename: '13-skewed-photo-pos6deg.png',
    category: 'skewed-photo',
    lang: 'eng',
    width: 1250,
    height: 520,
    groundTruth:
      'Public Notice: Library reading rooms remain open until 8:00 PM on weekdays and 5:00 PM on weekends.',
    html: `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#e2e8f0;padding:48px;box-sizing:border-box;">
      <div style="transform:rotate(5.8deg);background:#ffffff;padding:46px 58px;color:#0f172a;font-family:'DejaVu Sans',sans-serif;font-size:29px;line-height:1.55;">
        Public Notice: Library reading rooms remain open until 8:00 PM on weekdays and 5:00 PM on weekends.
      </div>
    </div>`,
  },
  {
    id: 'ocr-14',
    filename: '14-lowlight-dim-gray.png',
    category: 'low-light',
    lang: 'eng',
    width: 1200,
    height: 440,
    groundTruth:
      'Auto-contrast normalization rescues dim photographs taken under indoor desk lamps without washing out crisp dark ink.',
    html: `<div style="padding:58px 64px;background:#71717a;color:#45454b;font-family:'DejaVu Sans',sans-serif;font-size:31px;line-height:1.55;">
      Auto-contrast normalization rescues dim photographs taken under indoor desk lamps without washing out crisp dark ink.
    </div>`,
  },
  {
    id: 'ocr-15',
    filename: '15-lowlight-shadow-gradient.png',
    category: 'low-light',
    lang: 'eng',
    width: 1200,
    height: 460,
    groundTruth:
      'Local lighting equalization removes heavy diagonal hand shadows across notebooks and printed reference handouts.',
    html: `<div style="padding:58px 64px;background:linear-gradient(125deg, #52525b 0%, #a1a1aa 48%, #f4f4f5 100%);color:#18181b;font-family:'DejaVu Sans',sans-serif;font-size:31px;line-height:1.55;">
      Local lighting equalization removes heavy diagonal hand shadows across notebooks and printed reference handouts.
    </div>`,
  },
  {
    id: 'ocr-16',
    filename: '16-lowlight-noisy-photo.png',
    category: 'low-light',
    lang: 'eng',
    width: 1200,
    height: 440,
    noisePostProcess: true,
    groundTruth:
      'Noise-tolerant OCR recovers clear copy even when smartphone sensors add grain in dim meeting rooms.',
    html: `<div style="padding:58px 64px;background:#7b7f86;color:#27272a;font-family:'DejaVu Sans',sans-serif;font-size:31px;line-height:1.55;">
      Noise-tolerant OCR recovers clear copy even when smartphone sensors add grain in dim meeting rooms.
    </div>`,
  },
  {
    id: 'ocr-17',
    filename: '17-arabic-printed.png',
    category: 'arabic',
    lang: 'ara',
    width: 1200,
    height: 400,
    groundTruth: 'تحسين محركات البحث يساعد في ظهور المواقع الإلكترونية أمام القراء بوضوح.',
    html: `<div dir="rtl" lang="ar" style="padding:64px 72px;background:#ffffff;color:#111827;font-family:'Noto Naskh Arabic',serif;font-size:44px;line-height:1.8;">
      تحسين محركات البحث يساعد في ظهور المواقع الإلكترونية أمام القراء بوضوح.
    </div>`,
  },
  {
    id: 'ocr-18',
    filename: '18-arabic-headline-para.png',
    category: 'arabic',
    lang: 'ara',
    width: 1200,
    height: 480,
    groundTruth:
      'دليل فحص الروابط المعطلة\n\nتأكد من مراجعة خريطة الموقع بشكل دوري لضمان فهرسة الصفحات الجديدة.',
    html: `<div dir="rtl" lang="ar" style="padding:54px 70px;background:#ffffff;color:#111827;font-family:'Noto Naskh Arabic',serif;line-height:1.85;">
      <div style="font-size:42px;font-weight:700;margin-bottom:20px;">دليل فحص الروابط المعطلة</div>
      <div style="font-size:36px;">تأكد من مراجعة خريطة الموقع بشكل دوري لضمان فهرسة الصفحات الجديدة.</div>
    </div>`,
  },
  {
    id: 'ocr-19',
    filename: '19-urdu-printed.png',
    category: 'urdu',
    lang: 'urd',
    width: 1200,
    height: 440,
    groundTruth: 'ویب سائٹ کی رفتار بہتر بنانے کے لیے تصاویر کا سائز کم رکھیں۔',
    html: `<div dir="rtl" lang="ur" style="padding:64px 72px;background:#ffffff;color:#111827;font-family:'Noto Nastaliq Urdu',serif;font-size:40px;line-height:2.2;">
      ویب سائٹ کی رفتار بہتر بنانے کے لیے تصاویر کا سائز کم رکھیں۔
    </div>`,
  },
  {
    id: 'ocr-20',
    filename: '20-table-clean-metrics.png',
    category: 'table',
    lang: 'eng',
    width: 1200,
    height: 460,
    groundTruth:
      'Quarter Revenue Orders Conversion\nQ1 2026 $42,500 1,180 3.4%\nQ2 2026 $51,200 1,410 3.8%\nQ3 2026 $58,900 1,625 4.1%',
    html: `<div style="padding:48px 56px;background:#ffffff;font-family:'DejaVu Sans',sans-serif;">
      <table style="width:100%;border-collapse:collapse;font-size:26px;color:#0f172a;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:16px 20px;text-align:left;border-bottom:2px solid #94a3b8;">Quarter</th>
            <th style="padding:16px 20px;text-align:left;border-bottom:2px solid #94a3b8;">Revenue</th>
            <th style="padding:16px 20px;text-align:left;border-bottom:2px solid #94a3b8;">Orders</th>
            <th style="padding:16px 20px;text-align:left;border-bottom:2px solid #94a3b8;">Conversion</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="padding:14px 20px;border-bottom:1px solid #cbd5e1;">Q1 2026</td>
            <td style="padding:14px 20px;border-bottom:1px solid #cbd5e1;">$42,500</td>
            <td style="padding:14px 20px;border-bottom:1px solid #cbd5e1;">1,180</td>
            <td style="padding:14px 20px;border-bottom:1px solid #cbd5e1;">3.4%</td>
          </tr>
          <tr>
            <td style="padding:14px 20px;border-bottom:1px solid #cbd5e1;">Q2 2026</td>
            <td style="padding:14px 20px;border-bottom:1px solid #cbd5e1;">$51,200</td>
            <td style="padding:14px 20px;border-bottom:1px solid #cbd5e1;">1,410</td>
            <td style="padding:14px 20px;border-bottom:1px solid #cbd5e1;">3.8%</td>
          </tr>
          <tr>
            <td style="padding:14px 20px;">Q3 2026</td>
            <td style="padding:14px 20px;">$58,900</td>
            <td style="padding:14px 20px;">1,625</td>
            <td style="padding:14px 20px;">4.1%</td>
          </tr>
        </tbody>
      </table>
    </div>`,
  },
];

async function main() {
  const executablePath = findChromiumExecutable();
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const context = await browser.newContext({ deviceScaleFactor: 1 });
    const page = await context.newPage();

    const manifest = [];
    for (const item of CASES) {
      await page.setViewportSize({ width: item.width, height: item.height });
      await page.setContent(`<!doctype html><html><body style="margin:0;padding:0;overflow:hidden;">${item.html}</body></html>`, {
        waitUntil: 'load',
      });
      await page.evaluate(() => document.fonts.ready);

      const filePath = path.join(OUT_DIR, item.filename);
      await page.screenshot({ path: filePath, type: 'png' });

      if (item.noisePostProcess && fs.existsSync('/usr/bin/convert')) {
        execFileSync('/usr/bin/convert', [
          filePath,
          '-attenuate',
          '0.25',
          '+noise',
          'Gaussian',
          '-blur',
          '0x0.4',
          filePath,
        ]);
      }

      manifest.push({
        id: item.id,
        filename: item.filename,
        category: item.category,
        lang: item.lang,
        width: item.width,
        height: item.height,
        groundTruth: item.groundTruth,
      });
    }

    fs.writeFileSync(
      path.join(OUT_DIR, 'manifest.json'),
      JSON.stringify(manifest, null, 2),
      'utf-8'
    );
    console.log(`Generated ${manifest.length} OCR test images in ${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
