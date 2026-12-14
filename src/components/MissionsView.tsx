import React from 'react';
import { CheckCircle2, Coins, MapPin, Play, Star } from 'lucide-react';
import { MISSION_DEFINITIONS } from '../data/catalog';
import { MissionDefinition } from '../types';

interface MissionsViewProps {
  completedMissions: number[];
  missionStars: Record<number, number>;
  onStartMission: (mission: MissionDefinition) => void;
  onFocusMissionInCity: (mission: MissionDefinition) => void;
}

export const MissionsView: React.FC<MissionsViewProps> = ({
  completedMissions,
  missionStars,
  onStartMission,
  onFocusMissionInCity,
}) => {
  const nextMissionId =
    MISSION_DEFINITIONS.find((m) => !completedMissions.includes(m.id))?.id ?? 10;

  return (
    <div className="h-full overflow-y-auto custom-scroll bg-slate-50 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-sky-700">10 mərhələli memarlıq macərası</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Missiyalar</h2>
          </div>
          <div className="text-sm font-semibold text-slate-600 font-math">
            Tamamlanıb: {completedMissions.length} / {MISSION_DEFINITIONS.length}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MISSION_DEFINITIONS.map((m) => {
            const isDone = completedMissions.includes(m.id);
            const isRecommended = m.id === nextMissionId && !isDone;
            const stars = missionStars[m.id] || 0;

            return (
              <div
                key={m.id}
                className={`rounded-2xl bg-white p-5 border transition-shadow hover:shadow-md flex flex-col justify-between gap-4 ${
                  isRecommended ? 'border-sky-400 ring-2 ring-sky-100' : 'border-slate-200'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sky-700">{m.topicTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-math inline-flex items-center gap-1 text-amber-700 font-semibold">
                        <Coins className="w-3.5 h-3.5 text-amber-500" />
                        +{m.goldReward}
                      </span>
                    </div>
                    {isDone ? (
                      <div className="flex items-center gap-1 text-emerald-700 font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>İnşa olunub</span>
                      </div>
                    ) : isRecommended ? (
                      <span className="font-bold text-sky-700">Növbəti hədəf</span>
                    ) : null}
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900">{m.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{m.shortDesc}</p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onFocusMissionInCity(m)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5 text-sky-600" />
                      Şəhərdə bax
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartMission(m)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                        isDone
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                          : 'bg-sky-600 hover:bg-sky-700 text-white'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      {isDone ? 'Yenidən oyna' : 'Başla'}
                    </button>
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
