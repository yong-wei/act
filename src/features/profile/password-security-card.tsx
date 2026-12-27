'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { KeyRound, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

type PasswordStatusPayload = {
  authTrack: 'CENTRAL_OIDC' | 'LOCAL_CREDENTIALS';
  canChangePassword: boolean;
  hasPassword: boolean;
  mustChangePassword: boolean;
  loginName: string | null;
  schoolName: string | null;
};

export interface PasswordSecurityCardProps {
  authTrack?: 'CENTRAL_OIDC' | 'LOCAL_CREDENTIALS' | string | null;
  loginName?: string | null;
  schoolName?: string | null;
  mustChangePassword?: boolean;
}

export function PasswordSecurityCard({
  authTrack,
  loginName,
  schoolName,
  mustChangePassword = false,
}: PasswordSecurityCardProps) {
  const sessionData = useSession();
  const [statusData, setStatusData] = useState<PasswordStatusPayload | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/user/password', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: PasswordStatusPayload | null) => {
        if (active && payload) {
          setStatusData(payload);
        }
      })
      .catch(() => {
        // Fallback to session props if status check fails transiently
      });
    return () => {
      active = false;
    };
  }, []);

  const effectiveAuthTrack = statusData?.authTrack ?? authTrack ?? 'LOCAL_CREDENTIALS';
  const isCentralOidc = effectiveAuthTrack === 'CENTRAL_OIDC';
  const effectiveHasPassword = statusData?.hasPassword ?? true;
  const effectiveMustChangePassword = statusData?.mustChangePassword ?? mustChangePassword;
  const effectiveLoginName = statusData?.loginName ?? loginName ?? null;
  const effectiveSchoolName = statusData?.schoolName ?? schoolName ?? null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (effectiveHasPassword && !currentPassword) {
      setError('请输入当前密码');
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setError('新密码至少 6 位');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('两次输入的新密码不一致');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/user/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(effectiveHasPassword ? { currentPassword } : {}),
          newPassword,
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;

      if (!response.ok) {
        setError(payload?.error || '修改密码失败');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage('密码已更新，后续请使用新密码登录。');
      setStatusData((prev) => ({
        authTrack: 'LOCAL_CREDENTIALS',
        canChangePassword: true,
        hasPassword: true,
        mustChangePassword: false,
        loginName: prev?.loginName ?? effectiveLoginName,
        schoolName: prev?.schoolName ?? effectiveSchoolName,
      }));
      if (typeof sessionData?.update === 'function') {
        await sessionData.update({ mustChangePassword: false }).catch(() => undefined);
      }
    } catch {
      setError('修改密码失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="security"
      className="surface-card mt-8 p-6"
      aria-labelledby="profile-security-heading"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h3 id="profile-security-heading" className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <ShieldCheck className="h-5 w-5 text-primary" />
            账号安全与密码管理
          </h3>
          <p className="mt-1 text-sm text-subtle">
            查看当前账号认证轨道与登录凭据状态。
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {effectiveSchoolName && (
            <span className="rounded-full border border-border px-3 py-1 text-subtle">
              学校：{effectiveSchoolName}
            </span>
          )}
          {effectiveLoginName && (
            <span className="rounded-full border border-border px-3 py-1 font-mono text-foreground">
              登录名：{effectiveLoginName}
            </span>
          )}
          <span
            className={
              isCentralOidc
                ? 'rounded-full bg-sky-500/10 px-3 py-1 text-sky-700 dark:text-sky-300'
                : 'rounded-full bg-amber-500/10 px-3 py-1 text-amber-700 dark:text-amber-300'
            }
          >
            {isCentralOidc ? '统一身份中心轨道' : '平台本地凭证轨道'}
          </span>
        </div>
      </div>

      {isCentralOidc ? (
        <div className="surface-card-soft mt-5 rounded-xl border border-sky-500/25 bg-sky-500/5 p-4">
          <p className="font-medium text-foreground">账号由统一身份中心管理</p>
          <p className="mt-1 text-sm text-subtle">
            校内账号的密码修改与重置均通过统一身份中心完成，不在本平台本地修改。
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {effectiveMustChangePassword && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                当前账号仍使用系统生成的初始密码或重置密码，请尽快修改为您自己的登录密码。
              </span>
            </div>
          )}

          {!effectiveHasPassword && (
            <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm text-subtle">
              当前账号尚未设置本地登录密码，可直接设置密码用于后续本地登录。
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid gap-4 md:max-w-lg">
            {effectiveHasPassword && (
              <div>
                <label htmlFor="profile-current-password" className="mb-1.5 block text-sm font-medium text-foreground">
                  当前密码
                </label>
                <input
                  id="profile-current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder="请输入当前密码"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
            )}

            <div>
              <label htmlFor="profile-new-password" className="mb-1.5 block text-sm font-medium text-foreground">
                新密码
              </label>
              <input
                id="profile-new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="至少 6 位新密码"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="profile-confirm-password" className="mb-1.5 block text-sm font-medium text-foreground">
                确认新密码
              </label>
              <input
                id="profile-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="再次输入新密码"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-500">
                {error}
              </p>
            )}

            {successMessage && (
              <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                {successMessage}
              </p>
            )}

            <div>
              <button
                type="submit"
                disabled={submitting}
                className="cta-primary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm disabled:opacity-50"
              >
                <KeyRound className="h-4 w-4" />
                {submitting ? '提交中...' : effectiveHasPassword ? '修改密码' : '设置本地密码'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
