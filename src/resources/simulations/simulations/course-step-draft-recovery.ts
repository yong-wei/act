import type { VesselSessionConfiguration } from '@/lib/control-engine/vessel-session';
import type { VesselCourseAdapter } from '../experiments/course-adapter';
import { applyPersonalizedCourseScenario } from '../experiments/personalized-scenarios';

export interface ResolvedCourseStepConfig<Settings extends object> {
  settings: Settings;
  configuration: VesselSessionConfiguration;
  recoveredFromCorruptedDraft: boolean;
  corruptionReason: string | null;
}

/**
 * 在激活步骤前先完成参数还原与工况配置校验：
 * - 若传入 live `replacementSettings`，校验失败直接抛出，绝不静默兜底回退（避免隐藏学生错误输入）；
 * - 若从历史 IndexedDB `draftSettings` 恢复失败，则安全回退到该步骤默认参数，防止坏草稿永久锁死步骤进入。
 */
export function resolveValidatedCourseStepConfig<Settings extends object>({
  courseAdapter,
  sequence,
  replacementSettings,
  draftSettings,
  legacyWaveProfile = false,
  roundPersonalizationKey,
  existingRunConfiguration,
  inheritLegacySynthesisSeed,
}: {
  courseAdapter: VesselCourseAdapter<Settings>;
  sequence: number;
  replacementSettings?: Settings;
  draftSettings?: unknown;
  legacyWaveProfile?: boolean;
  roundPersonalizationKey?: string | null;
  existingRunConfiguration?: VesselSessionConfiguration | null;
  /** 若同轮次前置综合基线步（如第16/17步）已完成且使用旧版静态种子，则综合对比步继承该静态种子以保证历史在途轮次无缝续作。 */
  inheritLegacySynthesisSeed?: number | null;
}): ResolvedCourseStepConfig<Settings> {
  const nativeSequence = courseAdapter.nativeSequence?.(sequence) ?? sequence;

  const buildConfig = (settings: Settings): VesselSessionConfiguration => {
    if (existingRunConfiguration && replacementSettings === undefined) {
      return structuredClone(existingRunConfiguration);
    }
    const baseConfiguration = courseAdapter.configuration(nativeSequence, settings);
    const maybeSlot = (settings as { validationSeed?: unknown }).validationSeed;
    const validationSeedSlot = maybeSlot === 17 || maybeSlot === 29 ? maybeSlot : undefined;
    const shouldKeepLegacyStaticSeed = typeof inheritLegacySynthesisSeed === 'number'
      && [16, 17, 18].includes(nativeSequence)
      && baseConfiguration.seed === inheritLegacySynthesisSeed;
    const configuration = shouldKeepLegacyStaticSeed
      ? structuredClone(baseConfiguration)
      : applyPersonalizedCourseScenario(
          courseAdapter.courseKey,
          nativeSequence,
          baseConfiguration,
          roundPersonalizationKey,
          validationSeedSlot,
        );
    if (legacyWaveProfile) {
      delete configuration.waveTableProfile;
    }
    return configuration;
  };

  if (replacementSettings !== undefined) {
    const settings = courseAdapter.restoreSettings(replacementSettings, sequence);
    const configuration = buildConfig(settings);
    return {
      settings,
      configuration,
      recoveredFromCorruptedDraft: false,
      corruptionReason: null,
    };
  }

  try {
    const settings = courseAdapter.restoreSettings(draftSettings, sequence);
    const configuration = buildConfig(settings);
    return {
      settings,
      configuration,
      recoveredFromCorruptedDraft: false,
      corruptionReason: null,
    };
  } catch (error) {
    const corruptionReason = error instanceof Error ? error.message : '参数校验未通过';
    const fallback = courseAdapter.defaultSettings(sequence);
    const configuration = buildConfig(fallback);
    return {
      settings: fallback,
      configuration,
      recoveredFromCorruptedDraft: true,
      corruptionReason,
    };
  }
}
