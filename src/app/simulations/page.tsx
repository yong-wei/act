'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { clearIlabOriginSessionStorage, stripIlabUrlParams } from '@/features/ilab/client-grant';
import { useSimulationEntryQueueEnabled } from './_components/entry-queue-context';
import { preloadSimulationById } from './_components/simulation-loaders';
import {
  Anchor,
  BookOpen,
  Compass,
  Container,
  Filter,
  Fuel,
  Grid3X3,
  ListChecks,
  Play,
  Search,
  Ship,
  Snowflake,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import { AppShell } from '@/components/platform/app-shell';
import { BrowserUpgradeNotice } from '@/components/shared/browser-upgrade-notice';
import { checkBrowserCompatibility, type BrowserCompatibilityReport } from '@/lib/browser-compatibility';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { HighlightTourCatalogSection } from '@/resources/simulations/experiments/highlight-tour-bar';

// ============ 仿真数据定义 ============

interface SimulationInfo {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  href: string;
  icon: LucideIcon;
  previewImage: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
  controlFocus: string[];
  courseDesign: {
    overview: string;
    objectives: string[];
    keyPoints: string[];
  };
}

const simulations: SimulationInfo[] = [
  {
    id: 'destroyer',
    title: '055 型驱逐舰航向控制',
    subtitle: 'Nomoto 船舶运动模型',
    description: '经典航向控制仿真，学习PID参数整定与船舶操纵性能分析。',
    href: '/simulations/destroyer',
    icon: Ship,
    previewImage: '/assets/destroyer.webp',
    difficulty: 'beginner',
    tags: ['Nomoto模型', 'PID控制', '航向保持'],
    controlFocus: ['航向控制', '舵角响应', '转向特性'],
    courseDesign: {
      overview: '通过055 型驱逐舰航向控制，掌握船舶运动的基本数学模型和PID控制器设计方法。',
      objectives: [
        '理解Nomoto一阶船舶运动模型的物理意义',
        '掌握PID参数（Kp, Ki, Kd）对控制性能的影响',
        '分析船舶的K值（舵效）和T值（响应时间常数）',
        '完成航向保持和航迹跟踪任务',
      ],
      keyPoints: [
        '时间常数T表征船舶响应速度',
        '增益K表征舵效，即舵角对航向变化率的影响',
        '积分项消除稳态误差，但可能导致超调',
      ],
    },
  },
  {
    id: 'lng',
    title: '长恒号 LNG 大惯性操纵',
    subtitle: '大型船舶操纵仿真',
    description: '模拟大型LNG运输船的操纵特性，体验惯性大、响应慢的控制挑战。',
    href: '/simulations/lng',
    icon: Fuel,
    previewImage: '/assets/Lng-carrier.webp',
    difficulty: 'intermediate',
    tags: ['大惯性系统', '能源运输', '港口靠泊'],
    controlFocus: ['减速控制', '靠泊操作', '安全距离'],
    courseDesign: {
      overview: 'LNG运输船具有大吨位、低速、高惯性特点，是学习大惯性系统控制的典型案例。',
      objectives: [
        '理解大惯性系统的控制难点',
        '学习预测控制和提前量的概念',
        '掌握安全靠泊的速度控制策略',
        '分析风浪对大型船舶的影响',
      ],
      keyPoints: [
        '大型船舶停车距离长，需要提前减速',
        '低速时舵效降低，需辅助推进器',
        'PID参数需根据船舶吨位调整',
      ],
    },
  },
  {
    id: 'container',
    title: 'MSC 集装箱船航速与准点',
    subtitle: '高速航线运输仿真',
    description: '高速集装箱船的航线规划与经济航速控制，平衡效率与安全。',
    href: '/simulations/container',
    icon: Container,
    previewImage: '/assets/container.webp',
    difficulty: 'intermediate',
    tags: ['航线规划', '经济航速', '定时到达'],
    controlFocus: ['速度控制', '航线跟踪', '油耗优化'],
    courseDesign: {
      overview: '集装箱船追求准时性和经济性，需要在速度、油耗和安全间寻找平衡。',
      objectives: [
        '学习航线规划的基本方法',
        '理解经济航速的概念和计算',
        '掌握定时到达控制策略',
        '分析风浪对航行时间的影响',
      ],
      keyPoints: [
        '航速与油耗呈非线性关系（约为速度的三次方）',
        '天气绕航可能更经济',
        '准时性与经济性需要权衡',
      ],
    },
  },
  {
    id: 'cruise',
    title: '爱达·魔都号邮轮横摇控制',
    subtitle: '舒适性导向控制',
    description: '邮轮仿真着重乘客舒适度，学习减摇控制和平稳操纵策略。',
    href: '/simulations/cruise',
    icon: Anchor,
    previewImage: '/assets/luxury-liner.webp',
    difficulty: 'intermediate',
    tags: ['舒适性控制', '减摇稳定', '平稳操纵'],
    controlFocus: ['横摇控制', '平稳转向', '加速度限制'],
    courseDesign: {
      overview: '邮轮以乘客体验为核心，控制系统需要在快速响应和舒适性间取得平衡。',
      objectives: [
        '理解舒适性与控制响应速度的矛盾',
        '学习加速度限制和jerk控制',
        '掌握减摇鳍/减摇水舱的工作原理',
        '设计平稳的转向和加减速曲线',
      ],
      keyPoints: [
        '人体对加速度变化率（jerk）敏感',
        'S形加减速曲线比线性更舒适',
        '横摇角速度比横摇角更影响舒适度',
      ],
    },
  },
  {
    id: 'drilling',
    title: '海洋石油981动力定位',
    subtitle: '动力定位 DP 系统',
    description: '深水钻井平台DP系统仿真，学习8推进器解耦控制和位置保持。',
    href: '/simulations/drilling',
    icon: Compass,
    previewImage: '/assets/drilling-rig.webp',
    difficulty: 'advanced',
    tags: ['动力定位', '解耦控制', '多推进器'],
    controlFocus: ['位置保持', '推力分配', '冗余设计'],
    courseDesign: {
      overview: '钻井平台需要在深海精确保持位置，是多自由度解耦控制的经典应用。',
      objectives: [
        '理解动力定位系统的3DOF耦合模型',
        '掌握推力分配算法（Thrust Allocation）',
        '学习解耦控制与标准PID的区别',
        '分析冗余推进器配置的意义',
      ],
      keyPoints: [
        'X-Y-Heading三自由度相互耦合',
        '8台推进器需要优化分配，避免相互抵消',
        '解耦控制将MIMO系统转化为多个SISO系统',
      ],
    },
  },
  {
    id: 'icebreaker',
    title: '雪龙2号吊舱与冰区控制',
    subtitle: 'Azipod 推进与冰阻力',
    description: '在有限冰板与浮冰中操作双吊舱，比较冰载荷、航向响应与推进功率约束。',
    href: '/simulations/icebreaker',
    icon: Snowflake,
    previewImage: '/assets/icebreaker.webp',
    difficulty: 'advanced',
    tags: ['Azipod推进', '冰阻力', '参数摄动'],
    controlFocus: ['推进角度', '破冰策略', '鲁棒控制'],
    courseDesign: {
      overview: '雪龙2号的双吊舱、冰接触反作用和低速阻力共同影响航向与航速。',
      objectives: [
        '理解Azipod吊舱推进器的工作原理',
        '学习冰板破坏、浮冰接触与能量收支',
        '掌握参数摄动对控制系统的影响',
        '设计具有鲁棒性的控制器',
      ],
      keyPoints: [
        'Azipod可360度旋转，提供任意方向推力',
        '冰阻力具有非线性、时变特性',
        '破冰时K和T参数会显著变化，需要自适应控制',
      ],
    },
  },
  {
    id: 'dredger',
    title: '天鲸号工况切换与作业定位',
    subtitle: '钢桩、锚缆与横移切削',
    description: '通过钢桩有限支承、弹性锚缆与实际切削载荷，比较局部横移控制和安全模式切换。',
    href: '/simulations/dredger',
    icon: Waves,
    previewImage: '/assets/dredger-tianjing.webp',
    difficulty: 'advanced',
    tags: ['横移切削', '模式切换', '受限控制'],
    controlFocus: ['局部模型辨识', '横移PI', '安全切换'],
    courseDesign: {
      overview: '自航、落桩、横移切削与抬刀退出使用不同的执行器及约束，学生据实际量测选择转换条件。',
      objectives: [
        '理解多工况系统的特点',
        '学习模式识别和切换策略',
        '使用本人局部模型设计横移PI',
        '设计工况切换时的平滑过渡',
      ],
      keyPoints: [
        '不同工况下船舶动力学参数差异大',
        '工况切换需要避免控制器震荡',
        '失效后按实际支承负载停止切削并抬刀',
      ],
    },
  },
];

const difficultyColors = {
  beginner: 'bg-platform-evidence-eligible/15 text-platform-evidence-eligible border-platform-evidence-eligible/40',
  intermediate: 'bg-platform-evidence-context/15 text-platform-evidence-context border-platform-evidence-context/40',
  advanced: 'bg-platform-evidence-unsupported/15 text-platform-evidence-unsupported border-platform-evidence-unsupported/40',
};

const difficultyLabels = {
  beginner: '入门',
  intermediate: '进阶',
  advanced: '挑战',
};

const catalogModes = [
  { id: 'all', label: '全部仿真' },
  { id: 'course', label: '课程任务' },
  { id: 'explore', label: '自由探索' },
] as const;

type CatalogMode = typeof catalogModes[number]['id'];
type CatalogViewMode = 'list' | 'cards';

function simulationMatchesMode(simulation: SimulationInfo, mode: CatalogMode) {
  if (mode === 'all') return true;
  if (mode === 'course') return simulation.difficulty !== 'advanced';
  return simulation.difficulty === 'advanced' || simulation.tags.includes('参数摄动');
}

function simulationTaskFit(simulation: SimulationInfo) {
  if (simulation.difficulty === 'beginner') return '基础课程任务';
  if (simulation.difficulty === 'intermediate') return '课程任务 / 自由探索';
  return '综合挑战任务';
}

// ============ 页面组件 ============

export default function SimulationsPage() {
  const router = useRouter();
  const entryQueueEnabled = useSimulationEntryQueueEnabled();
  const { data: session, update: updateSession } = useSession();
  const updateSessionRef = useRef(updateSession);
  updateSessionRef.current = updateSession;
  const hoverPrefetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefetchedIdsRef = useRef<Set<string>>(new Set());
  const searchParams = useSearchParams();
  const compatibilitySource = searchParams.get('compat');
  const arrivalTicket = searchParams.get('ticket')?.trim() ?? '';
  const [selectedSimulation, setSelectedSimulation] = useState<SimulationInfo | null>(null);

  const prefetchSimulation = useCallback((simulation: SimulationInfo) => {
    if (entryQueueEnabled) return;
    if (prefetchedIdsRef.current.has(simulation.id)) return;
    prefetchedIdsRef.current.add(simulation.id);
    router.prefetch(simulation.href);
    preloadSimulationById(simulation.id);
  }, [entryQueueEnabled, router]);

  const schedulePrefetchSimulation = useCallback((simulation: SimulationInfo) => {
    if (hoverPrefetchTimerRef.current !== null) {
      clearTimeout(hoverPrefetchTimerRef.current);
    }
    hoverPrefetchTimerRef.current = setTimeout(() => {
      hoverPrefetchTimerRef.current = null;
      prefetchSimulation(simulation);
    }, 80);
  }, [prefetchSimulation]);

  const cancelScheduledPrefetch = useCallback(() => {
    if (hoverPrefetchTimerRef.current !== null) {
      clearTimeout(hoverPrefetchTimerRef.current);
      hoverPrefetchTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    if (hoverPrefetchTimerRef.current !== null) {
      clearTimeout(hoverPrefetchTimerRef.current);
    }
  }, []);
  const [query, setQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | SimulationInfo['difficulty']>('all');
  const [mode, setMode] = useState<CatalogMode>('all');
  const [viewMode, setViewMode] = useState<CatalogViewMode>('cards');
  const [ilabStatus, setIlabStatus] = useState<'idle' | 'exchanging' | 'connected' | 'error'>('idle');
  const [ilabStudentName, setIlabStudentName] = useState('');
  const [ilabMessage, setIlabMessage] = useState('');
  const [browserCompat, setBrowserCompat] = useState<BrowserCompatibilityReport | null>(null);

  useEffect(() => {
    const report = checkBrowserCompatibility('simulation');
    if (!report.supported) {
      setBrowserCompat(report);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (arrivalTicket) {
        setIlabStatus('exchanging');
        try {
          const response = await fetch('/api/ilab/grant', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ticket: arrivalTicket }),
          });
          const body = await response.json() as {
            connected?: boolean;
            displayName?: string;
            userId?: string;
            error?: string;
          };
          if (cancelled) return;
          if (!response.ok || !body.connected) {
            setIlabStatus('error');
            setIlabMessage(body.error || '实验空间连接验证失败，请保留当前链接并刷新重试。');
            return;
          }
          window.history.replaceState(
            null,
            '',
            stripIlabUrlParams('/simulations', window.location.search),
          );
          clearIlabOriginSessionStorage();
          setIlabStudentName(body.displayName || '');
          setIlabStatus('connected');
          setIlabMessage('');
          if (body.userId && session?.user?.id !== body.userId) {
            void updateSessionRef.current();
          }
        } catch {
          if (!cancelled) {
            setIlabStatus('error');
            setIlabMessage('无法连接实验空间服务，请稍后重试。');
          }
        }
        return;
      }

      try {
        const response = await fetch('/api/ilab/grant');
        if (!response.ok || cancelled) return;
        const body = await response.json() as {
          connected?: boolean;
          displayName?: string;
          userId?: string;
        };
        if (cancelled) return;
        if (body.connected) {
          setIlabStudentName(body.displayName || '');
          setIlabStatus('connected');
          if (body.userId && session?.user?.id !== body.userId) {
            void updateSessionRef.current();
          }
        }
      } catch {
        // Ignore network errors while checking optional iLab grant status.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [arrivalTicket, session?.user?.id]);

  async function handleDisconnectIlab() {
    try {
      await fetch('/api/ilab/grant', { method: 'DELETE' });
    } finally {
      clearIlabOriginSessionStorage();
      setIlabStatus('idle');
      setIlabStudentName('');
      setIlabMessage('');
    }
  }
  const resetSimulationFilters = () => {
    setQuery('');
    setDifficultyFilter('all');
    setMode('all');
  };

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSimulations = simulations.filter((simulation) => {
    const searchableText = [
      simulation.title,
      simulation.subtitle,
      simulation.description,
      ...simulation.tags,
      ...simulation.controlFocus,
    ].join(' ').toLowerCase();
    const queryMatch = !normalizedQuery || searchableText.includes(normalizedQuery);
    const difficultyMatch = difficultyFilter === 'all' || simulation.difficulty === difficultyFilter;
    return queryMatch && difficultyMatch && simulationMatchesMode(simulation, mode);
  });

  return (
    <AppShell
      viewerRole="student"
      activeHref="/simulations"
      sidebarMode="collapsible"
      title="虚拟仿真"
      subtitle="课程任务、自由探索与仿真对象目录"
      breadcrumbs={[
        { label: '首页', href: '/' },
        { label: '虚拟仿真' },
      ]}
    >
      <main
        className="space-y-5"
        data-commercial-workspace="simulations"
        data-commercial-student-entry-route="/simulations"
        data-commercial-entry-intent="experiment"
        data-product-design-handoff-source="artifacts/product-design-audits/virtual-simulation-2026-06-13/design-handoff.md"
        data-product-design-concept-reference="concept-1-platform-continuity"
        data-virtual-lab-compatibility-role="redirect-to-simulations"
        data-simulation-theme-template="catalog"
        data-simulation-visual-world="instrument-atlas"
        data-simulation-entry-map="scenario-fleet"
        data-simulation-catalog-source="canonical"
      >
        {browserCompat && !browserCompat.supported ? (
          <BrowserUpgradeNotice
            headline={browserCompat.headline}
            advice={browserCompat.advice}
            missingLabels={browserCompat.missingLabels}
            variant="banner"
          />
        ) : null}

        {ilabStatus === 'exchanging' ? (
          <section className="surface-card rounded-lg border-platform-action-primary/35 p-4 text-sm text-subtle">
            正在确认实验空间身份信息，请稍候……
          </section>
        ) : null}

        {ilabStatus === 'connected' ? (
          <section
            className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-lg border-emerald-500/35 bg-emerald-500/5 p-4 text-sm"
            data-ilab-grant-status="connected"
          >
            <div className="space-y-0.5">
              <p className="font-medium text-platform-fg-primary">
                已连接实验空间{ilabStudentName ? `（学生：${ilabStudentName}）` : ''}
              </p>
              <p className="text-xs text-subtle">
                当前身份有效期内可自由进入下方任意 7 艘船舶仿真实验；完成全部 20 步后，成绩与实验报告将自动回传。
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => { void handleDisconnectIlab(); }}>
              退出实验空间连接
            </Button>
          </section>
        ) : null}

        {ilabStatus === 'error' ? (
          <section
            className="surface-card rounded-lg border-amber-500/40 bg-amber-500/5 p-4 text-sm text-amber-800 dark:text-amber-200"
            data-ilab-grant-status="error"
          >
            {ilabMessage || '实验空间连接未就绪，您仍可在本机自由练习 7 艘船舶仿真实验。'}
          </section>
        ) : null}

        {compatibilitySource === 'virtual-lab' ? (
          <section
            className="surface-card rounded-lg border-platform-action-primary/35 p-4 text-sm text-subtle"
            data-virtual-lab-compatibility-explanation="redirected-to-simulations"
          >
            `/virtual-lab` 已统一到虚拟仿真目录；这里保留课程任务、自由探索和仿真对象入口，后续任务上下文会继续在仿真页面显示。
          </section>
        ) : null}

        <section className="sim-catalog-hero rounded-2xl" data-entry-current-context="simulation-hub">
          <Image
            src="/assets/drilling-rig.webp"
            alt=""
            fill
            priority
            className="-z-10 object-cover object-right opacity-90"
            sizes="100vw"
          />
          <div className="sim-catalog-hero-shade absolute inset-0 -z-10" aria-hidden="true" />
          <div className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end lg:p-8">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="border-platform-action-primary/45 bg-platform-canvas/60 text-platform-action-primary backdrop-blur">
                  统一仿真目录
                </Badge>
                <span className="text-xs text-subtle">课程任务与自由探索共用入口</span>
              </div>
              <p className="mt-5 text-[11px] font-semibold tracking-[0.4em] text-platform-action-primary">船舶运动控制 · 三维海域实验</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground lg:text-4xl">虚拟仿真实验室</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-foreground/80">
                七型真实船舶、可切换的海况与分步实验任务。从航向保持、减摇到动力定位，在三维海域里亲手调参、观察响应、提交读数并生成实验报告。
              </p>
              <dl className="mt-5 flex flex-wrap gap-2 text-xs">
                <div className="rounded-lg border border-platform-action-primary/25 bg-platform-canvas/60 px-3 py-2 backdrop-blur">
                  <dt className="text-subtle">场景</dt>
                  <dd className="mt-0.5 font-semibold text-foreground">{simulations.length} 个仿真场景</dd>
                </div>
                {(['beginner', 'intermediate', 'advanced'] as const).map((level) => (
                  <div key={level} className="rounded-lg border border-platform-action-primary/25 bg-platform-canvas/60 px-3 py-2 backdrop-blur">
                    <dt className="text-subtle">{difficultyLabels[level]}</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {simulations.filter((simulation) => simulation.difficulty === level).length} 个
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 flex flex-wrap gap-4">
                <Link href="/simulations/network-check" className="inline-flex text-sm text-primary hover:underline" data-network-check-entry>
                进入实验前检查网络连接
                </Link>
                <Link href="/simulations/supporting" className="inline-flex text-sm text-primary hover:underline" data-supporting-entry>
                  支撑材料
                </Link>
              </div>
            </div>
            <div className="rounded-xl border border-platform-action-primary/30 bg-platform-canvas/70 p-4 backdrop-blur-md">
              <p className="text-[11px] font-semibold tracking-[0.3em] text-platform-action-primary">推荐继续</p>
              <p className="mt-2 text-lg font-semibold text-foreground">海洋石油981动力定位</p>
              <p className="mt-1 text-xs leading-5 text-subtle">深水钻井平台在风浪流中保持站位，练习推力分配与前馈补偿。</p>
              <Link
                href="/simulations/drilling"
                prefetch={false}
                className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[0_0_24px_-6px_hsl(var(--primary))] transition hover:opacity-90"
                data-entry-primary-action="recommended-experiment"
                data-simulation-state-role="official"
              >
                <Play className="mr-2 h-4 w-4" />
                继续海洋石油981动力定位
              </Link>
            </div>
          </div>
        </section>

        <HighlightTourCatalogSection />

        <section className="surface-card rounded-lg p-4" aria-label="筛选仿真目录">
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_220px_220px_160px]">
            <label className="relative block">
              <span className="sr-only">搜索仿真</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-11 w-full rounded-md border border-border bg-background/70 pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-subtle focus:border-primary focus:ring-2 focus:ring-primary/20"
                placeholder="搜索仿真名称、船舶或控制主题"
                data-simulation-catalog-search
              />
            </label>
            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-xs font-medium text-subtle">
                <Filter className="h-3.5 w-3.5" />
                难度
              </span>
              <select
                value={difficultyFilter}
                onChange={(event) => setDifficultyFilter(event.target.value as typeof difficultyFilter)}
                className="h-11 w-full rounded-md border border-border bg-background/70 px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">全部难度</option>
                <option value="beginner">入门</option>
                <option value="intermediate">进阶</option>
                <option value="advanced">挑战</option>
              </select>
            </label>
            <div>
              <span className="mb-1 block text-xs font-medium text-subtle">目录视图</span>
              <div className="grid h-11 grid-cols-2 rounded-md border border-border bg-background/70 p-1" role="group" aria-label="目录视图">
                <button
                  type="button"
                  className={`inline-flex items-center justify-center gap-1.5 rounded text-sm ${viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-subtle hover:text-foreground'}`}
                  onClick={() => setViewMode('list')}
                  aria-pressed={viewMode === 'list'}
                >
                  <ListChecks className="h-4 w-4" />
                  列表
                </button>
                <button
                  type="button"
                  className={`inline-flex items-center justify-center gap-1.5 rounded text-sm ${viewMode === 'cards' ? 'bg-primary text-primary-foreground' : 'text-subtle hover:text-foreground'}`}
                  onClick={() => setViewMode('cards')}
                  aria-pressed={viewMode === 'cards'}
                >
                  <Grid3X3 className="h-4 w-4" />
                  卡片
                </button>
              </div>
            </div>
            <div className="rounded-md border border-border bg-background/70 px-3 py-2 text-sm">
              <span className="block text-xs text-subtle">当前结果</span>
              <span className="font-semibold text-foreground">{filteredSimulations.length} 个仿真</span>
            </div>
          </div>
          <p
            role="status"
            aria-live="polite"
            className="mt-3 text-xs text-subtle"
            data-simulation-catalog-live-status="filtered-result-count"
          >
            当前筛选实时匹配 {filteredSimulations.length} 个仿真；目录来源为 canonical，未命中时可清除筛选恢复全部对象。
          </p>
          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="仿真目录分组">
            {catalogModes.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`rounded-md border px-3 py-2 text-sm transition ${mode === item.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background/65 text-subtle hover:border-primary/45 hover:text-foreground'}`}
                onClick={() => setMode(item.id)}
                role="tab"
                aria-selected={mode === item.id}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        <section data-scenario-fleet="ship-scenarios">
          {viewMode === 'list' ? (
            <div className="overflow-hidden rounded-lg border border-border bg-card/70" data-simulation-catalog-view="list">
              <div className="hidden grid-cols-[minmax(24rem,1.7fr)_minmax(12rem,0.9fr)_8rem_minmax(12rem,0.9fr)_10rem] border-b border-border bg-muted/35 px-4 py-3 text-xs font-medium text-subtle xl:grid">
                <span>仿真对象</span>
                <span>控制主题</span>
                <span>难度</span>
                <span>任务适配</span>
                <span>操作</span>
              </div>
              <div className="divide-y divide-border">
                {filteredSimulations.map((sim) => (
                  <SimulationListItem
                    key={sim.id}
                    simulation={sim}
                    onLearnMore={() => {
                      prefetchSimulation(sim);
                      setSelectedSimulation(sim);
                    }}
                    onHoverStart={() => schedulePrefetchSimulation(sim)}
                    onHoverEnd={cancelScheduledPrefetch}
                    onFocusLaunch={() => prefetchSimulation(sim)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-simulation-catalog-view="cards">
              {filteredSimulations.map((sim) => (
                <SimulationCatalogCard
                  key={sim.id}
                  simulation={sim}
                  onLearnMore={() => {
                    prefetchSimulation(sim);
                    setSelectedSimulation(sim);
                  }}
                  onHoverStart={() => schedulePrefetchSimulation(sim)}
                  onHoverEnd={cancelScheduledPrefetch}
                  onFocusLaunch={() => prefetchSimulation(sim)}
                />
              ))}
            </div>
          )}
          {filteredSimulations.length === 0 ? (
            <div className="surface-card mt-4 rounded-lg p-6 text-sm text-subtle" data-simulation-catalog-empty-state="recoverable">
              <p>没有匹配的仿真对象。请调整搜索词或筛选条件。</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={resetSimulationFilters} data-simulation-catalog-reset-filters>
                  清除筛选
                </Button>
                <Button asChild size="sm" className="cta-primary">
                  <Link href="/simulations">返回全部仿真</Link>
                </Button>
              </div>
            </div>
          ) : null}
        </section>

        {/* 课程设计模态框 */}
        <Dialog open={!!selectedSimulation} onOpenChange={() => setSelectedSimulation(null)}>
          <DialogContent className="max-w-2xl border-border bg-card text-card-foreground">
            {selectedSimulation && (() => {
              const SelectedIcon = selectedSimulation.icon;
              return (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent">
                      <SelectedIcon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <DialogTitle className="text-xl text-foreground">{selectedSimulation.title}</DialogTitle>
                      <DialogDescription className="text-subtle">{selectedSimulation.subtitle}</DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-6 pt-4">
                  {/* 概述 */}
                  <div>
                    <h4 className="mb-2 text-sm font-medium text-foreground/90">课程概述</h4>
                    <p className="text-sm leading-relaxed text-subtle">
                      {selectedSimulation.courseDesign.overview}
                    </p>
                  </div>

                  {/* 学习目标 */}
                  <div>
                    <h4 className="mb-2 text-sm font-medium text-foreground/90">学习目标</h4>
                    <ul className="space-y-2">
                      {selectedSimulation.courseDesign.objectives.map((obj, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-subtle">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          {obj}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* 要点提示 */}
                  <div>
                    <h4 className="mb-2 text-sm font-medium text-foreground/90">要点提示</h4>
                    <div className="space-y-2 rounded-lg bg-accent/45 p-4">
                      {selectedSimulation.courseDesign.keyPoints.map((point, i) => (
                        <p key={i} className="text-sm text-subtle">
                          <span className="mr-2 text-primary">#{i + 1}</span>
                          {point}
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* 控制重点 */}
                  <div className="flex flex-wrap gap-2">
                    {selectedSimulation.controlFocus.map((focus) => (
                      <Badge key={focus} variant="outline" className="border-border text-subtle">
                        {focus}
                      </Badge>
                    ))}
                  </div>

                  {/* 开始按钮 */}
                  <div className="border-t border-border pt-4">
                    <Link href={selectedSimulation.href} prefetch={false}>
                      <Button className="cta-primary w-full">
                        <Play className="mr-2 h-4 w-4" />
                        开始仿真实验
                      </Button>
                    </Link>
                  </div>
                </div>
              </>
              );
            })()}
          </DialogContent>
        </Dialog>
      </main>
    </AppShell>
  );
}

// ============ 仿真目录组件 ============

const difficultyLevel = { beginner: 1, intermediate: 2, advanced: 3 } as const;

function DifficultyPips({ difficulty }: { difficulty: SimulationInfo['difficulty'] }) {
  return (
    <span className="mr-1.5 inline-flex gap-0.5" aria-hidden="true">
      {[1, 2, 3].map((level) => (
        <span
          key={level}
          className={`h-2.5 w-1 rounded-sm ${level <= difficultyLevel[difficulty] ? 'bg-current' : 'bg-current opacity-25'}`}
        />
      ))}
    </span>
  );
}

function SimulationPreview({
  simulation,
  className,
}: {
  simulation: SimulationInfo;
  className?: string;
}) {
  const Icon = simulation.icon;

  return (
    <div className={`relative overflow-hidden rounded-md border border-border bg-secondary/35 ${className ?? ''}`} data-simulation-state-role="preview">
      <Image
        src={simulation.previewImage}
        alt={`${simulation.title} 仿真预览`}
        fill
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        sizes="(min-width: 1280px) 420px, (min-width: 768px) 50vw, 100vw"
        priority={simulation.id === 'destroyer'}
      />
      <div className="sim-catalog-preview-shade absolute inset-0" />
      <div className="absolute left-2 bottom-2 inline-flex items-center gap-1 rounded-md border border-platform-action-primary/30 bg-background/75 px-2 py-1 text-[11px] font-medium text-foreground backdrop-blur">
        <Icon className="h-3.5 w-3.5 text-primary" />
        场景预览
      </div>
    </div>
  );
}

function SimulationListItem({
  simulation,
  onLearnMore,
  onHoverStart,
  onHoverEnd,
  onFocusLaunch,
}: {
  simulation: SimulationInfo;
  onLearnMore: () => void;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onFocusLaunch: () => void;
}) {
  return (
    <article
      className="grid gap-4 px-4 py-4 transition hover:bg-accent/35 xl:grid-cols-[minmax(24rem,1.7fr)_minmax(12rem,0.9fr)_8rem_minmax(12rem,0.9fr)_10rem] xl:items-center"
      data-simulation-scenario-row={simulation.id}
      onPointerEnter={onHoverStart}
      onPointerLeave={onHoverEnd}
    >
      <div className="flex min-w-0 gap-3">
        <SimulationPreview simulation={simulation} className="h-24 w-36 shrink-0" />
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-foreground">{simulation.title}</h3>
          <p className="mt-1 text-sm text-subtle">{simulation.subtitle}</p>
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-subtle">{simulation.description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {simulation.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="secondary" className="bg-accent text-xs text-subtle">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      </div>
      <div className="text-sm text-foreground">
        <span className="block font-medium">{simulation.controlFocus[0]}</span>
        <span className="mt-1 block text-xs text-subtle">{simulation.controlFocus.slice(1).join(' / ')}</span>
      </div>
      <div>
        <Badge className={`${difficultyColors[simulation.difficulty]} border`}>
          {difficultyLabels[simulation.difficulty]}
        </Badge>
      </div>
      <div className="text-sm text-foreground" data-simulation-scenario-fit={simulation.id}>
        <span className="block">{simulationTaskFit(simulation)}</span>
        <span className="mt-1 block text-xs text-subtle">按课程任务、控制主题与难度筛选</span>
      </div>
      <div className="flex flex-wrap gap-2 xl:justify-end">
        <Link href={simulation.href} prefetch={false} data-simulation-canonical-launch={simulation.id} onFocus={onFocusLaunch}>
          <Button className="cta-primary" size="sm">
            <Play className="mr-1.5 h-3.5 w-3.5" />
            打开仿真
          </Button>
        </Link>
        <Button variant="outline" size="sm" className="btn-ghost-themed border" onClick={onLearnMore}>
          <BookOpen className="mr-1.5 h-3.5 w-3.5" />
          课程设计
        </Button>
      </div>
    </article>
  );
}

function SimulationCatalogCard({
  simulation,
  onLearnMore,
  onHoverStart,
  onHoverEnd,
  onFocusLaunch,
}: {
  simulation: SimulationInfo;
  onLearnMore: () => void;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onFocusLaunch: () => void;
}) {
  return (
    <article
      className="surface-card sim-catalog-card group overflow-hidden rounded-xl"
      data-simulation-scenario-card={simulation.id}
      onPointerEnter={onHoverStart}
      onPointerLeave={onHoverEnd}
    >
      <div className="relative">
        <SimulationPreview simulation={simulation} className="h-48 w-full rounded-none border-x-0 border-t-0" />
        <span className="absolute right-3 top-3 rounded-md bg-platform-canvas/85 backdrop-blur">
          <Badge className={`${difficultyColors[simulation.difficulty]} border`}>
            <DifficultyPips difficulty={simulation.difficulty} />
            {difficultyLabels[simulation.difficulty]}
          </Badge>
        </span>
      </div>
      <div className="space-y-4 p-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">{simulation.title}</h3>
          <p className="text-sm text-subtle">{simulation.subtitle}</p>
        </div>
        <p className="line-clamp-2 text-sm leading-6 text-subtle">{simulation.description}</p>
        <dl className="grid gap-2 text-xs text-subtle sm:grid-cols-2" data-simulation-scenario-fit={simulation.id}>
          <div className="rounded-md border border-border bg-muted/30 px-3 py-2">
            <dt className="font-medium text-foreground">控制主题</dt>
            <dd className="mt-1">{simulation.controlFocus.slice(0, 2).join(' / ')}</dd>
          </div>
          <div className="rounded-md border border-border bg-muted/30 px-3 py-2">
            <dt className="font-medium text-foreground">任务适配</dt>
            <dd className="mt-1">{simulationTaskFit(simulation)}</dd>
          </div>
        </dl>
        <div className="flex gap-2 pt-2">
          <Link href={simulation.href} prefetch={false} className="flex-1" data-simulation-canonical-launch={simulation.id} onFocus={onFocusLaunch}>
            <Button className="cta-primary w-full" size="sm">
              <Play className="mr-1.5 h-3.5 w-3.5" />
              进入仿真
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="btn-ghost-themed border"
            onClick={onLearnMore}
          >
            <BookOpen className="mr-1.5 h-3.5 w-3.5" />
            课程设计
          </Button>
        </div>
      </div>
    </article>
  );
}
