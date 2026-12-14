import React, { useState } from 'react';
import { Gauge, RotateCcw, Sparkles, UserCheck, Volume2, Mic } from 'lucide-react';
import { AppSettings, Difficulty } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onResetProgress: () => void;
}

const DIFFICULTY_INFO: { id: Difficulty; title: string; desc: string }[] = [
  {
    id: 'easy',
    title: 'Asan səviyyə',
    desc: 'Sadə ölçülər, vahid kvadrat toru, vizual izahlar və dərhal düstur dəstəyi.',
  },
  {
    id: 'medium',
    title: 'Orta səviyyə',
    desc: 'Müstəqil düstur seçimi, bir və iki mərhələli praktik hesablamalar.',
  },
  {
    id: 'hard',
    title: 'Çətin səviyyə',
    desc: 'Mürəkkəb fiqurlar, çatışmayan ölçülərin tapılması, büdcə və optimallaşdırma.',
  },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="h-full overflow-y-auto custom-scroll bg-slate-50 p-4 sm:p-6">
      <div className="max-w-3xl mx-auto space-y-5">
        <div>
          <p className="text-xs font-medium text-sky-700">Adaptiv öyrənmə və performans</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Parametrlər</h2>
        </div>

        {/* Difficulty Selector */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
          <h3 className="text-base font-bold text-slate-900">Çətinlik səviyyəsi</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {DIFFICULTY_INFO.map((d) => {
              const active = settings.difficulty === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onUpdateSettings({ difficulty: d.id })}
                  className={`text-left p-3.5 rounded-xl border transition-colors ${
                    active
                      ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-100'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className={`text-sm font-extrabold ${active ? 'text-sky-900' : 'text-slate-900'}`}>
                    {d.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{d.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Anonymous Student Code */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">Anonim şagird kodu / ləqəb</h3>
          </div>
          <p className="text-xs text-slate-500">
            Müəllim panelində və CSV hesabatında şəxsi məlumat əvəzinə bu kod görünür.
          </p>
          <input
            type="text"
            maxLength={24}
            value={settings.studentCode}
            onChange={(e) => onUpdateSettings({ studentCode: e.target.value })}
            onBlur={(e) => {
              if (!e.target.value.trim()) {
                onUpdateSettings({ studentCode: 'MEMAR-101' });
              }
            }}
            placeholder="Məsələn: 7A-MEMAR"
            className="w-full sm:max-w-xs rounded-xl border border-slate-300 px-3.5 py-2.5 font-math text-sm font-bold text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
          />
        </div>

        {/* Audio, Animation & Low-Graphics Toggles */}
        <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
          <label className="flex items-center justify-between gap-4 p-5 cursor-pointer">
            <div className="flex items-start gap-3">
              <Volume2 className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-slate-900">Səs effektləri</div>
                <div className="text-xs text-slate-500">
                  Düzgün cavab, qızıl qazanma və tikinti səslərini açıb-söndür.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
              className="w-5 h-5 accent-sky-600"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-5 cursor-pointer">
            <div className="flex items-start gap-3">
              <Mic className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-slate-900">Geo avtomatik səsli izahı</div>
                <div className="text-xs text-slate-500">
                  Geo danışarkən səsli oxu (Azərbaycan dilində mətn həmişə ekranda qalır).
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.voiceEnabled}
              onChange={(e) => onUpdateSettings({ voiceEnabled: e.target.checked })}
              className="w-5 h-5 accent-sky-600"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-5 cursor-pointer">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-slate-900">Animasiyalar</div>
                <div className="text-xs text-slate-500">
                  Konfeti, ulduz effekti, hərəkətli avtomobillər və kran animasiyaları.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.animationsEnabled}
              onChange={(e) => onUpdateSettings({ animationsEnabled: e.target.checked })}
              className="w-5 h-5 accent-sky-600"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-5 cursor-pointer">
            <div className="flex items-start gap-3">
              <Gauge className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Yüngülləşdirilmiş qrafika rejimi (Zəif cihazlar üçün)
                </div>
                <div className="text-xs text-slate-500">
                  Kölgələri və piksel sıxlığını azaldaraq telefon və köhnə planşetlərdə sürəti artırır.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.lowGraphics}
              onChange={(e) => onUpdateSettings({ lowGraphics: e.target.checked })}
              className="w-5 h-5 accent-sky-600"
            />
          </label>
        </div>

        {/* Reset Progress (Inline confirmation, zero window.confirm) */}
        <div className="rounded-2xl bg-white border border-rose-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-rose-900">Oyunu sıfırla</h3>
            <p className="text-xs text-slate-600">
              Bütün tikililəri, qızılları və statistikanı silib şəhəri yenidən boş torpaqdan başla.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              İrəliləyişi sıfırla
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Ləğv et
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold whitespace-nowrap"
              >
                Bəli, sıfırla
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
