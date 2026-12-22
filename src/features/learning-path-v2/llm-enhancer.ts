import { generateText } from 'ai';

import {
  getConfiguredAIModel,
  isConfiguredAIServiceAvailable,
} from '@/lib/ai/provider-runtime';
import type {
  LearningPathPayloadV2,
  LlmPathNarrative,
  ParsedCustomIntent,
  PathArchetype,
  PedagogicalBackboneGraph,
  VesselKey,
} from './types';

export function parseCustomGoalIntentDeterministic(
  text: string,
  pbg: PedagogicalBackboneGraph,
): ParsedCustomIntent {
  const normalized = text.trim();
  const lowered = normalized.toLowerCase();

  let vesselKey: VesselKey | undefined;
  if (/055|驱逐舰|destroyer/.test(lowered)) vesselKey = 'destroyer';
  else if (/邮轮|魔都|减摇|舒适|cruise/.test(lowered)) vesselKey = 'cruise';
  else if (/集装箱|准点|油耗|container/.test(lowered)) vesselKey = 'container';
  else if (/lng|液货|靠泊|晃荡|长恒/.test(lowered)) vesselKey = 'lng';
  else if (/981|钻井|动力定位|mimo|解耦|drilling/.test(lowered)) vesselKey = 'drilling';
  else if (/雪龙|破冰|冰区|icebreaker/.test(lowered)) vesselKey = 'icebreaker';
  else if (/天鲸|挖泥|绞吸|dredger/.test(lowered)) vesselKey = 'dredger';

  let volumeId: string | undefined;
  const volMatch = normalized.match(/卷([一二三四五六1-6])/);
  if (volMatch) {
    const map: Record<string, string> = {
      一: 'vol-1',
      '1': 'vol-1',
      二: 'vol-2',
      '2': 'vol-2',
      三: 'vol-3',
      '3': 'vol-3',
      四: 'vol-4',
      '4': 'vol-4',
      五: 'vol-5',
      '5': 'vol-5',
      六: 'vol-6',
      '6': 'vol-6',
    };
    volumeId = map[volMatch[1]];
  }

  let suggestedArchetype: PathArchetype = 'systematic-mastery';
  if (/仿真|实战|实船|调参|工程|动手/.test(normalized)) {
    suggestedArchetype = 'pbl-engineering';
  } else if (/突破|薄弱|突击|复习|冲刺|错题|快速/.test(normalized)) {
    suggestedArchetype = 'diagnostic-sprint';
  }

  const scoredUnits = pbg.skillUnits
    .map((unit) => {
      let score = 0;
      for (const tag of unit.tags) {
        if (lowered.includes(tag.toLowerCase())) score += 4;
      }
      if (lowered.includes(unit.title.toLowerCase())) score += 5;
      for (const word of unit.title.split(/[：、与和及（()）\s]/)) {
        if (word.length >= 2 && normalized.includes(word)) score += 2;
      }
      if (volumeId && unit.volumeId === volumeId) score += 1;
      return { id: unit.id, title: unit.title, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const skillUnitIds = scoredUnits.slice(0, 5).map((item) => item.id);
  const entryMode =
    skillUnitIds.length > 0
      ? 'custom-intent'
      : vesselKey
        ? 'vessel'
        : volumeId
          ? 'course-volume'
          : 'weakness';

  return {
    entryMode,
    vesselKey,
    volumeId,
    skillUnitIds,
    suggestedArchetype,
    focusLabel: scoredUnits[0]?.title ?? (vesselKey ? `${vesselKey} 专题` : '综合能力强化'),
    source: 'rules',
  };
}

export async function parseCustomGoalIntentWithLlm(
  text: string,
  pbg: PedagogicalBackboneGraph,
): Promise<ParsedCustomIntent> {
  const fallback = parseCustomGoalIntentDeterministic(text, pbg);
  try {
    if (!(await isConfiguredAIServiceAvailable())) {
      return fallback;
    }
    const unitSummaries = pbg.skillUnits
      .map((u) => `${u.id}:${u.title}`)
      .join(' | ');
    const vesselList = pbg.vesselTracks
      .map((t) => `${t.vesselKey}:${t.shortTitle}`)
      .join(', ');

    const prompt = `你是《自动控制原理》课程学习规划助手。将学生的自然语言学习需求解析为严格 JSON（仅输出 JSON，不要 markdown 代码块）：
学生输入：${JSON.stringify(text)}
可选船型 vesselKey：${vesselList}
可选卷册 volumeId：vol-1, vol-2, vol-3, vol-4, vol-5
可选能力单元列表：${unitSummaries}
输出 JSON 格式：
{
  "vesselKey": string | null,
  "volumeId": string | null,
  "skillUnitIds": string[],
  "suggestedArchetype": "pbl-engineering" | "systematic-mastery" | "diagnostic-sprint",
  "focusLabel": string
}`;

    const result = await generateText({
      model: await getConfiguredAIModel(),
      prompt,
      temperature: 0.1,
      maxOutputTokens: 280,
      abortSignal: AbortSignal.timeout(8000),
    });

    const jsonText = result.text.trim().replace(/^```json\s*/i, '').replace(/```$/, '');
    const parsed = JSON.parse(jsonText) as {
      vesselKey?: string | null;
      volumeId?: string | null;
      skillUnitIds?: string[];
      suggestedArchetype?: PathArchetype;
      focusLabel?: string;
    };

    const validSkills = new Set(pbg.skillUnits.map((u) => u.id));
    const validVessels = new Set(pbg.vesselTracks.map((t) => t.vesselKey));
    const validVolumes = new Set(pbg.volumes.map((v) => v.id));

    const vesselKey =
      parsed.vesselKey && validVessels.has(parsed.vesselKey as VesselKey)
        ? (parsed.vesselKey as VesselKey)
        : fallback.vesselKey;
    const volumeId =
      parsed.volumeId && validVolumes.has(parsed.volumeId)
        ? parsed.volumeId
        : fallback.volumeId;
    const skillUnitIds = (parsed.skillUnitIds ?? []).filter((id) => validSkills.has(id)).slice(0, 6);
    const suggestedArchetype: PathArchetype =
      parsed.suggestedArchetype &&
      ['pbl-engineering', 'systematic-mastery', 'diagnostic-sprint'].includes(
        parsed.suggestedArchetype,
      )
        ? parsed.suggestedArchetype
        : fallback.suggestedArchetype;

    return {
      entryMode:
        skillUnitIds.length > 0
          ? 'custom-intent'
          : vesselKey
            ? 'vessel'
            : volumeId
              ? 'course-volume'
              : 'weakness',
      vesselKey,
      volumeId,
      skillUnitIds: skillUnitIds.length > 0 ? skillUnitIds : fallback.skillUnitIds,
      suggestedArchetype,
      focusLabel: parsed.focusLabel?.trim() || fallback.focusLabel,
      source: 'llm',
    };
  } catch {
    return fallback;
  }
}

/**
 * Generates personalized Chinese narrative copy asynchronously in the background.
 * Strictly silent: returns null on any credential absence, timeout, or format issue.
 */
export async function generatePathNarrativeSilently(
  pathTitle: string,
  payload: LearningPathPayloadV2,
): Promise<LlmPathNarrative | null> {
  try {
    if (!(await isConfiguredAIServiceAvailable())) {
      return null;
    }

    const stagesSummary = payload.stages
      .slice(0, 5)
      .map((s) => `${s.stageId}: ${s.title}`)
      .join('；');
    const pendingNodes = payload.nodes
      .filter((n) => n.status !== 'completed')
      .slice(0, 4)
      .map((n) => `${n.nodeId}: ${n.title}`);

    const prompt = `你是《自动控制原理》课程学习导师。请为学生当前学习路线生成自然、精准、鼓励性的中文导学解说，严格输出纯 JSON，不要任何代码块，且严禁出现英文字段名、系统内部ID、Rust/WASM等实现词：
路线名称：${pathTitle}
学习模式：${payload.archetype}
阶段划分：${stagesSummary}
近期节点：${pendingNodes.join('；')}
要求输出 JSON：
{
  "routeIntro": "50字以内路线导言",
  "stageIntros": { "<stageId>": "35字以内阶段过渡语" },
  "nodeHints": { "<nodeId>": "30字以内节点行动提示" }
}`;

    const generated = await generateText({
      model: await getConfiguredAIModel(),
      prompt,
      temperature: 0.3,
      maxOutputTokens: 500,
      abortSignal: AbortSignal.timeout(12000),
    });

    const clean = generated.text.trim().replace(/^```json\s*/i, '').replace(/```$/, '');
    const parsed = JSON.parse(clean) as {
      routeIntro?: string;
      stageIntros?: Record<string, string>;
      nodeHints?: Record<string, string>;
    };
    if (!parsed.routeIntro || typeof parsed.routeIntro !== 'string') {
      return null;
    }

    return {
      generatedAt: new Date().toISOString(),
      routeIntro: parsed.routeIntro.slice(0, 120),
      stageIntros: parsed.stageIntros ?? {},
      nodeHints: parsed.nodeHints ?? {},
    };
  } catch {
    return null;
  }
}
