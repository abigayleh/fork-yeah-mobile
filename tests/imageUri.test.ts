import { describe, expect, it } from 'vitest';
import { toImageUri } from '../utils/imageUri';

describe('toImageUri', () => {
  it('upgrades http to https', () => {
    expect(toImageUri('http://site.com/a.jpg')).toBe('https://site.com/a.jpg');
  });

  it('gives protocol-relative URLs a scheme', () => {
    expect(toImageUri('//cdn.site.com/a.jpg')).toBe('https://cdn.site.com/a.jpg');
  });

  it('decodes escaped ampersands', () => {
    expect(toImageUri('https://site.com/a.jpg?w=1&amp;h=2')).toBe('https://site.com/a.jpg?w=1&h=2');
  });

  it('leaves https and data URIs alone', () => {
    expect(toImageUri(' https://site.com/a.jpg ')).toBe('https://site.com/a.jpg');
    expect(toImageUri('data:image/jpeg;base64,http://x&amp;')).toBe('data:image/jpeg;base64,http://x&amp;');
  });

  it('returns empty for missing input', () => {
    expect(toImageUri(undefined)).toBe('');
    expect(toImageUri('  ')).toBe('');
  });
});
