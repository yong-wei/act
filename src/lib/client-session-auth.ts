import type { Session } from 'next-auth';

export type ClientSessionStatus = 'loading' | 'authenticated' | 'unauthenticated';

/**
 * 仅当 NextAuth 会话处于 authenticated、携带有效 user.id 且不存在中央准入错误时，
 * 才认为客户端持有可用登录态（兼容 ACT_ACCESS_DENIED / ACT_ACCESS_UNAVAILABLE 空 user 对象）。
 */
export function hasActivePlatformSession(
  status: ClientSessionStatus,
  session: Session | null | undefined,
): boolean {
  return status === 'authenticated' && Boolean(session?.user?.id) && !session?.error;
}

export function describeClientSessionError(
  session: Session | null | undefined,
): string | null {
  if (session?.error === 'ACT_ACCESS_DENIED') {
    return '当前账号登录状态已失效，已按本机模式就绪（实验可正常开始并在本机自动保存）。如需同步云端记录，请前往登录页重新登录。';
  }
  if (session?.error === 'ACT_ACCESS_UNAVAILABLE') {
    return '统一身份服务暂时不可用，已按本机模式就绪（实验可正常开始并在本机自动保存）。';
  }
  return null;
}
