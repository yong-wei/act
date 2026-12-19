import { isClassroomTeacherOrAdmin } from '@/features/classroom/session/access-policy';
import type {
  InteractiveHandoutBlock,
  InteractiveHandoutDocument,
  InteractiveHandoutSection,
} from '@/lib/interactive-handout/types';

export function isAnswerBearingDeepDiveBlock(
  block: Pick<Extract<InteractiveHandoutBlock, { type: 'deepdive' }>, 'blockKey' | 'title'>,
): boolean {
  const key = block.blockKey.toLowerCase();
  return (
    key.includes('exercise')
    || key.includes('answer')
    || key.includes('solution')
    || block.title.includes('解答')
    || block.title.includes('答案')
    || block.title.includes('参考')
  );
}

/**
 * Strips answer-bearing deepdive markdown and quickcheck reference answers/explanations
 * before sending a handout document to a student/live client bundle.
 */
export function stripLockedHandoutAnswers(
  doc: InteractiveHandoutDocument | null,
  options?: { preserveAnswers?: boolean },
): InteractiveHandoutDocument | null {
  if (!doc || options?.preserveAnswers === true) {
    return doc;
  }

  return {
    ...doc,
    sections: doc.sections.map((section): InteractiveHandoutSection => {
      let strippedAny = false;
      const sanitizedBlocks = section.blocks.map((block): InteractiveHandoutBlock => {
        if (block.type === 'deepdive' && isAnswerBearingDeepDiveBlock(block)) {
          strippedAny = true;
          return {
            ...block,
            markdown: '',
          };
        }
        if (block.type === 'quickcheck') {
          strippedAny = true;
          return {
            ...block,
            referenceAnswer: '',
            explanation: '',
          };
        }
        return block;
      });
      return {
        ...section,
        ...(strippedAny ? { plainText: '' } : {}),
        blocks: sanitizedBlocks,
      };
    }),
  };
}

export interface FullHandoutSecurityInput {
  doc: InteractiveHandoutDocument;
  actorRole?: unknown;
  hasExplicitSession: boolean;
  sessionBoundAuthorized?: boolean;
  exercisesUnlocked?: boolean;
}

export interface FullHandoutSecurityResult {
  document: InteractiveHandoutDocument;
  antiSpoiler: boolean;
  deepDiveLocked: boolean;
}

/**
 * Pure server authorization projection for full-screen handout reader:
 * - Teacher/Admin always see complete answers/deepdives.
 * - Explicit authorized session unlocks answers only when `exercisesUnlocked === true` (post revealed or FINISHED).
 * - Direct student access without explicit session unlocks only when `exercisesUnlocked === true` (from FINISHED session lookup).
 * - Anonymous visitors or unrevealed/unauthorized sessions receive server-stripped handouts with lock enabled.
 */
export function resolveFullHandoutSecurity(
  input: FullHandoutSecurityInput,
): FullHandoutSecurityResult {
  if (isClassroomTeacherOrAdmin(input.actorRole)) {
    return {
      document: input.doc,
      antiSpoiler: false,
      deepDiveLocked: false,
    };
  }

  if (input.hasExplicitSession) {
    const unlocked = Boolean(input.sessionBoundAuthorized) && input.exercisesUnlocked === true;
    return unlocked
      ? { document: input.doc, antiSpoiler: false, deepDiveLocked: false }
      : {
          document: stripLockedHandoutAnswers(input.doc, { preserveAnswers: false })!,
          antiSpoiler: true,
          deepDiveLocked: true,
        };
  }

  if (input.exercisesUnlocked === true) {
    return {
      document: input.doc,
      antiSpoiler: false,
      deepDiveLocked: false,
    };
  }

  return {
    document: stripLockedHandoutAnswers(input.doc, { preserveAnswers: false })!,
    antiSpoiler: true,
    deepDiveLocked: true,
  };
}
