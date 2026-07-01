import { describe, expect, it } from 'vitest';
import { hmacSha256Hex, sha256Hex, timingSafeCompareHex } from '../../src/common/crypto';

describe('crypto helpers', () => {
  it('generates stable HMAC SHA-256 signatures', () => {
    expect(hmacSha256Hex('secret', 'message')).toBe(
      '8b5f48702995c1598c573db1e21866a9b825d4a794d169d7060a03605796360b',
    );
  });

  it('compares signatures with equal-length buffers only', () => {
    const signature = hmacSha256Hex('secret', 'message');
    expect(timingSafeCompareHex(signature, signature)).toBe(true);
    expect(timingSafeCompareHex(signature, '00')).toBe(false);
    expect(timingSafeCompareHex(signature, 'not-hex')).toBe(false);
  });

  it('hashes payloads for duplicate diagnostics', () => {
    expect(sha256Hex('payload')).toHaveLength(64);
  });
});
