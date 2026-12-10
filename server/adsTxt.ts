import { CONTACT_EMAIL, SITE_NAME, absoluteUrl } from '../src/config';

export function normalizeAdSensePublisherId(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^ca-pub-\d+$/i.test(trimmed)) {
    return trimmed.replace(/^ca-/i, '').toLowerCase();
  }
  if (/^pub-\d+$/i.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^\d{10,20}$/.test(trimmed)) {
    return `pub-${trimmed}`;
  }
  return trimmed;
}

export function formatAdsTxtLine(publisherIdRaw?: string): string | null {
  const normalized = normalizeAdSensePublisherId(publisherIdRaw);
  if (!normalized) return null;
  return `google.com, ${normalized}, DIRECT, f08c47fec0942fa0`;
}

export function buildAdsTxtContent(publisherIdRaw?: string): string {
  const lines = [
    `# ads.txt for ${SITE_NAME} (${absoluteUrl('/')})`,
    `# Sitemap: ${absoluteUrl('/sitemap.xml')}`,
    `# Contact: ${CONTACT_EMAIL}`,
  ];
  const recordLine = formatAdsTxtLine(publisherIdRaw);
  if (recordLine) {
    lines.push(recordLine);
  }
  return lines.join('\n');
}
