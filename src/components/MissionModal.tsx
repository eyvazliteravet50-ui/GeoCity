import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  HelpCircle,
  Plus,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  GeoMood,
  MissionDefinition,
  MissionTask,
  TaskAttemptLog,
} from '../types';
import { generateMissionTasks } from '../data/missions';
import {
  PI_APPROX,
  circleArea,
  circleCircumference,
  formatNum,
  isNumericAnswerCorrect,
  rectangleArea,
  rectanglePerimeter,
  rhombusAreaFromDiagonals,
  rhombusPerimeterFromDiagonals,
  round2,
  squareArea,
  squarePerimeter,
  trapezoidArea,
  triangleArea,
} from '../utils/mathEngine';
import { playClick, playCorrect, playHint, playMissionComplete, playTryAgain, speakAz } from '../utils/soundEngine';
import { GeoAssistant } from './GeoAssistant';
import { GeometryDiagram } from './GeometryDiagram';

interface MissionModalProps {
  mission: MissionDefinition;
  settings: AppSettings;
  isAlreadyCompleted?: boolean;
  onClose: () => void;
  onLogAttempt: (log: TaskAttemptLog) => void;
  onCompleteMission: (missionId: number, starsEarned: number) => void;
  onToggleVoice: () => void;
}

interface MasterBuildingItem {
  uid: string;
  shape: 'rectangle' | 'square' | 'triangle' | 'circle' | 'rhombus';
  name: string;
  p1: number;
  p2: number;
}

const MASTER_COST_PER_SQM: Record<MasterBuildingItem['shape'], number> = {
  rectangle: 2.5,
  square: 2.0,
  triangle: 3.0,
  circle: 3.5,
  rhombus: 2.8,
};

const MASTER_PRESETS: Omit<MasterBuildingItem, 'uid'>[] = [
  { shape: 'rectangle', name: 'Yaşayış evi (Düzbucaqlı)', p1: 8, p2: 5 },
  { shape: 'square', name: 'Məktəb həyəti (Kvadrat)', p1: 6, p2: 6 },
  { shape: 'triangle', name: 'Mədəniyyət pavilyonu (Üçbucaq)', p1: 10, p2: 6 },
  { shape: 'circle', name: 'Dairəvi fəvvarə (Dairə)', p1: 3, p2: 3 },
  { shape: 'rhombus', name: 'Almaz bağı (Romb)', p1: 8, p2: 6 },
];

export const MissionModal: React.FC<MissionModalProps> = ({
  mission,
  settings,
  isAlreadyCompleted = false,
  onClose,
  onLogAttempt,
  onCompleteMission,
  onToggleVoice,
}) => {
  const wasCompletedAtStartRef = useRef<boolean>(isAlreadyCompleted);
  const [tasks, setTasks] = useState<MissionTask[]>(() =>
    generateMissionTasks(mission.id, settings.difficulty)
  );
  const [taskIdx, setTaskIdx] = useState(0);
  const [usingFallback, setUsingFallback] = useState(false);

  // Per-task interactive state
  const [numericVal, setNumericVal] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({});
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});
  const [activeLeftId, setActiveLeftId] = useState<string | null>(null);

  // Mission 10 open-ended Master Architect state
  const [masterBuildings, setMasterBuildings] = useState<MasterBuildingItem[]>([
    { uid: 'b1', shape: 'rectangle', name: 'Yaşayış evi (Düzbucaqlı)', p1: 8, p2: 5 },
    { uid: 'b2', shape: 'square', name: 'Məktəb həyəti (Kvadrat)', p1: 6, p2: 6 },
  ]);

  // Adaptive hint & feedback state
  const [wrongCount, setWrongCount] = useState(0);
  const [hintLevel, setHintLevel] = useState(0); // 0..3
  const [hintsUsedInTask, setHintsUsedInTask] = useState(0);
  const [taskSolved, setTaskSolved] = useState(false);
  const [missionDone, setMissionDone] = useState(false);
  const [totalWrongsInMission, setTotalWrongsInMission] = useState(0);
  const [geoMsg, setGeoMsg] = useState(mission.geoIntro);
  const [geoMood, setGeoMood] = useState<GeoMood>('happy');

  const taskStartRef = useRef<number>(Date.now());

  const baseTask = tasks[taskIdx];
  const currentTask: MissionTask =
    usingFallback && baseTask?.simplerFallback
      ? (baseTask.simplerFallback as MissionTask)
      : baseTask;

  // Shuffled right-hand side items for match tasks (guaranteed never aligned 1-to-1 with left column!)
  const shuffledRight = useMemo(() => {
    if (!currentTask?.matchPairs) return [];
    const list = [...currentTask.matchPairs];
    if (list.length <= 1) return list;
    // Rotate left by 1 so index i never equals original index i
    return [...list.slice(1), list[0]];
  }, [currentTask?.id]);

  // Reset per-task state on task change
  useEffect(() => {
    if (!currentTask) return;
    taskStartRef.current = Date.now();
    setNumericVal('');
    setSelectedOption(null);
    setMatchedPairs({});
    setActiveLeftId(null);
    setWrongCount(0);
    setHintLevel(settings.difficulty === 'easy' ? 1 : 0);
    setHintsUsedInTask(0);
    setTaskSolved(false);

    if (currentTask.diagram.interactiveSliders) {
      const init: Record<string, number> = {};
      for (const s of currentTask.diagram.interactiveSliders) {
        init[s.key] = Number(currentTask.diagram.params[s.key] ?? s.min);
      }
      setSliderValues(init);
    }
  }, [currentTask?.id, settings.difficulty]);

  useEffect(() => {
    if (settings.voiceEnabled && geoMsg) {
      speakAz(geoMsg, true);
    }
  }, [geoMsg, settings.voiceEnabled]);

  // Compute live design metrics for interactive design tasks
  const designStats = useMemo(() => {
    if (!currentTask?.designConfig) return null;
    if (currentTask.designConfig.mode === 'triangle_roof') {
      const a = sliderValues.a ?? Number(currentTask.diagram.params.a ?? 8);
      const h = sliderValues.h ?? Number(currentTask.diagram.params.h ?? 4);
      const area = triangleArea(a, h);
      return {
        area,
        target: currentTask.designConfig.targetArea ?? 24,
        isMatch: Math.abs(area - (currentTask.designConfig.targetArea ?? 24)) < 0.05,
        formula: `S = (${a} × ${h}) / 2 = ${formatNum(area)} m²`,
      };
    }
    if (currentTask.designConfig.mode === 'park_compound') {
      const rw = sliderValues.rw ?? 8;
      const rh = sliderValues.rh ?? 5;
      const sq = sliderValues.sq ?? 4;
      const area = rectangleArea(rw, rh) + squareArea(sq);
      return {
        area,
        target: currentTask.designConfig.targetArea ?? 60,
        isMatch: Math.abs(area - (currentTask.designConfig.targetArea ?? 60)) < 0.05,
        formula: `S = (${rw} × ${rh}) + ${sq}² = ${rw * rh} + ${sq * sq} = ${formatNum(area)} m²`,
      };
    }
    if (currentTask.designConfig.mode === 'master_city') {
      let totalArea = 0;
      let totalPerim = 0;
      let totalBudget = 0;
      const uniqueShapes = new Set<string>();
      for (const b of masterBuildings) {
        uniqueShapes.add(b.shape);
        let bArea = 0;
        if (b.shape === 'rectangle') {
          bArea = rectangleArea(b.p1, b.p2);
          totalPerim += rectanglePerimeter(b.p1, b.p2);
        } else if (b.shape === 'square') {
          bArea = squareArea(b.p1);
          totalPerim += squarePerimeter(b.p1);
        } else if (b.shape === 'triangle') {
          bArea = triangleArea(b.p1, b.p2);
          totalPerim += round2(b.p1 + 2 * Math.hypot(b.p1 / 2, b.p2));
        } else if (b.shape === 'circle') {
          bArea = circleArea(b.p1, PI_APPROX);
          totalPerim += circleCircumference(b.p1, PI_APPROX);
        } else if (b.shape === 'rhombus') {
          bArea = rhombusAreaFromDiagonals(b.p1, b.p2);
          totalPerim += rhombusPerimeterFromDiagonals(b.p1, b.p2);
        }
        totalArea += bArea;
        totalBudget += bArea * MASTER_COST_PER_SQM[b.shape];
      }
      totalArea = round2(totalArea);
      totalPerim = round2(totalPerim);
      const budget = Math.round(totalBudget);
      const minA = currentTask.designConfig.minArea ?? 100;
      const maxA = currentTask.designConfig.maxArea ?? 200;
      const maxB = currentTask.designConfig.maxBudget ?? 450;
      const minCnt = currentTask.designConfig.minBuildings ?? 3;
      const okArea = totalArea >= minA && totalArea <= maxA;
      const okBudget = budget <= maxB;
      const okVariety = uniqueShapes.size >= minCnt;
      return {
        area: totalArea,
        perimeter: totalPerim,
        budget,
        uniqueCount: uniqueShapes.size,
        okArea,
        okBudget,
        okVariety,
        isMatch: okArea && okBudget && okVariety,
        minA,
        maxA,
        maxB,
        minCnt,
      };
    }
    return null;
  }, [currentTask, sliderValues, masterBuildings]);

  const recordSuccess = () => {
    playCorrect(settings.soundEnabled);
    setTaskSolved(true);
    setGeoMood('celebrating');
    setGeoMsg(currentTask.successMessage);

    const durationSec = Math.max(1, Math.round((Date.now() - taskStartRef.current) / 1000));
    onLogAttempt({
      timestamp: Date.now(),
      missionId: mission.id,
      topicId: mission.topicId,
      taskKind: currentTask.kind,
      correctOnFirstTry: wrongCount === 0,
      wrongAttempts: wrongCount,
      hintsUsed: hintsUsedInTask,
      durationSec,
    });
  };

  const recordMistake = (customHint?: string) => {
    playTryAgain(settings.soundEnabled);
    const nextWrong = wrongCount + 1;
    setWrongCount(nextWrong);
    setTotalWrongsInMission((c) => c + 1);
    setGeoMood('encouraging');

    // 4-stage adaptive escalation (never punishing!)
    const nextHintLevel = Math.min(3, Math.max(hintLevel, nextWrong));
    setHintLevel(nextHintLevel);

    if (customHint) {
      setGeoMsg(customHint);
    } else if (nextWrong === 1) {
      setGeoMsg(`Bir daha düşün! ${currentTask.hints.visual}`);
    } else if (nextWrong === 2) {
      setGeoMsg(`Gəl düsturu xatırlayaq: ${currentTask.hints.formula}`);
    } else {
      setGeoMsg(`İlk addımı birlikdə edək: ${currentTask.hints.firstStep}`);
    }
  };

  const requestManualHint = () => {
    playHint(settings.soundEnabled);
    const next = Math.min(3, hintLevel + 1);
    setHintLevel(next);
    setHintsUsedInTask((c) => c + 1);
    setGeoMood('explaining');
    if (next === 1) setGeoMsg(currentTask.hints.visual);
    else if (next === 2) setGeoMsg(`Düstur: ${currentTask.hints.formula}`);
    else setGeoMsg(`İlk addım: ${currentTask.hints.firstStep}`);
  };

  const handleCheckAnswer = () => {
    if (taskSolved) return;

    // 1. Multiple Choice
    if (currentTask.options) {
      if (!selectedOption) {
        setGeoMood('thinking');
        setGeoMsg('Əvvəlcə cavab variantlarından birini seç!');
        return;
      }
      const chosen = currentTask.options.find((o) => o.id === selectedOption);
      if (chosen?.isCorrect) {
        recordSuccess();
      } else {
        recordMistake();
      }
      return;
    }

    // 2. Numeric input (accepts both , and .)
    if (currentTask.correctNumeric !== undefined) {
      const res = isNumericAnswerCorrect(
        numericVal,
        currentTask.correctNumeric,
        currentTask.numericTolerance ?? 0.05
      );
      if (!res.valid) {
        setGeoMood('thinking');
        setGeoMsg('Zəhmət olmasa düzgün ədəd daxil et (məsələn: 24 və ya 12,5).');
        return;
      }
      if (res.correct) {
        recordSuccess();
      } else {
        // Check for specific math misconception so Geo gives pinpoint diagnostic guidance!
        const matchedMisconception = currentTask.commonMistakes?.find(
          (m) => Math.abs(res.parsed - m.value) <= (m.tolerance ?? 0.1)
        );
        recordMistake(matchedMisconception?.message);
      }
      return;
    }

    // 3. Match pairs
    if (currentTask.matchPairs) {
      const total = currentTask.matchPairs.length;
      if (Object.keys(matchedPairs).length < total) {
        setGeoMood('thinking');
        setGeoMsg('Bütün cütləri uyğunlaşdır, sonra yoxla!');
        return;
      }
      const allRight = currentTask.matchPairs.every((p) => matchedPairs[p.id] === p.id);
      if (allRight) {
        recordSuccess();
      } else {
        recordMistake('Bəzi cütlər qarışıb. Səhv olanları yenidən yoxlayaq!');
      }
      return;
    }

    // 4. Interactive Design task
    if (currentTask.designConfig && designStats) {
      if (designStats.isMatch) {
        recordSuccess();
      } else if (currentTask.designConfig.mode === 'master_city') {
        const msgs: string[] = [];
        if (!designStats.okVariety) msgs.push(`ən azı ${designStats.minCnt} fərqli fiqur növü seç`);
        if (!designStats.okArea) msgs.push(`ümumi sahəni ${designStats.minA}–${designStats.maxA} m² aralığında saxla`);
        if (!designStats.okBudget) msgs.push(`büdcə ${designStats.maxB} qızılı aşmamalıdır`);
        recordMistake(`Layihəni təkmilləşdirək: ${msgs.join(', ')}.`);
      } else {
        recordMistake(
          `Hazırkı sahə ${formatNum(designStats.area)} m²-dir, hədəf isə ${designStats.target} m² olmalıdır. Sürgüləri bir az dəyiş!`
        );
      }
    }
  };

  const handleNextStep = () => {
    playClick(settings.soundEnabled);
    if (taskIdx + 1 < tasks.length) {
      setTaskIdx((i) => i + 1);
      setUsingFallback(false);
      setGeoMood('happy');
      setGeoMsg('Növbəti tapşırığa keçək! Sən əla gedirsən.');
    } else {
      // Mission Completed!
      playMissionComplete(settings.soundEnabled);
      setMissionDone(true);
      const starsEarned = totalWrongsInMission === 0 ? 3 : totalWrongsInMission <= 2 ? 2 : 1;
      onCompleteMission(mission.id, starsEarned);
    }
  };

  const handleResetMissionNumbers = () => {
    playClick(settings.soundEnabled);
    wasCompletedAtStartRef.current = true; // Replaying after completion awards replay bonus
    setTasks(generateMissionTasks(mission.id, settings.difficulty));
    setTaskIdx(0);
    setUsingFallback(false);
    setMissionDone(false);
    setTotalWrongsInMission(0);
  };

  if (!currentTask) return null;

  const starsPreview = totalWrongsInMission === 0 ? 3 : totalWrongsInMission <= 2 ? 2 : 1;
  const goldEarnedPreview = wasCompletedAtStartRef.current
    ? Math.round(mission.goldReward * 0.35)
    : mission.goldReward;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/55 p-3 sm:p-5">
      <div className="relative flex flex-col w-full max-w-5xl max-h-[92vh] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 bg-sky-50">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700">
              <span>{mission.topicTitle}</span>
              <span aria-hidden="true">·</span>
              <span>
                Tapşırıq {taskIdx + 1} / {tasks.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentTask.kindLabel}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 truncate">
              {mission.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="rounded-xl p-2 text-slate-500 hover:bg-white hover:text-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-5">
          {missionDone ? (
            /* Mission Victory Summary Screen */
            <div className="max-w-lg mx-auto py-6 text-center space-y-5">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-100 text-amber-600">
                <Sparkles className="w-9 h-9" />
              </div>
              <div>
                <h3 className="text-2xl font-extrabold text-slate-900">
                  {mission.buildingName} inşa olunur!
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Bütün həndəsi hesablamaları uğurla tamamladın. İndi 3D şəhərdə kranın işini və yeni tikilini izlə!
                </p>
              </div>

              {/* Stars & Gold Earned */}
              <div className="flex items-center justify-center gap-6 py-3">
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-8 h-8 ${
                        s <= starsPreview ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-col items-center">
                  <div className="flex items-center gap-1.5 text-lg font-extrabold text-amber-600 font-math">
                    <Coins className="w-6 h-6 text-amber-500" />
                    +{goldEarnedPreview} qızıl
                  </div>
                  {wasCompletedAtStartRef.current && (
                    <span className="text-[11px] font-semibold text-slate-500">
                      Təkrar məşq bonusu
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm transition-colors"
                >
                  3D şəhərdə inşaatı izlə
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetMissionNumbers}
                  className="px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
                >
                  Yeni rəqəmlərlə təkrarla
                </button>
              </div>
            </div>
          ) : (
            /* Active Task Two-Zone Layout */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Zone: Interactive Blueprint or Master City Architect Board */}
              <div className="lg:col-span-6 space-y-4">
                {currentTask.designConfig?.mode === 'master_city' ? (
                  /* Mission 10 Chief Architect Open-Ended Builder */
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-900">Şəhər kvartalı layihən</h4>
                      <span className="font-math text-xs font-bold text-sky-700">
                        {masterBuildings.length} bina
                      </span>
                    </div>

                    {/* Add building preset buttons */}
                    <div className="flex flex-wrap gap-1.5">
                      {MASTER_PRESETS.map((preset) => (
                        <button
                          key={preset.shape}
                          type="button"
                          onClick={() => {
                            if (masterBuildings.length >= 6) return;
                            setMasterBuildings((prev) => [
                              ...prev,
                              { ...preset, uid: `b_${Date.now()}_${Math.random()}` },
                            ]);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-sky-400 text-xs font-semibold text-slate-700 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5 text-sky-600" />
                          {preset.name.split(' ')[0]}
                        </button>
                      ))}
                    </div>

                    {/* Active buildings list with live dimension sliders */}
                    <div className="space-y-2.5 max-h-[260px] overflow-y-auto custom-scroll pr-1">
                      {masterBuildings.map((b) => {
                        const bArea =
                          b.shape === 'rectangle'
                            ? rectangleArea(b.p1, b.p2)
                            : b.shape === 'square'
                            ? squareArea(b.p1)
                            : b.shape === 'triangle'
                            ? triangleArea(b.p1, b.p2)
                            : b.shape === 'circle'
                            ? circleArea(b.p1, PI_APPROX)
                            : rhombusAreaFromDiagonals(b.p1, b.p2);
                        const bPerim =
                          b.shape === 'rectangle'
                            ? rectanglePerimeter(b.p1, b.p2)
                            : b.shape === 'square'
                            ? squarePerimeter(b.p1)
                            : b.shape === 'triangle'
                            ? round2(b.p1 + 2 * Math.hypot(b.p1 / 2, b.p2))
                            : b.shape === 'circle'
                            ? circleCircumference(b.p1, PI_APPROX)
                            : rhombusPerimeterFromDiagonals(b.p1, b.p2);
                        const bCost = Math.round(bArea * MASTER_COST_PER_SQM[b.shape]);
                        const p1Label =
                          b.shape === 'circle'
                            ? 'Radius (r)'
                            : b.shape === 'rhombus'
                            ? 'Diaqonal d₁'
                            : b.shape === 'square'
                            ? 'Tərəf (a)'
                            : b.shape === 'triangle'
                            ? 'Oturacaq (a)'
                            : 'Uzunluq (a)';
                        const p2Label =
                          b.shape === 'triangle'
                            ? 'Hündürlük (h)'
                            : b.shape === 'rhombus'
                            ? 'Diaqonal d₂'
                            : 'En (b)';
                        return (
                          <div
                            key={b.uid}
                            className="rounded-xl bg-white border border-slate-200 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="text-xs font-bold text-slate-800">{b.name}</span>
                                <span className="ml-1.5 font-math text-[10px] font-semibold text-slate-400">
                                  ({formatNum(MASTER_COST_PER_SQM[b.shape])} q/m²)
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-math text-[11px] font-bold text-emerald-700">
                                  S={formatNum(bArea)} m² · P={formatNum(bPerim)} m · {bCost} q
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMasterBuildings((prev) => prev.filter((x) => x.uid !== b.uid))
                                  }
                                  aria-label="Binanı sil"
                                  className="p-1 text-slate-400 hover:text-rose-600"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <label className="space-y-1">
                                <div className="flex justify-between text-slate-600">
                                  <span>{p1Label}</span>
                                  <span className="font-math font-bold">
                                    {b.p1} m{b.shape === 'circle' ? ` (d=${b.p1 * 2})` : ''}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={b.shape === 'circle' ? 2 : 4}
                                  max={b.shape === 'circle' ? 6 : 14}
                                  value={b.p1}
                                  onChange={(e) => {
                                    const v = Number(e.target.value);
                                    setMasterBuildings((prev) =>
                                      prev.map((x) => (x.uid === b.uid ? { ...x, p1: v } : x))
                                    );
                                  }}
                                  className="w-full accent-sky-600"
                                />
                              </label>
                              {b.shape !== 'square' && b.shape !== 'circle' && (
                                <label className="space-y-1">
                                  <div className="flex justify-between text-slate-600">
                                    <span>{p2Label}</span>
                                    <span className="font-math font-bold">{b.p2} m</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={3}
                                    max={12}
                                    value={b.p2}
                                    onChange={(e) => {
                                      const v = Number(e.target.value);
                                      setMasterBuildings((prev) =>
                                        prev.map((x) => (x.uid === b.uid ? { ...x, p2: v } : x))
                                      );
                                    }}
                                    className="w-full accent-amber-600"
                                  />
                                </label>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Live Master Constraints Scorecard */}
                    {designStats && 'budget' in designStats && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 text-center">
                        <div
                          className={`rounded-lg p-2 ${
                            designStats.okArea ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
                          }`}
                        >
                          <div className="text-[11px]">Sahə ({designStats.minA}–{designStats.maxA})</div>
                          <div className="font-math text-sm font-bold">{formatNum(designStats.area)} m²</div>
                        </div>
                        <div className="rounded-lg p-2 bg-slate-100 text-slate-800">
                          <div className="text-[11px]">Ümumi perimetr</div>
                          <div className="font-math text-sm font-bold">{formatNum(designStats.perimeter ?? 0)} m</div>
                        </div>
                        <div
                          className={`rounded-lg p-2 ${
                            designStats.okBudget ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                          }`}
                        >
                          <div className="text-[11px]">Büdcə (≤{designStats.maxB})</div>
                          <div className="font-math text-sm font-bold">{designStats.budget} qızıl</div>
                        </div>
                        <div
                          className={`rounded-lg p-2 ${
                            designStats.okVariety ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
                          }`}
                        >
                          <div className="text-[11px]">Müxtəliflik (≥{designStats.minCnt})</div>
                          <div className="font-math text-sm font-bold">{designStats.uniqueCount} növ</div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <GeometryDiagram
                    spec={currentTask.diagram}
                    overrideParams={sliderValues}
                    showVisualHint={hintLevel >= 1}
                  />
                )}

                {/* Geo Companion Box */}
                <GeoAssistant
                  message={geoMsg}
                  mood={geoMood}
                  voiceEnabled={settings.voiceEnabled}
                  onToggleVoice={onToggleVoice}
                  compact
                />
              </div>

              {/* Right Zone: Prompt, Controls, Adaptive Hints */}
              <div className="lg:col-span-6 space-y-4">
                <div className="space-y-1.5">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {currentTask.prompt}
                  </h3>
                  {currentTask.contextNote && (
                    <p className="text-xs text-slate-500">{currentTask.contextNote}</p>
                  )}
                </div>

                {/* A. Multiple Choice Options */}
                {currentTask.options && (
                  <div className="grid grid-cols-1 gap-2.5">
                    {currentTask.options.map((opt) => {
                      const isSel = selectedOption === opt.id;
                      const showCorrect = taskSolved && opt.isCorrect;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={taskSolved}
                          onClick={() => {
                            playClick(settings.soundEnabled);
                            setSelectedOption(opt.id);
                          }}
                          className={`text-left px-4 py-3 rounded-xl border text-sm font-semibold transition-all ${
                            showCorrect
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                              : isSel
                              ? 'bg-sky-50 border-sky-500 text-sky-900 ring-2 ring-sky-200'
                              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* B. Numeric Input (accepts comma and dot decimals!) */}
                {currentTask.correctNumeric !== undefined && (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-600">
                      Cavabını daxil et (onluq üçün həm vergül, həm nöqtə qəbul edilir)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        disabled={taskSolved}
                        value={numericVal}
                        onChange={(e) => setNumericVal(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCheckAnswer();
                        }}
                        placeholder="Məsələn: 48 və ya 12,5"
                        className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-math text-base font-bold text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200 disabled:bg-slate-50"
                      />
                      {currentTask.numericUnit && (
                        <span className="font-math text-sm font-bold text-slate-600 px-3 py-3 rounded-xl bg-slate-100">
                          {currentTask.numericUnit}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* C. Interactive Sliders for Design Tasks (Mission 3 & Mission 8) */}
                {currentTask.diagram.interactiveSliders && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                    {currentTask.diagram.interactiveSliders.map((s) => (
                      <div key={s.key}>
                        <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                          <span>{s.label}</span>
                          <span className="font-math text-sky-700">
                            {sliderValues[s.key] ?? s.min} {s.unit}
                          </span>
                        </div>
                        <input
                          type="range"
                          disabled={taskSolved}
                          min={s.min}
                          max={s.max}
                          step={s.step}
                          value={sliderValues[s.key] ?? s.min}
                          onChange={(e) =>
                            setSliderValues((prev) => ({ ...prev, [s.key]: Number(e.target.value) }))
                          }
                          className="w-full accent-sky-600"
                        />
                      </div>
                    ))}
                    {designStats && 'formula' in designStats && (
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                        <span className="font-math font-bold text-slate-800">{designStats.formula}</span>
                        <span
                          className={`font-bold ${
                            designStats.isMatch ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          Hədəf: {designStats.target} m²
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* D. Match Pairs (Tap OR Drag-and-Drop!) */}
                {currentTask.matchPairs && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-500">
                      Soldan bir anlayış seç, sonra sağdan ona uyğun cavaba toxun (və ya üzərinə sürüklə).
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-2">
                        {currentTask.matchPairs.map((pair) => {
                          const isActive = activeLeftId === pair.id;
                          const isMatched = Boolean(matchedPairs[pair.id]);
                          return (
                            <button
                              key={pair.id}
                              type="button"
                              draggable={!taskSolved}
                              onDragStart={(e) => {
                                e.dataTransfer.setData('text/plain', pair.id);
                                setActiveLeftId(pair.id);
                              }}
                              onClick={() => !taskSolved && setActiveLeftId(pair.id)}
                              className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-bold transition-colors ${
                                isActive
                                  ? 'bg-sky-100 border-sky-500 text-sky-900'
                                  : isMatched
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                  : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                              }`}
                            >
                              {pair.left}
                              {isMatched && (
                                <span className="block text-[11px] font-medium text-emerald-700 mt-0.5">
                                  → {currentTask.matchPairs?.find((p) => p.id === matchedPairs[pair.id])?.right}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <div className="space-y-2">
                        {shuffledRight.map((pair) => {
                          const alreadyUsed = Object.values(matchedPairs).includes(pair.id);
                          return (
                            <button
                              key={pair.id}
                              type="button"
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => {
                                e.preventDefault();
                                const leftId = e.dataTransfer.getData('text/plain') || activeLeftId;
                                if (leftId && !taskSolved) {
                                  setMatchedPairs((prev) => {
                                    const next: Record<string, string> = {};
                                    for (const [k, v] of Object.entries(prev)) {
                                      if (v !== pair.id) next[k] = v;
                                    }
                                    next[leftId] = pair.id;
                                    return next;
                                  });
                                  setActiveLeftId(null);
                                }
                              }}
                              onClick={() => {
                                if (activeLeftId && !taskSolved) {
                                  setMatchedPairs((prev) => {
                                    const next: Record<string, string> = {};
                                    for (const [k, v] of Object.entries(prev)) {
                                      if (v !== pair.id) next[k] = v;
                                    }
                                    next[activeLeftId] = pair.id;
                                    return next;
                                  });
                                  setActiveLeftId(null);
                                }
                              }}
                              className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                                alreadyUsed
                                  ? 'bg-slate-100 border-slate-300 text-slate-500'
                                  : activeLeftId
                                  ? 'bg-amber-50 border-amber-300 text-slate-900 hover:bg-amber-100'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              {pair.right}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Adaptive Progressive Hints Accordion */}
                {hintLevel > 0 && !taskSolved && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-2 text-xs text-amber-950">
                    <div className="font-bold text-amber-900">İpucu lövhəsi (Addım {hintLevel}/3)</div>
                    {hintLevel >= 1 && <p>• Vizual ipucu: {currentTask.hints.visual}</p>}
                    {hintLevel >= 2 && (
                      <p className="font-math font-semibold">• Düstur: {currentTask.hints.formula}</p>
                    )}
                    {hintLevel >= 3 && <p>• İlk addım: {currentTask.hints.firstStep}</p>}
                    {hintLevel >= 2 && currentTask.hints.workedExample && (
                      <p className="rounded-lg bg-white/80 border border-amber-200 px-2.5 py-1.5 font-math text-[11px] text-amber-950">
                        {currentTask.hints.workedExample}
                      </p>
                    )}

                    {/* Stage 4: Offer simpler parallel task after 2+ wrong attempts for weaker students */}
                    {wrongCount >= 2 && baseTask.simplerFallback && !usingFallback && (
                      <button
                        type="button"
                        onClick={() => {
                          setUsingFallback(true);
                          setGeoMood('happy');
                          setGeoMsg('Gəl əvvəlcə daha sadə rəqəmlərlə məşq edək — mütləq bacaracaqsan!');
                        }}
                        className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold transition-colors"
                      >
                        Daha sadə oxşar tapşırıqla məşq et
                      </button>
                    )}
                  </div>
                )}

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  {!taskSolved ? (
                    <>
                      <button
                        type="button"
                        onClick={requestManualHint}
                        disabled={hintLevel >= 3}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-45 transition-colors"
                      >
                        <HelpCircle className="w-4 h-4 text-amber-600" />
                        İpucu al ({hintLevel}/3)
                      </button>
                      <button
                        type="button"
                        onClick={handleCheckAnswer}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold shadow-sm transition-colors"
                      >
                        Cavabı yoxla
                      </button>
                    </>
                  ) : (
                    <div className="flex w-full items-center justify-between gap-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
                      <div className="flex items-center gap-2 text-emerald-800 text-sm font-bold">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>Doğrudur!</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleNextStep}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors"
                      >
                        {taskIdx + 1 < tasks.length ? 'Növbəti tapşırıq' : 'Tikintiyə başla'}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
