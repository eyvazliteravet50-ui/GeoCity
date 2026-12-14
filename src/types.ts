export type Difficulty = 'easy' | 'medium' | 'hard';

export type ActiveSection =
  | 'welcome'
  | 'city'
  | 'lab'
  | 'missions'
  | 'encyclopedia'
  | 'shop'
  | 'achievements'
  | 'teacher'
  | 'settings';

export type TopicId =
  | 'rectangle'
  | 'square'
  | 'triangle'
  | 'parallelogram'
  | 'trapezoid'
  | 'circle'
  | 'rhombus'
  | 'compound'
  | 'lines_angles'
  | 'master_project';

export type GeoMood = 'happy' | 'thinking' | 'celebrating' | 'encouraging' | 'explaining';

export type TaskKind =
  | 'identify'
  | 'formula'
  | 'dimensions'
  | 'numeric'
  | 'match'
  | 'find_error'
  | 'compare'
  | 'word_problem'
  | 'design';

export interface DiagramSpec {
  shape:
    | 'rectangle'
    | 'square'
    | 'triangle'
    | 'parallelogram'
    | 'trapezoid'
    | 'circle'
    | 'rhombus'
    | 'compound_l'
    | 'compound_park'
    | 'lines_angles'
    | 'compare_pair'
    | 'master_grid';
  params: Record<string, number | string>;
  highlightVisualHint?: boolean;
  interactiveSliders?: {
    key: string;
    label: string;
    min: number;
    max: number;
    step: number;
    unit: string;
    targetValue?: number;
  }[];
}

export interface MatchPair {
  id: string;
  left: string;
  right: string;
}

export interface MissionTask {
  id: string;
  kind: TaskKind;
  kindLabel: string;
  prompt: string;
  contextNote?: string;
  diagram: DiagramSpec;
  options?: { id: string; label: string; isCorrect: boolean }[];
  correctNumeric?: number;
  numericUnit?: string;
  numericTolerance?: number;
  commonMistakes?: { value: number; message: string; tolerance?: number }[];
  matchPairs?: MatchPair[];
  /** For interactive design tasks (Mission 3 roof, Mission 8 park, Mission 10 master plan) */
  designConfig?: {
    mode: 'triangle_roof' | 'park_compound' | 'master_city';
    targetArea?: number;
    maxArea?: number;
    maxBudget?: number;
    minBuildings?: number;
    minArea?: number;
  };
  hints: {
    visual: string;
    formula: string;
    firstStep: string;
    workedExample?: string;
  };
  simplerFallback?: Omit<MissionTask, 'simplerFallback'>;
  successMessage: string;
}

export interface MissionDefinition {
  id: number;
  title: string;
  buildingName: string;
  topicId: TopicId;
  topicTitle: string;
  shortDesc: string;
  geoIntro: string;
  goldReward: number;
  starReward: number;
  plotPosition: [number, number]; // [x, z] in 3D city world
  plotSize: [number, number]; // [w, d]
  buildingType: MissionBuildingType;
}

export type MissionBuildingType =
  | 'house_m1'
  | 'school_garden_m2'
  | 'library_m3'
  | 'sports_court_m4'
  | 'museum_m5'
  | 'fountain_m6'
  | 'diamond_plaza_m7'
  | 'city_park_m8'
  | 'road_hub_m9'
  | 'architect_tower_m10';

export type ShopItemCategory =
  | 'house'
  | 'tree'
  | 'bridge'
  | 'shop'
  | 'car'
  | 'lamp'
  | 'park'
  | 'fountain'
  | 'school';

export interface ShopItem {
  id: string;
  category: ShopItemCategory;
  name: string;
  description: string;
  price: number;
  footprint: number; // grid radius for overlap check
  geometryTag: string;
  accentColor: string;
  isVehicle?: boolean;
}

export interface PlacedItem {
  instanceId: string;
  shopItemId: string;
  category: ShopItemCategory;
  x: number;
  z: number;
  rotation: number;
  placedAt: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  requirementText: string;
  iconName: 'compass' | 'shapes' | 'ruler' | 'grid' | 'award' | 'crown';
  accentColor: string;
}

export interface TopicStat {
  topicId: TopicId;
  topicTitle: string;
  attempts: number;
  correct: number;
  wrong: number;
  firstTryCorrect: number;
  firstTryTotal: number;
  hintsUsed: number;
  timeSpentSec: number;
}

export interface TaskAttemptLog {
  timestamp: number;
  missionId: number;
  topicId: TopicId;
  taskKind: TaskKind;
  correctOnFirstTry: boolean;
  wrongAttempts: number;
  hintsUsed: number;
  durationSec: number;
}

export interface AppSettings {
  difficulty: Difficulty;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  lowGraphics: boolean;
  voiceEnabled: boolean;
  studentCode: string;
}

export interface GameState {
  hasStarted: boolean;
  gold: number;
  stars: number;
  completedMissions: number[];
  missionStars: Record<number, number>; // missionId -> 1..3
  inventory: Record<string, number>; // shopItemId -> owned unplaced count
  placedItems: PlacedItem[];
  unlockedAchievements: Record<string, number>; // achievementId -> timestamp
  topicStats: Record<TopicId, TopicStat>;
  attemptLogs: TaskAttemptLog[];
  settings: AppSettings;
  labInteractionsCount: number;
}
