import React from 'react';
import { Award, Compass, Crown, Grid, Lock, Ruler, Shapes } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/catalog';
import { AchievementDef, GameState } from '../types';

interface AchievementsViewProps {
  state: GameState;
}

function renderIcon(iconName: AchievementDef['iconName']) {
  const cls = 'w-6 h-6';
  switch (iconName) {
    case 'compass':
      return <Compass className={cls} />;
    case 'shapes':
      return <Shapes className={cls} />;
    case 'ruler':
      return <Ruler className={cls} />;
    case 'grid':
      return <Grid className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
  }
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({ state }) => {
  const unlockedCount = Object.keys(state.unlockedAchievements).length;
  const completedCount = state.completedMissions.length;

  const rankTitle =
    completedCount >= 10
      ? 'Şəhərin Baş Memarı'
      : completedCount >= 7
      ? 'Həndəsə Mühəndisi'
      : completedCount >= 4
      ? 'Usta Layihəçi'
      : completedCount >= 1
      ? 'Gənc Memar'
      : 'Memarlıq Namizədi';

  return (
    <div className="h-full overflow-y-auto custom-scroll bg-slate-50 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-sky-700">Memarlıq titulları və mükafatlar</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Nailiyyətlərim
            </h2>
          </div>
          <div className="text-sm font-semibold text-slate-700">
            Rütbən: <span className="font-extrabold text-sky-700">{rankTitle}</span> ·{' '}
            <span className="font-math">{unlockedCount} / {ACHIEVEMENTS.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ACHIEVEMENTS.map((ach) => {
            const unlockedAt = state.unlockedAchievements[ach.id];
            const isUnlocked = Boolean(unlockedAt);

            return (
              <div
                key={ach.id}
                className={`rounded-2xl border p-5 flex items-start gap-4 transition-colors ${
                  isUnlocked
                    ? 'bg-white border-amber-300 shadow-sm'
                    : 'bg-slate-100/70 border-slate-200 opacity-85'
                }`}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: isUnlocked ? `${ach.accentColor}1A` : '#e2e8f0',
                    color: isUnlocked ? ach.accentColor : '#64748b',
                  }}
                >
                  {isUnlocked ? renderIcon(ach.iconName) : <Lock className="w-5 h-5" />}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">{ach.title}</h3>
                    <span
                      className={`text-xs font-bold ${
                        isUnlocked ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {isUnlocked ? 'Qazanılıb' : 'Kilidli'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{ach.description}</p>
                  <div className="pt-1 text-[11px] font-medium text-slate-500">
                    Şərt: {ach.requirementText}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
