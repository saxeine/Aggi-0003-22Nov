import { describe, expect, it } from 'vitest';
import { isPublicAddress, safeFetch } from '../server/safeFetch';

describe('remote URL protection', () => {
  it.each(['127.0.0.1', '10.0.0.1', '169.254.169.254', '192.168.1.1', '::1', '::ffff:127.0.0.1', 'fc00::1'])('blocks non-public address %s', address => {
    expect(isPublicAddress(address)).toBe(false);
  });
  it('accepts public addresses', () => {
    expect(isPublicAddress('8.8.8.8')).toBe(true);
    expect(isPublicAddress('2606:4700:4700::1111')).toBe(true);
  });
  it('rejects private IP literals and credentialed URLs before fetching', async () => {
    await expect(safeFetch('http://127.0.0.1/test')).rejects.toThrow();
    await expect(safeFetch('https://user:pass@example.com/')).rejects.toThrow();
    await expect(safeFetch('file:///etc/passwd')).rejects.toThrow();
  });
});
