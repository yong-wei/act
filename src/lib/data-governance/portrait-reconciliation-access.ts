import {
  resolveTeacherClassStudentWindow,
  type EnrollmentWindowRecord,
  type WindowAccessMode,
  type WindowSnapshotRecord,
} from '@/lib/class-enrollment-window';

export type TeacherStudentPortraitAccess =
  | {
      ok: true;
      accessMode: WindowAccessMode;
      window: EnrollmentWindowRecord | null;
      windowStart: Date;
      windowEnd: Date;
      snapshot: WindowSnapshotRecord | null;
      classData: { id: string; name: string; teacherId: string; isActive?: boolean };
      studentProfile: {
        userId: string;
        studentNumber: string | null;
        user: { id: string; name: string | null; email: string | null };
      };
    }
  | { ok: false; status: 404; error: '班级不存在' | '学生不在该班级中' }
  | { ok: false; status: 403; error: '权限不足' };

export async function resolveTeacherStudentPortraitAccess(
  database: unknown,
  input: {
    actorId: string;
    actorRole: string;
    classId: string;
    studentId: string;
    windowId?: string | null;
    allowHistorical?: boolean;
  },
): Promise<TeacherStudentPortraitAccess> {
  return resolveTeacherClassStudentWindow(database, input);
}

export async function hasOnlyEmptyJsonPayload(request: Request): Promise<boolean> {
  const text = await request.text();
  if (text.trim() === '') return true;
  try {
    const value = JSON.parse(text);
    return Boolean(
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length === 0,
    );
  } catch {
    return false;
  }
}
