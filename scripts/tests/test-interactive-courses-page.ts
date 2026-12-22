import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { INTERACTIVE_COURSE_MODULES } from '../../src/features/interactive/learning-catalog';

const root = process.cwd();
const pagePath = path.join(root, 'src/app/interactive-learning/courses/page.tsx');
const pageContent = fs.readFileSync(pagePath, 'utf8');

assert.equal(
  INTERACTIVE_COURSE_MODULES.length,
  6,
  '互动课程页当前应按 2026 新框架展示模块一至模块六共六个分组',
);

assert.deepEqual(
  INTERACTIVE_COURSE_MODULES.map((m) => m.lessons.length),
  [3, 5, 10, 9, 4, 1],
  '六大模块课时数应严格对齐 32 讲新核心互动课',
);

assert.equal(
  INTERACTIVE_COURSE_MODULES[1]?.lessons.some((lesson) => lesson.id === 'unit-2-1-modeling-language'),
  true,
  '模块二分组应展示 2-1 入口',
);

assert.equal(
  INTERACTIVE_COURSE_MODULES[2]?.lessons.some((lesson) => lesson.id === 'unit-3-9-cross-domain-mapping-lab'),
  true,
  '模块三分组应展示 3-9 入口',
);

assert.equal(
  INTERACTIVE_COURSE_MODULES[3]?.lessons.some((lesson) => lesson.id === 'unit-4-1-design-task-expression'),
  true,
  '模块四分组应展示 4-1 入口',
);

assert.equal(
  INTERACTIVE_COURSE_MODULES[3]?.lessons.some((lesson) => lesson.id === 'unit-4-9-multiobjective-optimization-and-safety'),
  true,
  '模块四分组应展示 4-9 入口',
);

assert.equal(
  INTERACTIVE_COURSE_MODULES[4]?.lessons.length,
  4,
  '模块五应展示 5-1 至 5-4 共四讲核心课',
);

assert.equal(
  pageContent.includes('data-course-progression-section="premium"') || pageContent.includes('精品课程'),
  false,
  '互动课程页不应再单独列出「精品课程」分区',
);

assert.equal(
  pageContent.includes('INTERACTIVE_COURSE_MODULES'),
  true,
  '互动课程页应基于六大模块分组渲染页面内容',
);

assert.equal(
  pageContent.includes('after:absolute after:inset-0'),
  true,
  '互动课程卡片应支持整卡点击直达',
);

assert.equal(
  pageContent.includes('relative z-20'),
  true,
  '卡片内的次级链接「互动讲义」应独立置于顶层响应点击',
);

const allModuleLessons = INTERACTIVE_COURSE_MODULES.flatMap((m) => m.lessons);
const practiceUnits = allModuleLessons.filter((l) => l.courseKind === '实践课').map((l) => l.unitLabel);
assert.deepEqual(
  practiceUnits,
  ['3-7', '3-8', '3-9', '3-10', '4-7', '4-8', '4-9', '5-4'],
  '六大模块应严格按 2026 大纲标注 8 讲实践课与 24 讲理论课',
);
assert.equal(
  allModuleLessons.filter((l) => l.courseKind === '理论课').length,
  24,
  '六大模块应包含 24 讲理论课',
);

const leadingUnitRe = /^(?:单元\s*)?(?:ext-\d+-\d+|\d+-\d+)(?:\s*[：:|｜·]\s*|\s+)/iu;
assert.deepEqual(
  allModuleLessons.filter((l) => leadingUnitRe.test(l.title)).map((l) => l.unitLabel),
  [],
  '互动课程卡片标题不应重复包含单元序号',
);

console.log('interactive courses page test passed');
