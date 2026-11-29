import type { Session } from 'next-auth';
import { describe, expect, it } from 'vitest';

import {
  describeClientSessionError,
  hasActivePlatformSession,
} from '../client-session-auth';

describe('hasActivePlatformSession', () => {
  it('正常 authenticated 且包含 user.id 且无 error 时返回 true', () => {
    const session = {
      expires: '2099-01-01',
      user: { id: 'student-1', role: 'STUDENT', name: '测试同学' },
    } as Session;

    expect(hasActivePlatformSession('authenticated', session)).toBe(true);
    expect(describeClientSessionError(session)).toBeNull();
  });

  it('loading 或 unauthenticated 或 null/undefined 会话返回 false', () => {
    const validSession = {
      expires: '2099-01-01',
      user: { id: 'student-1', role: 'STUDENT' },
    } as Session;

    expect(hasActivePlatformSession('loading', validSession)).toBe(false);
    expect(hasActivePlatformSession('unauthenticated', validSession)).toBe(false);
    expect(hasActivePlatformSession('authenticated', null)).toBe(false);
    expect(hasActivePlatformSession('authenticated', undefined)).toBe(false);
    expect(describeClientSessionError(null)).toBeNull();
  });

  it('authenticated 但携带 ACT_ACCESS_DENIED（无 user）时返回 false 并给出明确中文提示', () => {
    const deniedSession = {
      expires: '2099-01-01',
      error: 'ACT_ACCESS_DENIED',
    } as unknown as Session;

    expect(hasActivePlatformSession('authenticated', deniedSession)).toBe(false);
    expect(describeClientSessionError(deniedSession)).toBe(
      '当前账号登录状态已失效，已按本机模式就绪（实验可正常开始并在本机自动保存）。如需同步云端记录，请前往登录页重新登录。',
    );
  });

  it('authenticated 但携带 ACT_ACCESS_UNAVAILABLE（无 user）时返回 false 并给出明确中文提示', () => {
    const unavailableSession = {
      expires: '2099-01-01',
      error: 'ACT_ACCESS_UNAVAILABLE',
    } as unknown as Session;

    expect(hasActivePlatformSession('authenticated', unavailableSession)).toBe(false);
    expect(describeClientSessionError(unavailableSession)).toBe(
      '统一身份服务暂时不可用，已按本机模式就绪（实验可正常开始并在本机自动保存）。',
    );
  });

  it('user.id 为空或存在 error 且带有残留 user.id 时同样返回 false', () => {
    const emptyUserSession = {
      expires: '2099-01-01',
      user: { id: '', role: 'STUDENT' },
    } as Session;
    const errorWithUser = {
      expires: '2099-01-01',
      error: 'ACT_ACCESS_DENIED',
      user: { id: 'stale-user', role: 'STUDENT' },
    } as unknown as Session;

    expect(hasActivePlatformSession('authenticated', emptyUserSession)).toBe(false);
    expect(hasActivePlatformSession('authenticated', errorWithUser)).toBe(false);
  });
});
