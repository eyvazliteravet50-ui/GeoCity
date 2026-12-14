import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Eye,
  FlaskConical,
  GraduationCap,
  Map,
  Menu,
  Move,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  ShoppingBag,
  Star,
  Target,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ACHIEVEMENTS, MISSION_DEFINITIONS, SHOP_ITEMS } from './data/catalog';
import {
  ActiveSection,
  AppSettings,
  GameState,
  MissionDefinition,
  PlacedItem,
  ShopItem,
  TaskAttemptLog,
} from './types';
import {
  clearGameState,
  createDefaultGameState,
  evaluateAchievements,
  loadGameState,
  saveGameState,
} from './utils/storage';
import { playBuildPop, playClick, playCoin } from './utils/soundEngine';
import { CityScene3D } from './three/CityScene3D';
import { GeometryLab } from './components/GeometryLab';
import { MissionsView } from './components/MissionsView';
import { EncyclopediaView } from './components/EncyclopediaView';
import { ShopView } from './components/ShopView';
import { AchievementsView } from './components/AchievementsView';
import { TeacherPanel } from './components/TeacherPanel';
import { SettingsView } from './components/SettingsView';
import { MissionModal } from './components/MissionModal';
import { GeoAssistant } from './components/GeoAssistant';
import { ConfettiBurst } from './components/ConfettiBurst';

export default function App() {
  const [state, setState] = useState<GameState>(() => loadGameState());
  const [activeSection, setActiveSection] = useState<ActiveSection>(() =>
    loadGameState().hasStarted ? 'city' : 'welcome'
  );
  const [activeMission, setActiveMission] = useState<MissionDefinition | null>(null);
  const [buildingMissionId, setBuildingMissionId] = useState<number | null>(null);
  const [placingItem, setPlacingItem] = useState<ShopItem | null>(null);
  const [placingRotation, setPlacingRotation] = useState(0);
  const [selectedPlacedItem, setSelectedPlacedItem] = useState<PlacedItem | null>(null);
  const [inspectedMission, setInspectedMission] = useState<MissionDefinition | null>(null);
  const [confettiActive, setConfettiActive] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [showGeoBanner, setShowGeoBanner] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [cameraCmd, setCameraCmd] = useState<{
    type: 'reset' | 'zoomIn' | 'zoomOut' | 'rotateLeft' | 'rotateRight' | 'focus';
    target?: [number, number];
    seq: number;
  } | null>(null);

  // Persist to localStorage on every state update
  useEffect(() => {
    saveGameState(state);
  }, [state]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 4200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  const triggerConfetti = useCallback(() => {
    setConfettiActive(true);
    window.setTimeout(() => setConfettiActive(false), 2600);
  }, []);

  const nextMission =
    MISSION_DEFINITIONS.find((m) => !state.completedMissions.includes(m.id)) ??
    MISSION_DEFINITIONS[MISSION_DEFINITIONS.length - 1];

  const handleStartGame = () => {
    playClick(state.settings.soundEnabled);
    setState((prev) => ({ ...prev, hasStarted: true }));
    setActiveSection('city');
    setShowGeoBanner(true);
  };

  // Keyboard shortcut 'R' to rotate while placing an item, 'Escape' to cancel
  useEffect(() => {
    if (!placingItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        setPlacingRotation((prev) => (prev + Math.PI / 2) % (Math.PI * 2));
      } else if (e.key === 'Escape') {
        setPlacingItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [placingItem]);

  const handlePlayNextMission = () => {
    playClick(state.settings.soundEnabled);
    setState((prev) => ({ ...prev, hasStarted: true }));
    setActiveSection('city');
    setPlacingItem(null);
    setSelectedPlacedItem(null);
    setInspectedMission(null);
    setActiveMission(nextMission);
  };

  const handleSelectMissionPlot = useCallback(
    (missionId: number) => {
      const def = MISSION_DEFINITIONS.find((m) => m.id === missionId);
      if (!def) return;
      playClick(state.settings.soundEnabled);
      setSelectedPlacedItem(null);
      if (state.completedMissions.includes(missionId)) {
        setInspectedMission(def);
      } else {
        setInspectedMission(null);
        setActiveMission(def);
      }
    },
    [state.completedMissions, state.settings.soundEnabled]
  );

  const handleLogAttempt = useCallback((log: TaskAttemptLog) => {
    setState((prev) => {
      const prevTopic = prev.topicStats[log.topicId];
      const updatedTopic = {
        ...prevTopic,
        attempts: prevTopic.attempts + 1 + log.wrongAttempts,
        correct: prevTopic.correct + 1,
        wrong: prevTopic.wrong + log.wrongAttempts,
        firstTryCorrect: prevTopic.firstTryCorrect + (log.correctOnFirstTry ? 1 : 0),
        firstTryTotal: prevTopic.firstTryTotal + 1,
        hintsUsed: prevTopic.hintsUsed + log.hintsUsed,
        timeSpentSec: prevTopic.timeSpentSec + log.durationSec,
      };
      return {
        ...prev,
        topicStats: {
          ...prev.topicStats,
          [log.topicId]: updatedTopic,
        },
        attemptLogs: [...prev.attemptLogs.slice(-99), log],
      };
    });
  }, []);

  const handleCompleteMission = useCallback(
    (missionId: number, starsEarned: number) => {
      const def = MISSION_DEFINITIONS.find((m) => m.id === missionId);
      if (!def) return;
      triggerConfetti();

      setState((prev) => {
        const alreadyDone = prev.completedMissions.includes(missionId);
        const completedMissions = alreadyDone
          ? prev.completedMissions
          : [...prev.completedMissions, missionId];
        const prevStars = prev.missionStars[missionId] || 0;
        const bestStars = Math.max(prevStars, starsEarned);
        const starDelta = bestStars - prevStars;
        const goldAdd = alreadyDone ? Math.round(def.goldReward * 0.35) : def.goldReward;

        const nextState: GameState = {
          ...prev,
          hasStarted: true,
          gold: prev.gold + goldAdd,
          stars: prev.stars + starDelta,
          completedMissions,
          missionStars: {
            ...prev.missionStars,
            [missionId]: bestStars,
          },
        };

        const { unlocked, newlyUnlocked } = evaluateAchievements(nextState);
        if (newlyUnlocked.length > 0) {
          const achTitle = ACHIEVEMENTS.find((a) => a.id === newlyUnlocked[0])?.title;
          if (achTitle) {
            window.setTimeout(() => showToast(`Yeni nailiyyət qazandın: ${achTitle}!`), 900);
          }
        }
        return { ...nextState, unlockedAchievements: unlocked };
      });

      // Trigger staged 3D crane construction animation once user closes modal
      setBuildingMissionId(missionId);
    },
    [showToast, triggerConfetti]
  );

  const handleBuyShopItem = (item: ShopItem) => {
    if (state.gold < item.price) return;
    playCoin(state.settings.soundEnabled);
    setState((prev) => {
      if (prev.gold < item.price) return prev;
      return {
        ...prev,
        gold: prev.gold - item.price,
        inventory: {
          ...prev.inventory,
          [item.id]: (prev.inventory[item.id] || 0) + 1,
        },
      };
    });
  };

  const handleStartPlacingItem = (item: ShopItem) => {
    playClick(state.settings.soundEnabled);
    setSelectedPlacedItem(null);
    setInspectedMission(null);
    setPlacingRotation(0);
    setPlacingItem(item);
    setActiveSection('city');
    showToast(`“${item.name}” yerləşdirmək üçün şəhərdə yaşıl boş sahəyə toxun!`);
  };

  const handlePlaceShopItem = useCallback(
    (x: number, z: number) => {
      if (!placingItem) return;
      const itemToPlace = placingItem;
      const rot = placingRotation;
      const currentOwned = state.inventory[itemToPlace.id] || 0;
      if (currentOwned <= 0) {
        setPlacingItem(null);
        return;
      }

      playBuildPop(state.settings.soundEnabled);
      setState((prev) => {
        const ownedCount = prev.inventory[itemToPlace.id] || 0;
        if (ownedCount <= 0) return prev;
        const remaining = ownedCount - 1;
        const nextInv = { ...prev.inventory, [itemToPlace.id]: remaining };
        const placedItems = [
          ...prev.placedItems,
          {
            instanceId: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            shopItemId: itemToPlace.id,
            category: itemToPlace.category,
            x,
            z,
            rotation: rot,
            placedAt: Date.now(),
          },
        ];

        const nextState: GameState = {
          ...prev,
          inventory: nextInv,
          placedItems,
        };
        const { unlocked, newlyUnlocked } = evaluateAchievements(nextState);
        if (newlyUnlocked.length > 0) {
          const achTitle = ACHIEVEMENTS.find((a) => a.id === newlyUnlocked[0])?.title;
          if (achTitle) {
            window.setTimeout(() => showToast(`Yeni nailiyyət: ${achTitle}!`), 300);
          }
        }
        return { ...nextState, unlockedAchievements: unlocked };
      });

      showToast(`“${itemToPlace.name}” şəhərə yerləşdirildi!`);

      // Keep placing if user still owns more of the same item, else exit placement mode
      if (currentOwned <= 1) {
        setPlacingItem(null);
      }
    },
    [placingItem, placingRotation, showToast, state.inventory, state.settings.soundEnabled]
  );

  const handleRotateSelectedPlaced = () => {
    if (!selectedPlacedItem) return;
    playClick(state.settings.soundEnabled);
    const nextRot = (selectedPlacedItem.rotation + Math.PI / 2) % (Math.PI * 2);
    setState((prev) => ({
      ...prev,
      placedItems: prev.placedItems.map((p) =>
        p.instanceId === selectedPlacedItem.instanceId ? { ...p, rotation: nextRot } : p
      ),
    }));
    setSelectedPlacedItem((prev) => (prev ? { ...prev, rotation: nextRot } : null));
  };

  const handleMoveSelectedPlaced = () => {
    if (!selectedPlacedItem) return;
    const shopDef = SHOP_ITEMS.find((s) => s.id === selectedPlacedItem.shopItemId);
    if (!shopDef) return;
    playClick(state.settings.soundEnabled);
    const targetId = selectedPlacedItem.instanceId;
    const targetRot = selectedPlacedItem.rotation;
    setState((prev) => ({
      ...prev,
      placedItems: prev.placedItems.filter((p) => p.instanceId !== targetId),
      inventory: {
        ...prev.inventory,
        [shopDef.id]: (prev.inventory[shopDef.id] || 0) + 1,
      },
    }));
    setSelectedPlacedItem(null);
    setPlacingRotation(targetRot);
    setPlacingItem(shopDef);
    showToast(`“${shopDef.name}” üçün yeni yaşıl sahə seç!`);
  };

  const handleReturnSelectedToInventory = () => {
    if (!selectedPlacedItem) return;
    const shopDef = SHOP_ITEMS.find((s) => s.id === selectedPlacedItem.shopItemId);
    playClick(state.settings.soundEnabled);
    const targetId = selectedPlacedItem.instanceId;
    const itemId = selectedPlacedItem.shopItemId;
    setState((prev) => ({
      ...prev,
      placedItems: prev.placedItems.filter((p) => p.instanceId !== targetId),
      inventory: {
        ...prev.inventory,
        [itemId]: (prev.inventory[itemId] || 0) + 1,
      },
    }));
    setSelectedPlacedItem(null);
    showToast(`“${shopDef?.name ?? 'Tikili'}” anbara qaytarıldı.`);
  };

  const handleLabInteract = useCallback(() => {
    setState((prev) => {
      const nextState = { ...prev, labInteractionsCount: prev.labInteractionsCount + 1 };
      const { unlocked, newlyUnlocked } = evaluateAchievements(nextState);
      if (newlyUnlocked.length > 0) {
        const achTitle = ACHIEVEMENTS.find((a) => a.id === newlyUnlocked[0])?.title;
        if (achTitle) {
          window.setTimeout(() => showToast(`Yeni nailiyyət qazandın: ${achTitle}!`), 200);
        }
      }
      return { ...nextState, unlockedAchievements: unlocked };
    });
  }, [showToast]);

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleResetProgress = () => {
    clearGameState();
    const fresh = createDefaultGameState();
    setState(fresh);
    setActiveMission(null);
    setPlacingItem(null);
    setSelectedPlacedItem(null);
    setInspectedMission(null);
    setBuildingMissionId(null);
    setActiveSection('welcome');
    showToast('Oyun sıfırlandı. Yeni şəhər qurmağa hazırsan!');
  };

  const sendCameraCmd = (
    type: 'reset' | 'zoomIn' | 'zoomOut' | 'rotateLeft' | 'rotateRight' | 'focus',
    target?: [number, number]
  ) => {
    playClick(state.settings.soundEnabled);
    setCameraCmd({ type, target, seq: Date.now() });
  };

  const navItems: { id: ActiveSection; label: string; icon: React.ReactNode }[] = [
    { id: 'city', label: 'Şəhərim', icon: <Map className="w-4 h-4" /> },
    { id: 'missions', label: 'Missiyalar', icon: <Target className="w-4 h-4" /> },
    { id: 'lab', label: 'Laboratoriya', icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'encyclopedia', label: 'Ensiklopediya', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'shop', label: 'Mağaza', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'achievements', label: 'Nailiyyətlər', icon: <Award className="w-4 h-4" /> },
    { id: 'teacher', label: 'Müəllim paneli', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'settings', label: 'Parametrlər', icon: <Settings className="w-4 h-4" /> },
  ];

  const isCityVisible = activeSection === 'city' || activeSection === 'welcome';

  return (
    <div
      className={`relative flex flex-col w-screen h-screen overflow-hidden bg-sky-100 ${
        !state.settings.animationsEnabled ? 'reduced-motion' : ''
      }`}
    >
      {/* Top Bar: Clean 3-Zone Architecture (Brand · Navigation · Primary Action) */}
      <header className="relative z-30 flex items-center justify-between gap-4 px-4 sm:px-6 h-14 bg-white border-b border-slate-200 shrink-0">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            playClick(state.settings.soundEnabled);
            setActiveSection('city');
          }}
          className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2"
        >
          <Compass className="w-5 h-5 text-sky-600 shrink-0" />
          <span>Həndəsə şəhəri</span>
        </button>

        {/* Zone 2: Primary Single-Line Nav Links (Desktop) */}
        <nav className="hidden xl:flex items-center gap-5 text-sm font-semibold text-slate-600">
          {navItems.slice(0, 5).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playClick(state.settings.soundEnabled);
                setPlacingItem(null);
                setSelectedPlacedItem(null);
                setInspectedMission(null);
                setActiveSection(item.id);
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeSection === item.id
                  ? 'border-sky-600 text-sky-700'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
          {navItems.slice(5).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playClick(state.settings.soundEnabled);
                setPlacingItem(null);
                setSelectedPlacedItem(null);
                setInspectedMission(null);
                setActiveSection(item.id);
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeSection === item.id
                  ? 'border-sky-600 text-sky-700'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:flex items-center gap-3 text-xs font-math font-bold text-slate-700 mr-1">
            <span className="inline-flex items-center gap-1 text-amber-700">
              <Coins className="w-4 h-4 text-amber-500" />
              {state.gold}
            </span>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className="inline-flex items-center gap-1 text-sky-800">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              {state.stars}
            </span>
          </div>

          <button
            type="button"
            onClick={handlePlayNextMission}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Oyuna başla</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menyunu aç"
            className="xl:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Responsive Menu Drawer for Tablets / Phones / Interactive Boards */}
      {mobileMenuOpen && (
        <div className="xl:hidden fixed inset-x-0 top-14 z-40 bg-white border-b border-slate-200 shadow-lg p-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-3xl mx-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playClick(state.settings.soundEnabled);
                  setPlacingItem(null);
                  setSelectedPlacedItem(null);
                  setInspectedMission(null);
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  activeSection === item.id
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Stage */}
      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        {/* Persistent Live 3D City World (never unmounted when switching tabs, hidden cleanly when off-stage) */}
        <div className={`absolute inset-0 ${isCityVisible ? 'block' : 'hidden'}`}>
          <CityScene3D
            completedMissions={state.completedMissions}
            placedItems={state.placedItems}
            buildingMissionId={activeMission ? null : buildingMissionId}
            placingItem={placingItem}
            placingRotation={placingRotation}
            selectedPlacedId={selectedPlacedItem?.instanceId ?? null}
            lowGraphics={state.settings.lowGraphics}
            animationsEnabled={state.settings.animationsEnabled}
            cameraCommand={cameraCmd}
            onSelectMissionPlot={handleSelectMissionPlot}
            onSelectPlacedItem={(item) => {
              setSelectedPlacedItem(item);
              if (item) {
                setInspectedMission(null);
                playClick(state.settings.soundEnabled);
              }
            }}
            onPlaceShopItem={handlePlaceShopItem}
            onConstructionFinished={() => {
              setBuildingMissionId(null);
              showToast('Tikinti tamamlandı! Şəhərin daha da gözəlləşdi.');
            }}
          />

          {/* Welcome Mayor Greeting Overlay over Live Animated 3D Green Landscape */}
          {activeSection === 'welcome' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/35 p-4">
              <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-sky-700">
                    7–8-ci sinif Riyaziyyat · Müstəvi fiqurlar · 3D Şəhər Qurma
                  </p>
                  <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                    Həndəsə şəhəri – Gənc memar
                  </h1>
                </div>

                {/* Mayor's Exact Welcome Speech */}
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 sm:p-5 space-y-2">
                  <div className="text-xs font-bold text-amber-800">Şəhərin meri səni salamlayır</div>
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed font-medium">
                    “Xoş gəlmisən, gənc memar! Yeni şəhərimizi qurmaq üçün sənin riyazi biliklərinə ehtiyacımız var. Həndəsi fiqurları öyrən, məsələləri həll et və xəyalındakı şəhəri yarat!”
                  </p>
                </div>

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleStartGame}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold shadow-sm transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    Şəhərə daxil ol
                  </button>
                  <button
                    type="button"
                    onClick={handlePlayNextMission}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold transition-colors"
                  >
                    <Target className="w-4 h-4" />
                    Missiya 1-ə başla
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setState((p) => ({ ...p, hasStarted: true }));
                      setActiveSection('lab');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
                  >
                    <FlaskConical className="w-4 h-4 text-sky-600" />
                    Həndəsə laboratoriyası
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* City HUD Overlays (Zero center viewport occlusion; solid surfaces over WebGL) */}
          {activeSection === 'city' && (
            <>
              {/* Minimal Top-Left City Summary */}
              <div className="absolute top-3 left-3 z-10 rounded-xl bg-white/95 border border-slate-200 shadow-sm px-3.5 py-2 flex items-center gap-3 text-xs text-slate-700">
                <span className="font-bold text-slate-900">
                  Şəhərim ({state.completedMissions.length}/10 bina)
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="hidden sm:inline text-slate-500">
                  İnşa etmək və ya idarə etmək üçün sahəyə və tikiliyə toxun
                </span>
              </div>

              {/* Optional Collapsible Geo City Companion */}
              {showGeoBanner && !placingItem && (
                <div className="absolute top-14 left-3 z-10 w-[min(360px,calc(100vw-24px))]">
                  <div className="relative">
                    <GeoAssistant
                      message={
                        state.completedMissions.length === 0
                          ? 'Gəl başlayaq! Xəritədə 1 nömrəli sahəyə toxun və ya aşağıdakı “Növbəti missiya” düyməsini bas.'
                          : state.completedMissions.length >= 10
                          ? 'Möhtəşəmsən, Baş Memar! Bütün 10 missiyanı tamamladın. İndi mağazadan yeni obyektlərlə şəhərini bəzə!'
                          : `Əla gedirsən! Növbəti hədəfimiz: ${nextMission.title} (${nextMission.topicTitle}).`
                      }
                      mood={state.completedMissions.length >= 10 ? 'celebrating' : 'happy'}
                      voiceEnabled={state.settings.voiceEnabled}
                      onToggleVoice={() =>
                        handleUpdateSettings({ voiceEnabled: !state.settings.voiceEnabled })
                      }
                      compact
                    />
                    <button
                      type="button"
                      onClick={() => setShowGeoBanner(false)}
                      aria-label="Geo bildirişini bağla"
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white border border-slate-200 shadow flex items-center justify-center text-slate-500 hover:text-slate-900"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Active Placement Mode Banner */}
              {placingItem && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2.5 rounded-xl bg-emerald-600 text-white px-4 py-2.5 shadow-lg text-xs sm:text-sm font-bold max-w-[94vw]">
                  <span>
                    Yerləşdirilir: {placingItem.name} — yaşıl boş sahəyə toxun
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playClick(state.settings.soundEnabled);
                      setPlacingRotation((r) => (r + Math.PI / 2) % (Math.PI * 2));
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold whitespace-nowrap"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Döndər 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlacingItem(null)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900/30 hover:bg-slate-900/45 text-white text-xs font-bold whitespace-nowrap"
                  >
                    Ləğv et
                  </button>
                </div>
              )}

              {/* Compact 3D Selected Shop Building Inspector (Top-Right, Zero Center Occlusion) */}
              {selectedPlacedItem && !placingItem && (
                <div className="absolute top-3 right-3 z-20 w-[min(300px,calc(100vw-24px))] rounded-2xl bg-white/95 border border-slate-200 shadow-lg p-3.5 space-y-3">
                  {(() => {
                    const def = SHOP_ITEMS.find((s) => s.id === selectedPlacedItem.shopItemId);
                    return (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-bold text-amber-600">
                              Seçilmiş tikili
                            </div>
                            <div className="text-sm font-extrabold text-slate-900">
                              {def?.name ?? 'Şəhər obyekti'}
                            </div>
                            {def?.description && (
                              <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                {def.description}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedPlacedItem(null)}
                            aria-label="Seçimi bağla"
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={handleRotateSelectedPlaced}
                            className="flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-bold transition-colors"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>Döndər</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleMoveSelectedPlaced}
                            className="flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold transition-colors"
                          >
                            <Move className="w-3.5 h-3.5" />
                            <span>Yerini dəyiş</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleReturnSelectedToInventory}
                            className="flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold transition-colors"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            <span>Anbara</span>
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              {/* Compact 3D Completed Mission Building Inspector (Top-Right) */}
              {inspectedMission && !placingItem && !selectedPlacedItem && (
                <div className="absolute top-3 right-3 z-20 w-[min(310px,calc(100vw-24px))] rounded-2xl bg-white/95 border border-slate-200 shadow-lg p-3.5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold text-sky-600">
                        Missiya {inspectedMission.id} · {inspectedMission.topicTitle}
                      </div>
                      <div className="text-sm font-extrabold text-slate-900">
                        {inspectedMission.buildingName}
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= (state.missionStars[inspectedMission.id] || 0)
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                        <span className="text-[11px] font-semibold text-slate-500 ml-1">
                          İnşa edilib
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedMission(null)}
                      aria-label="Məlumatı bağla"
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => sendCameraCmd('focus', inspectedMission.plotPosition)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Yaxından bax
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = inspectedMission;
                        setInspectedMission(null);
                        setActiveMission(target);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Yenidən oyna
                    </button>
                  </div>
                </div>
              )}

              {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion!) */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
                <button
                  type="button"
                  onClick={() => setDockExpanded((v) => !v)}
                  className="mb-1.5 inline-flex items-center gap-1 rounded-lg bg-white/95 border border-slate-200 px-3 py-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 shadow-sm"
                >
                  {dockExpanded ? (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      Paneli gizlət
                    </>
                  ) : (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      İdarəetmə paneli
                    </>
                  )}
                </button>

                {dockExpanded && (
                  <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-white/95 border border-slate-200 shadow-lg px-3 py-2">
                    {/* Camera Zoom & Rotate Controls */}
                    <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
                      <button
                        type="button"
                        onClick={() => sendCameraCmd('zoomIn')}
                        title="Yaxınlaşdır"
                        className="p-2 rounded-xl hover:bg-slate-100 text-slate-700"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => sendCameraCmd('zoomOut')}
                        title="Uzaqlaşdır"
                        className="p-2 rounded-xl hover:bg-slate-100 text-slate-700"
                      >
                        <ZoomOut className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => sendCameraCmd('rotateLeft')}
                        title="Sola döndər"
                        className="p-2 rounded-xl hover:bg-slate-100 text-slate-700"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => sendCameraCmd('rotateRight')}
                        title="Sağa döndər"
                        className="p-2 rounded-xl hover:bg-slate-100 text-slate-700"
                      >
                        <RotateCw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => sendCameraCmd('reset')}
                        className="px-2.5 py-1.5 rounded-xl hover:bg-slate-100 text-xs font-semibold text-slate-700 whitespace-nowrap"
                      >
                        İzometrik
                      </button>
                    </div>

                    {/* Direct Action Buttons */}
                    <button
                      type="button"
                      onClick={handlePlayNextMission}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold whitespace-nowrap transition-colors"
                    >
                      <Target className="w-3.5 h-3.5" />
                      {state.completedMissions.length < 10
                        ? `Növbəti: Missiya ${nextMission.id}`
                        : 'Baş memar sınağı'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSection('shop')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold whitespace-nowrap transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-amber-600" />
                      Mağaza
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowGeoBanner((v) => !v)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap transition-colors"
                    >
                      Geo köməkçi
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Non-3D Dedicated Full-Height Workspace Sections */}
        {activeSection === 'lab' && (
          <GeometryLab
            onInteract={handleLabInteract}
            animationsEnabled={state.settings.animationsEnabled}
          />
        )}

        {activeSection === 'missions' && (
          <MissionsView
            completedMissions={state.completedMissions}
            missionStars={state.missionStars}
            onStartMission={(m) => {
              playClick(state.settings.soundEnabled);
              setActiveMission(m);
            }}
            onFocusMissionInCity={(m) => {
              setActiveSection('city');
              sendCameraCmd('focus', m.plotPosition);
            }}
          />
        )}

        {activeSection === 'encyclopedia' && (
          <EncyclopediaView onOpenLab={() => setActiveSection('lab')} />
        )}

        {activeSection === 'shop' && (
          <ShopView
            gold={state.gold}
            inventory={state.inventory}
            onBuyItem={handleBuyShopItem}
            onStartPlacingItem={handleStartPlacingItem}
          />
        )}

        {activeSection === 'achievements' && <AchievementsView state={state} />}

        {activeSection === 'teacher' && <TeacherPanel state={state} />}

        {activeSection === 'settings' && (
          <SettingsView
            settings={state.settings}
            onUpdateSettings={handleUpdateSettings}
            onResetProgress={handleResetProgress}
          />
        )}
      </main>

      {/* Active Mission Challenge Modal */}
      {activeMission && (
        <MissionModal
          mission={activeMission}
          settings={state.settings}
          isAlreadyCompleted={state.completedMissions.includes(activeMission.id)}
          onClose={() => {
            setActiveMission(null);
            if (buildingMissionId !== null) {
              setActiveSection('city');
            }
          }}
          onLogAttempt={handleLogAttempt}
          onCompleteMission={handleCompleteMission}
          onToggleVoice={() =>
            handleUpdateSettings({ voiceEnabled: !state.settings.voiceEnabled })
          }
        />
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-16 right-4 z-50 max-w-sm rounded-xl bg-slate-900 text-white px-4 py-3 text-xs sm:text-sm font-semibold shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Star & Confetti Celebration Layer */}
      <ConfettiBurst active={confettiActive} animationsEnabled={state.settings.animationsEnabled} />
    </div>
  );
}
