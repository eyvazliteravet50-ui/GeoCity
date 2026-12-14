import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Download, HelpCircle, TrendingUp } from 'lucide-react';
import { ALL_TOPIC_IDS, MISSION_DEFINITIONS } from '../data/catalog';
import { GameState } from '../types';

interface TeacherPanelProps {
  state: GameState;
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec} san`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m} dəq ${s} san`;
}

export const TeacherPanel: React.FC<TeacherPanelProps> = ({ state }) => {
  const topicList = ALL_TOPIC_IDS.map((id) => state.topicStats[id]);

  const totalCorrect = topicList.reduce((acc, t) => acc + t.correct, 0);
  const totalWrong = topicList.reduce((acc, t) => acc + t.wrong, 0);
  const totalHints = topicList.reduce((acc, t) => acc + t.hintsUsed, 0);
  const totalTimeSec = topicList.reduce((acc, t) => acc + t.timeSpentSec, 0);
  const totalFirstTryTotal = topicList.reduce((acc, t) => acc + t.firstTryTotal, 0);
  const totalFirstTryCorrect = topicList.reduce((acc, t) => acc + t.firstTryCorrect, 0);

  const firstTryRate =
    totalFirstTryTotal > 0 ? Math.round((totalFirstTryCorrect / totalFirstTryTotal) * 100) : 0;

  // Detect struggling concepts automatically
  const strugglingTopics = topicList.filter(
    (t) => t.firstTryTotal > 0 && (t.wrong >= 2 || t.hintsUsed >= 2 || t.firstTryCorrect / t.firstTryTotal < 0.6)
  );

  // Recent individual progress points (last 8 task logs)
  const recentLogs = state.attemptLogs.slice(-8);

  const handleExportCSV = () => {
    const escapeCsvCell = (val: string | number): string => {
      const str = String(val);
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Şagird Kodu',
      'Mövzu',
      'Tamamlanan Tapşırıq',
      'Düzgün Cavab',
      'Səhv Cəhd',
      'İlk Cəhddə Düzgün (%)',
      'İpucu Sayı',
      'Sərf Olunan Vaxt (san)',
    ].map(escapeCsvCell);

    const rows = topicList.map((t) => {
      const rate = t.firstTryTotal > 0 ? Math.round((t.firstTryCorrect / t.firstTryTotal) * 100) : 0;
      return [
        escapeCsvCell(state.settings.studentCode),
        escapeCsvCell(t.topicTitle),
        t.firstTryTotal,
        t.correct,
        t.wrong,
        rate,
        t.hintsUsed,
        t.timeSpentSec,
      ].join(',');
    });

    const summaryRow = [
      escapeCsvCell(state.settings.studentCode),
      escapeCsvCell('ÜMUMİ YEKUN'),
      totalFirstTryTotal,
      totalCorrect,
      totalWrong,
      firstTryRate,
      totalHints,
      totalTimeSec,
    ].join(',');

    // UTF-8 BOM ensures Azerbaijani letters (Ə, Ö, Ü, Ç, Ş, Ğ, İ) render cleanly in Excel
    const csvContent = '\uFEFF' + [headers.join(','), ...rows, summaryRow].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeFileCode = state.settings.studentCode.replace(/[^a-zA-Z0-9_-]/g, '_') || 'MEMAR';
    link.download = `hendese_seheri_${safeFileCode}_hesabat.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto custom-scroll bg-slate-50 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-sky-700">
              Anonim şagird kodu: <span className="font-math font-bold">{state.settings.studentCode}</span> · Şəxsi məlumat toplanmır
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Müəllim paneli</h2>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-colors"
          >
            <Download className="w-4 h-4" />
            CSV formatında ixrac et
          </button>
        </div>

        {/* 4-Column KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Tamamlanmış missiyalar</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 font-math text-2xl font-extrabold text-slate-900">
              {state.completedMissions.length} / {MISSION_DEFINITIONS.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Çətinlik: {state.settings.difficulty === 'easy' ? 'Asan' : state.settings.difficulty === 'medium' ? 'Orta' : 'Çətin'}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>İlk cəhddə dəqiqlik</span>
              <TrendingUp className="w-4 h-4 text-sky-600" />
            </div>
            <div className="mt-2 font-math text-2xl font-extrabold text-sky-900">{firstTryRate}%</div>
            <div className="mt-1 text-xs text-slate-500 font-math">
              Düzgün: {totalCorrect} · Səhv: {totalWrong}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>İpucundan istifadə</span>
              <HelpCircle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 font-math text-2xl font-extrabold text-slate-900">{totalHints}</div>
            <div className="mt-1 text-xs text-slate-500">Adaptiv öyrənmə dəstəyi</div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Tapşırıqlara sərf olunan vaxt</span>
              <Clock className="w-4 h-4 text-violet-600" />
            </div>
            <div className="mt-2 font-math text-2xl font-extrabold text-slate-900">
              {formatDuration(totalTimeSec)}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-math">
              Orta: {totalFirstTryTotal > 0 ? Math.round(totalTimeSec / totalFirstTryTotal) : 0} san / tapşırıq
            </div>
          </div>
        </div>

        {/* Struggling Concepts & Individual Growth Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Struggling Concepts Card */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h3 className="text-base font-bold text-slate-900">
                Çətinlik çəkilən anlayışlar
              </h3>
            </div>
            {strugglingTopics.length === 0 ? (
              <p className="text-sm text-slate-600 leading-relaxed">
                {totalFirstTryTotal === 0
                  ? 'Hələ tapşırıq həll edilməyib. Şagird missiyalara başladıqdan sonra çətinlik analizi burada görünəcək.'
                  : 'Hal-hazırda ciddi çətinlik qeydə alınmayıb! Şagird mövzuları sabit tempdə mənimsəyir.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {strugglingTopics.map((t) => (
                  <div
                    key={t.topicId}
                    className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-amber-950">{t.topicTitle}</div>
                      <div className="text-xs text-amber-800 font-math">
                        Səhv cəhd: {t.wrong} · İpucu: {t.hintsUsed}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-amber-900 whitespace-nowrap">
                      Təkrar tövsiyə olunur
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Individual Development Trend */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              Fərdi inkişaf göstəriciləri (Son tapşırıqlar)
            </h3>
            {recentLogs.length === 0 ? (
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-6 text-center text-sm text-slate-500">
                Missiyalardan tapşırıqlar tamamlandıqca inkişaf qrafiki avtomatik qurulacaq.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-8 gap-2 items-end h-28 pt-2">
                  {recentLogs.map((log, i) => {
                    const score = log.correctOnFirstTry ? 100 : Math.max(30, 85 - log.wrongAttempts * 20);
                    return (
                      <div key={i} className="flex flex-col items-center gap-1 h-full justify-end">
                        <div
                          className={`w-full max-w-[34px] rounded-t-lg transition-all ${
                            log.correctOnFirstTry ? 'bg-emerald-500' : 'bg-amber-400'
                          }`}
                          style={{ height: `${score}%` }}
                          title={`Missiya ${log.missionId}: ${log.correctOnFirstTry ? 'İlk cəhddə düzgün' : `${log.wrongAttempts} səhv`}`}
                        />
                        <span className="font-math text-[11px] text-slate-500">M{log.missionId}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                  <span>Yaşıl: İlk cəhddə düzgün</span>
                  <span>·</span>
                  <span>Sarı: İpucu və ya təkrar cəhdlə öyrənilib</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Topic Breakdown Table */}
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Mövzular üzrə ətraflı nəticələr</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                  <th className="px-4 py-3">Mövzu</th>
                  <th className="px-4 py-3 text-right">Düzgün</th>
                  <th className="px-4 py-3 text-right">Səhv</th>
                  <th className="px-4 py-3 text-right">İlk cəhd %</th>
                  <th className="px-4 py-3 text-right">İpucu</th>
                  <th className="px-4 py-3 text-right">Vaxt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topicList.map((t) => {
                  const pct =
                    t.firstTryTotal > 0 ? Math.round((t.firstTryCorrect / t.firstTryTotal) * 100) : 0;
                  return (
                    <tr key={t.topicId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">{t.topicTitle}</td>
                      <td className="px-4 py-3 text-right font-math text-emerald-700 font-bold">
                        {t.correct}
                      </td>
                      <td className="px-4 py-3 text-right font-math text-rose-600 font-semibold">
                        {t.wrong}
                      </td>
                      <td className="px-4 py-3 text-right font-math text-slate-800">
                        {t.firstTryTotal > 0 ? `${pct}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-math text-slate-700">
                        {t.hintsUsed}
                      </td>
                      <td className="px-4 py-3 text-right font-math text-slate-600">
                        {t.timeSpentSec > 0 ? formatDuration(t.timeSpentSec) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
