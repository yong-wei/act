'use client';

import { useEffect, useState } from 'react';

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/**
 * 判断主机名是否为本机环回地址（用于离线/本地开发构建下的管理员审核判定）。
 */
export function isLoopbackHostname(hostname?: string | null): boolean {
  if (!hostname) return false;
  return LOOPBACK_HOSTS.has(hostname.trim().toLowerCase());
}

/**
 * 判定是否允许本地管理员跳过步骤前置锁定与必填表单，直接切换至任意步骤进行审核。
 *
 * 安全门控（fail-closed）：
 * - 仅当身份明确为 `ADMIN` 时才考虑放行（对 `STUDENT`、`TEACHER` 与未登录会话恒返回 `false`）；
 * - 且必须处于非生产环境（`NODE_ENV !== 'production'`）或明确的本机环回域名。
 */
export function canBypassStepGateForLocalAdmin(args: {
  readonly role?: string | null;
  readonly nodeEnv?: string | null;
  readonly hostname?: string | null;
}): boolean {
  if (args.role !== 'ADMIN') return false;
  if (args.nodeEnv !== 'production') return true;
  return isLoopbackHostname(args.hostname);
}

/**
 * 客户端 Hook：根据当前会话角色与本机环境返回是否启用“本地管理员直跳审核模式”。
 */
export function useLocalAdminStepBypass(role?: string | null): boolean {
  const [hostname, setHostname] = useState<string | null>(() =>
    typeof window !== 'undefined' ? window.location.hostname : null,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setHostname(window.location.hostname);
  }, []);

  return canBypassStepGateForLocalAdmin({
    role,
    nodeEnv: process.env.NODE_ENV,
    hostname,
  });
}
