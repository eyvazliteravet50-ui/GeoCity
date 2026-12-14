import { ALL_TOPIC_IDS, MISSION_DEFINITIONS } from '../data/catalog';
import { GameState, TopicId, TopicStat } from '../types';

const STORAGE_KEY = 'hendese_seheri_genc_memar_v1';

export function createInitialTopicStats(): Record<TopicId, TopicStat> {
  const stats = {} as Record<TopicId, TopicStat>;
  for (const tid of ALL_TOPIC_IDS) {
    const m = MISSION_DEFINITIONS.find((x) => x.topicId === tid);
    stats[tid] = {
      topicId: tid,
      topicTitle: m?.topicTitle ?? tid,
      attempts: 0,
      correct: 0,
      wrong: 0,
      firstTryCorrect: 0,
      firstTryTotal: 0,
      hintsUsed: 0,
      timeSpentSec: 0,
    };
  }
  return stats;
}

export function createDefaultGameState(): GameState {
  const randomCode = `MEMAR-${Math.floor(100 + Math.random() * 899)}`;
  return {
    hasStarted: false,
    gold: 100, // Starter grant so students can explore shop early too
    stars: 0,
    completedMissions: [],
    missionStars: {},
    inventory: {},
    placedItems: [],
    unlockedAchievements: {},
    topicStats: createInitialTopicStats(),
    attemptLogs: [],
    settings: {
      difficulty: 'easy',
      soundEnabled: true,
      animationsEnabled: true,
      lowGraphics: false,
      voiceEnabled: false,
      studentCode: randomCode,
    },
    labInteractionsCount: 0,
  };
}

export function loadGameState(): GameState {
  if (typeof window === 'undefined') return createDefaultGameState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultGameState();
    const parsed = JSON.parse(raw) as Partial<GameState> | null;
    if (!parsed || typeof parsed !== 'object') return createDefaultGameState();

    const defaults = createDefaultGameState();
    const baseTopics = createInitialTopicStats();
    const mergedTopics = { ...baseTopics };
    if (parsed.topicStats && typeof parsed.topicStats === 'object') {
      for (const tid of ALL_TOPIC_IDS) {
        const saved = parsed.topicStats[tid];
        if (saved && typeof saved === 'object') {
          mergedTopics[tid] = {
            ...baseTopics[tid],
            ...saved,
            topicId: tid,
            topicTitle: baseTopics[tid].topicTitle,
          };
        }
      }
    }

    return {
      ...defaults,
      hasStarted: Boolean(parsed.hasStarted),
      gold: typeof parsed.gold === 'number' && Number.isFinite(parsed.gold) ? Math.max(0, Math.round(parsed.gold)) : defaults.gold,
      stars: typeof parsed.stars === 'number' && Number.isFinite(parsed.stars) ? Math.max(0, Math.round(parsed.stars)) : defaults.stars,
      completedMissions: Array.isArray(parsed.completedMissions)
        ? parsed.completedMissions.filter((id): id is number => typeof id === 'number')
        : [],
      missionStars: parsed.missionStars && typeof parsed.missionStars === 'object' ? parsed.missionStars : {},
      inventory: parsed.inventory && typeof parsed.inventory === 'object' ? parsed.inventory : {},
      placedItems: Array.isArray(parsed.placedItems) ? parsed.placedItems : [],
      unlockedAchievements:
        parsed.unlockedAchievements && typeof parsed.unlockedAchievements === 'object'
          ? parsed.unlockedAchievements
          : {},
      attemptLogs: Array.isArray(parsed.attemptLogs) ? parsed.attemptLogs : [],
      labInteractionsCount:
        typeof parsed.labInteractionsCount === 'number' && Number.isFinite(parsed.labInteractionsCount)
          ? Math.max(0, parsed.labInteractionsCount)
          : 0,
      settings: {
        ...defaults.settings,
        ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
      },
      topicStats: mergedTopics,
    };
  } catch {
    return createDefaultGameState();
  }
}

export function saveGameState(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function clearGameState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Evaluates all 6 required achievements deterministically and returns updated map + newly unlocked IDs.
 */
export function evaluateAchievements(state: GameState): {
  unlocked: Record<string, number>;
  newlyUnlocked: string[];
} {
  const unlocked = { ...state.unlockedAchievements };
  const newlyUnlocked: string[] = [];
  const done = state.completedMissions;

  const grant = (id: string, condition: boolean) => {
    if (condition && !unlocked[id]) {
      unlocked[id] = Date.now();
      newlyUnlocked.push(id);
    }
  };

  // 1. Gənc memar: >= 1 mission
  grant('young_architect', done.length >= 1);
  // 2. Fiqurlar ustası: >= 3 missions + lab interactions
  grant('shape_master', done.length >= 3 && state.labInteractionsCount >= 2);
  // 3. Perimetr mütəxəssisi: Missions 2 & 6
  grant('perimeter_specialist', done.includes(2) && done.includes(6));
  // 4. Sahə dahisi: Missions 3, 4, 5 & 7
  grant('area_genius', done.includes(3) && done.includes(4) && done.includes(5) && done.includes(7));
  // 5. Həndəsə mühəndisi: Missions 8 & 9 + >= 2 placed shop items
  grant('geometry_engineer', done.includes(8) && done.includes(9) && state.placedItems.length >= 2);
  // 6. Şəhərin baş memarı: All 10 missions completed
  grant('chief_architect', done.length >= 10);

  return { unlocked, newlyUnlocked };
}
