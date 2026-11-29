import { describe, expect, it } from 'vitest';

import {
  canBypassStepGateForLocalAdmin,
  isLoopbackHostname,
} from '../simulations/local-admin-step-bypass';

describe('local admin step bypass security gate (fail-closed)', () => {
  it('recognizes loopback hostnames only', () => {
    expect(isLoopbackHostname('localhost')).toBe(true);
    expect(isLoopbackHostname('127.0.0.1')).toBe(true);
    expect(isLoopbackHostname('::1')).toBe(true);
    expect(isLoopbackHostname('[::1]')).toBe(true);

    expect(isLoopbackHostname('act.just.edu.cn')).toBe(false);
    expect(isLoopbackHostname('192.168.1.20')).toBe(false);
    expect(isLoopbackHostname('')).toBe(false);
    expect(isLoopbackHostname(null)).toBe(false);
  });

  it('allows ADMIN in non-production or on loopback host, and rejects non-admin roles', () => {
    expect(
      canBypassStepGateForLocalAdmin({
        role: 'ADMIN',
        nodeEnv: 'development',
        hostname: 'localhost',
      }),
    ).toBe(true);

    expect(
      canBypassStepGateForLocalAdmin({
        role: 'ADMIN',
        nodeEnv: 'production',
        hostname: '127.0.0.1',
      }),
    ).toBe(true);

    expect(
      canBypassStepGateForLocalAdmin({
        role: 'ADMIN',
        nodeEnv: 'production',
        hostname: 'act.just.edu.cn',
      }),
    ).toBe(false);

    for (const role of ['STUDENT', 'TEACHER', '', null, undefined]) {
      expect(
        canBypassStepGateForLocalAdmin({
          role,
          nodeEnv: 'development',
          hostname: 'localhost',
        }),
      ).toBe(false);
    }
  });
});
