'use client';

import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export default function RegisterPage() {
  return (
    <div className="w-full" data-commercial-workspace="auth">
      <Card className="mx-auto w-full max-w-md border-border/70 bg-card/75">
        <CardHeader>
          <CardTitle className="text-xl text-card-foreground">账号开通说明</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className="rounded-lg border border-border/70 bg-muted/40 p-4 text-sm text-foreground"
            role="alert"
            aria-live="assertive"
          >
            <p className="font-medium">平台已关闭自助注册</p>
            <p className="mt-2 text-muted-foreground">
              校内师生请直接通过统一身份中心登录；外校及合作院校师生请联系授课教师或学校管理员批量导入开通账号。
            </p>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button asChild className="w-full">
            <Link href="/login">前往登录</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
