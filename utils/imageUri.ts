// Imported photo URLs can be http, protocol-relative or &amp;-escaped. Browsers cope,
// but iOS blocks http and RN can't load a schemeless URL, so upgrade them like a browser.
export function toImageUri(raw?: string): string {
  const uri = (raw ?? '').trim();
  if (!uri || uri.startsWith('data:')) return uri;
  return uri
    .replace(/&amp;/g, '&')
    .replace(/^\/\//, 'https://')
    .replace(/^http:\/\//i, 'https://');
}
