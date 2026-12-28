import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { UserRole } from '@prisma/client';

import { authOptions } from '@/lib/auth';
import { ShipSandboxClient } from './ShipSandboxClient';

export default async function ControlOdysseyShipSandboxPage() {
  const isDevOrTest =
    process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === UserRole.ADMIN;

  if (!isDevOrTest && !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-lg">
          <div className="mx-auto mb-3 inline-flex rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-600 dark:text-rose-300">
            403 · 访问受限
          </div>
          <h1 className="text-lg font-bold text-foreground">无权访问深海潜航器外观调试实验室</h1>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            该实验室仅在开发测试环境或向平台管理员开放。请返回控制奥德赛主界面继续潜航挑战。
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/interactive-learning/control-odyssey"
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              返回控制奥德赛
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <ShipSandboxClient />;
}
