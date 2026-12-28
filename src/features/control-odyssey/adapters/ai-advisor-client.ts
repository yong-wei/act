import { generateText } from 'ai';
import {
  getConfiguredAIModel,
  isConfiguredAIServiceAvailable,
} from '@/lib/ai/provider-runtime';

export class AiAdvisorUnavailableError extends Error {
  constructor(message = 'AI 服务当前不可用，请稍后重试。') {
    super(message);
    this.name = 'AiAdvisorUnavailableError';
  }
}

export interface GeneratedAiAdviceRaw {
  content: string;
  rawRecommendedParams: unknown;
}

const SYSTEM_PROMPT = [
  '你是控制奥德赛（深海 AUV 潜航版）的首席控制工程顾问。',
  '请使用清晰、专业、可执行的中文 Markdown 输出调参建议，禁止提及 Rust、WASM、积分器等底层实现词。',
  '你必须严格遵守用户已解锁的控制器/校正器/模块和服务端给出的参数安全区间，绝不可建议超出上限或被当前工况禁用的结构。',
  '请按以下二级标题组织正文：',
  '## 推荐控制器/模块',
  '## 参数建议',
  '## 调参思路',
  '## 注意事项',
  '最后请在回答末尾附加一个 ```json ... ``` 代码块，给出可直接填入的结构化参数 recommendedParams，字段如下：',
  '{ "controllerId": "P"|"PI"|"PD"|"PID", "pidParams": { "kp": number, "ki": number, "kd": number, "derivativeTau"?: number }, "enableSpeedFeedback"?: boolean, "enableFeedforward"?: boolean, "enableSmithPredictor"?: boolean, "extraParams"?: { "speedFeedbackTau"?: number, "speedFeedbackGain"?: number, "feedforwardGain"?: number, "smithDelay"?: number }, "compensator"?: { "kind": "none"|"lead"|"lag"|"lead_lag", "gain": number, "zeroFreq": number, "poleFreq": number, "zeroFreq2"?: number, "poleFreq2"?: number }, "twoDof"?: { "enabled": boolean, "tauR": number } }',
].join('\n');

function extractRecommendedJson(text: string): {
  cleanMarkdown: string;
  parsedJson: unknown;
} {
  const fenceRegex = /```json\s*([\s\S]*?)\s*```/iu;
  const match = text.match(fenceRegex);
  if (!match) {
    return { cleanMarkdown: text.trim(), parsedJson: null };
  }

  let parsedJson: unknown = null;
  try {
    parsedJson = JSON.parse(match[1]);
  } catch {
    parsedJson = null;
  }

  const cleanMarkdown = text.replace(match[0], '').trim();
  return {
    cleanMarkdown: cleanMarkdown || text.trim(),
    parsedJson,
  };
}

export async function isAiAdvisorAvailable(): Promise<boolean> {
  return isConfiguredAIServiceAvailable();
}

export async function generateOdysseyAiAdvice(prompt: string): Promise<GeneratedAiAdviceRaw> {
  const available = await isConfiguredAIServiceAvailable();
  if (!available) {
    throw new AiAdvisorUnavailableError('系统尚未配置可用的 AI 模型服务。');
  }

  const model = await getConfiguredAIModel();
  const result = await generateText({
    model,
    system: SYSTEM_PROMPT,
    prompt,
    temperature: 0.25,
    maxOutputTokens: 1400,
  });

  const rawText = result.text?.trim() ?? '';
  if (!rawText) {
    throw new AiAdvisorUnavailableError('AI 未返回有效调参建议。');
  }

  const { cleanMarkdown, parsedJson } = extractRecommendedJson(rawText);
  const rawRecommendedParams =
    parsedJson && typeof parsedJson === 'object' && !Array.isArray(parsedJson) && 'recommendedParams' in parsedJson
      ? (parsedJson as Record<string, unknown>).recommendedParams
      : parsedJson;

  return {
    content: cleanMarkdown,
    rawRecommendedParams,
  };
}
