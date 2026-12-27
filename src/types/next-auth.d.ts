import { type DefaultSession } from 'next-auth';
import { type AuthTrack, type UserRole } from '@prisma/client';

declare module 'next-auth' {
  interface Session {
    error?: 'ACT_ACCESS_DENIED' | 'ACT_ACCESS_UNAVAILABLE' | 'ACCOUNT_DISABLED' | 'AUTH_STATE_UNAVAILABLE';
    user: {
      id: string;
      role: UserRole;
      loginName?: string | null;
      authTrack?: AuthTrack;
      schoolId?: string | null;
      schoolName?: string | null;
      schoolPrefix?: string | null;
      mustChangePassword?: boolean;
      // 学生档案数据
      profile?: {
        studentNumber?: string | null;
        classId?: string | null;
        techScore: number;
        ethicsScore: number;
        major?: string | null;
        className?: string | null;
      };
    } & DefaultSession['user'];
  }

  interface User {
    role?: UserRole;
    loginName?: string | null;
    authTrack?: AuthTrack;
    schoolId?: string | null;
    schoolName?: string | null;
    schoolPrefix?: string | null;
    mustChangePassword?: boolean;
    accountDisabled?: boolean;
    authStateCheckFailed?: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    email: string;
    role: UserRole;
    loginName?: string | null;
    authTrack?: AuthTrack;
    schoolId?: string | null;
    schoolName?: string | null;
    schoolPrefix?: string | null;
    mustChangePassword?: boolean;
    accountDisabled?: boolean;
    authStateCheckFailed?: boolean;
  }
}
