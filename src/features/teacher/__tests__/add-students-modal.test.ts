import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const repoRoot = process.cwd();

describe('AddStudentsModal search state & M3 batch provisioning boundary', () => {
  it('preserves user search text while the same opened class modal rerenders', () => {
    const source = readFileSync(join(repoRoot, 'src/components/teacher/add-students-modal.tsx'), 'utf8');

    expect(source).toContain('if (!isOpen) return null;');
    expect(source).toContain('function AddStudentsModalContent');
    expect(source).toContain('key={classId}');
    expect(source).not.toContain("setSearchQuery('');");
    expect(source).toContain('activeSearchRequestRef');
    expect(source).toContain('searchAbortRef');
    expect(source).toContain('signal: controller.signal');
    expect(source).toContain("setSearchError('请输入至少2个字符');\n      setSearchResults([]);\n      setIsSearching(false);");
    expect(source).toContain("void fetchStudents('');");
  });

  it('provides template download and one-time provisionedCredentials CSV export with zero teacher password controls', () => {
    const modalSource = readFileSync(join(repoRoot, 'src/components/teacher/add-students-modal.tsx'), 'utf8');
    const rosterSource = readFileSync(join(repoRoot, 'src/features/teacher/class-student-roster.tsx'), 'utf8');

    expect(modalSource).toContain('/api/teacher/classes/${classId}/students/template');
    expect(modalSource).toContain('下载导入模板 (.xlsx)');
    expect(modalSource).toContain('provisionedCredentials');
    expect(modalSource).toContain('下载初始密码清单 (CSV)');
    expect(modalSource).toContain('外校新生一次性初始密码凭据');

    // Zero password inputs or password reset/edit actions in teacher UI
    expect(modalSource).not.toContain('type="password"');
    expect(modalSource).not.toMatch(/重置密码|修改学生密码|resetPassword/i);
    expect(rosterSource).not.toContain('type="password"');
    expect(rosterSource).not.toMatch(/重置密码|修改学生密码|resetPassword/i);
  });

  it('gates UserMenu and Profile PasswordSecurityCard by authTrack rather than global oidcEnabled', () => {
    const userMenuSource = readFileSync(join(repoRoot, 'src/components/shared/user-menu.tsx'), 'utf8');
    const profilePageSource = readFileSync(join(repoRoot, 'src/app/(main)/profile/page.tsx'), 'utf8');
    const securityCardSource = readFileSync(join(repoRoot, 'src/features/profile/password-security-card.tsx'), 'utf8');

    expect(userMenuSource).toContain("effectiveAuthTrack === 'LOCAL_CREDENTIALS'");
    expect(userMenuSource).toContain('/profile#security');
    expect(userMenuSource).not.toContain('{!oidcEnabled ? (\n            <button');
    expect(userMenuSource).toContain('密码由统一身份中心管理');

    expect(profilePageSource).toContain('<PasswordSecurityCard');
    expect(profilePageSource).toContain('key="profile-password-security"');
    expect(profilePageSource).toContain('if ((status === \'loading\' || loading) && !profile)');
    expect(profilePageSource).toContain('[hasPlatformSession, sessionUserId, sessionUserRole, router]');
    expect(securityCardSource).toContain('id="security"');
    expect(securityCardSource).toContain('账号安全与密码管理');
    expect(securityCardSource).toContain('账号由统一身份中心管理');
    expect(securityCardSource).toContain('/api/user/password');
  });
});
