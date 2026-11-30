import { NextResponse } from 'next/server';
import { z } from 'zod';

import { loadPbg } from '@/features/learning-path-v2/index-loader';
import { parseCustomGoalIntentWithLlm } from '@/features/learning-path-v2/llm-enhancer';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const ParseIntentSchema = z.object({
  text: z.string().trim().min(2).max(300),
});

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ParseIntentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '请输入简短的学习目标描述' }, { status: 400 });
  }

  const pbg = loadPbg();
  const intent = await parseCustomGoalIntentWithLlm(parsed.data.text, pbg);
  return NextResponse.json({ intent });
}
