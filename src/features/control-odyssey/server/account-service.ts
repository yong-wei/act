import {
  CONTROL_SHOP_CONFIG,
  DEFAULT_HARDWARE_LEVELS,
  HARDWARE_DIMENSIONS,
  HARDWARE_MAX_LEVEL,
  getHardwareUpgradePrice,
  normalizeHardwareLevels,
} from '../domain/public-api';
import type {
  ControlProfileSnapshot,
  HardwareDimension,
  OdysseyStructureId,
} from '../public-api';
import {
  findOrCreateProfile,
  findProfile,
  queryBestScores,
  reclaimExpiredAiRequestsInLock,
  saveProfileUpdate,
  withOdysseyAccountLock,
  type ProfileRowData,
} from '../adapters/prisma-repository';

export class InsufficientCreditsError extends Error {
  constructor(message = '积分不足') {
    super(message);
    this.name = 'InsufficientCreditsError';
  }
}

export class InvalidAccountOperationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidAccountOperationError';
  }
}

function toSnapshot(
  profile: ProfileRowData,
  bestScores: ControlProfileSnapshot['bestScores'],
): ControlProfileSnapshot {
  return {
    credits: profile.credits,
    unlockedStructures: profile.unlockedStructures,
    hardwareLevels: profile.hardwareLevels,
    tierProgress: profile.tierProgress,
    bestScores,
    legacyMigrationNotice: profile.legacyMigrationNotice,
  };
}

export async function getControlProfile(userId: string): Promise<ControlProfileSnapshot> {
  const { profile, bestScores } = await withOdysseyAccountLock(userId, async (tx) => {
    // Reclaim any expired in-flight AI advice reservations on profile load so low-balance users recover credits
    const row = await reclaimExpiredAiRequestsInLock(userId, tx);
    const scores = await queryBestScores(userId, tx);
    return { profile: row, bestScores: scores };
  });
  return toSnapshot(profile, bestScores);
}

export async function purchaseStructure(
  userId: string,
  structureId: OdysseyStructureId,
): Promise<ControlProfileSnapshot> {
  const item = CONTROL_SHOP_CONFIG.items.find(
    (entry) => entry.unlocks.structure === structureId,
  );
  if (!item) {
    throw new InvalidAccountOperationError('无效的控制器或模块类型');
  }

  const { profile, bestScores } = await withOdysseyAccountLock(userId, async (tx) => {
    const current = await findOrCreateProfile(userId, tx);
    if (current.unlockedStructures.includes(structureId)) {
      const scores = await queryBestScores(userId, tx);
      return { profile: current, bestScores: scores };
    }

    const requires = item.requires ?? [];
    const missing = requires.filter((req) => !current.unlockedStructures.includes(req));
    if (missing.length > 0) {
      throw new InvalidAccountOperationError('未满足前置解锁条件');
    }

    if (current.credits < item.price) {
      throw new InsufficientCreditsError('积分不足');
    }

    const nextStructures: OdysseyStructureId[] = [...current.unlockedStructures, structureId];
    const updated = await saveProfileUpdate(
      userId,
      {
        credits: { decrement: item.price },
        unlockedStructures: nextStructures,
      },
      {
        credits: Math.max(0, current.credits - item.price),
        unlockedStructures: nextStructures,
        hardwareLevels: current.hardwareLevels,
        tierProgress: current.tierProgress,
        legacyMigrationNotice: current.legacyMigrationNotice,
      },
      tx,
    );
    const scores = await queryBestScores(userId, tx);
    return { profile: updated, bestScores: scores };
  });

  return toSnapshot(profile, bestScores);
}

export async function upgradeHardware(
  userId: string,
  hardware: HardwareDimension,
): Promise<ControlProfileSnapshot> {
  if (!HARDWARE_DIMENSIONS.includes(hardware)) {
    throw new InvalidAccountOperationError('无效的硬件维度');
  }

  const { profile, bestScores } = await withOdysseyAccountLock(userId, async (tx) => {
    const current = await findOrCreateProfile(userId, tx);
    const normalized = normalizeHardwareLevels(current.hardwareLevels);
    const currentLevel = normalized[hardware];
    if (currentLevel >= HARDWARE_MAX_LEVEL) {
      throw new InvalidAccountOperationError('该硬件已达到最高等级');
    }

    const price = getHardwareUpgradePrice(currentLevel);
    if (price === null) {
      throw new InvalidAccountOperationError('该硬件已达到最高等级');
    }

    if (current.credits < price) {
      throw new InsufficientCreditsError('积分不足');
    }

    const nextLevels = {
      ...normalized,
      [hardware]: currentLevel + 1,
    };

    const updated = await saveProfileUpdate(
      userId,
      {
        credits: { decrement: price },
        hardwareLevels: nextLevels,
      },
      {
        credits: Math.max(0, current.credits - price),
        unlockedStructures: current.unlockedStructures,
        hardwareLevels: nextLevels,
        tierProgress: current.tierProgress,
        legacyMigrationNotice: current.legacyMigrationNotice,
      },
      tx,
    );
    const scores = await queryBestScores(userId, tx);
    return { profile: updated, bestScores: scores };
  });

  return toSnapshot(profile, bestScores);
}

export async function acknowledgeLegacyMigrationNotice(
  userId: string,
): Promise<ControlProfileSnapshot> {
  const { profile, bestScores } = await withOdysseyAccountLock(userId, async (tx) => {
    const current = await findOrCreateProfile(userId, tx);
    if (!current.legacyMigrationNotice || current.legacyMigrationNotice.acknowledged) {
      const scores = await queryBestScores(userId, tx);
      return { profile: current, bestScores: scores };
    }

    const nextNotice = {
      ...current.legacyMigrationNotice,
      acknowledged: true,
    };

    const updated = await saveProfileUpdate(
      userId,
      {
        legacyMigrationNotice: nextNotice,
      },
      {
        credits: current.credits,
        unlockedStructures: current.unlockedStructures,
        hardwareLevels: current.hardwareLevels,
        tierProgress: current.tierProgress,
        legacyMigrationNotice: nextNotice,
      },
      tx,
    );
    const scores = await queryBestScores(userId, tx);
    return { profile: updated, bestScores: scores };
  });

  return toSnapshot(profile, bestScores);
}

export async function reserveAiCredits(userId: string, amount = 20): Promise<number> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new InvalidAccountOperationError('无效的积分扣减数量');
  }

  return withOdysseyAccountLock(userId, async (tx) => {
    const current = await findProfile(userId, tx);
    const credits = current?.credits ?? 0;
    if (credits < amount) {
      throw new InsufficientCreditsError('积分不足，需 20 积分后可使用。');
    }

    const updated = await saveProfileUpdate(
      userId,
      {
        credits: { decrement: amount },
      },
      {
        credits: credits - amount,
        unlockedStructures: current?.unlockedStructures ?? ['P'],
        hardwareLevels: current?.hardwareLevels ?? DEFAULT_HARDWARE_LEVELS,
        tierProgress: current?.tierProgress ?? {},
        legacyMigrationNotice: current?.legacyMigrationNotice ?? null,
      },
      tx,
    );

    return updated.credits;
  });
}

export async function refundAiCredits(userId: string, amount = 20): Promise<number> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new InvalidAccountOperationError('无效的积分退还数量');
  }

  return withOdysseyAccountLock(userId, async (tx) => {
    const current = await findProfile(userId, tx);
    const updated = await saveProfileUpdate(
      userId,
      {
        credits: { increment: amount },
      },
      {
        credits: amount,
        unlockedStructures: current?.unlockedStructures ?? ['P'],
        hardwareLevels: current?.hardwareLevels ?? DEFAULT_HARDWARE_LEVELS,
        tierProgress: current?.tierProgress ?? {},
        legacyMigrationNotice: current?.legacyMigrationNotice ?? null,
      },
      tx,
    );
    return updated.credits;
  });
}
