import React, { useState } from 'react';
import { BookOpen, FlaskConical, Lightbulb } from 'lucide-react';
import { ENCYCLOPEDIA_ENTRIES, EncyclopediaEntry } from '../data/catalog';
import { DiagramSpec } from '../types';
import { GeometryDiagram } from './GeometryDiagram';

interface EncyclopediaViewProps {
  onOpenLab: () => void;
}

function getPreviewSpec(entry: EncyclopediaEntry): DiagramSpec {
  switch (entry.id) {
    case 'square':
      return { shape: 'square', params: { a: 6 } };
    case 'rectangle':
      return { shape: 'rectangle', params: { a: 10, b: 6, showGrid: 1 } };
    case 'triangle':
      return { shape: 'triangle', params: { a: 10, h: 6 } };
    case 'parallelogram':
      return { shape: 'parallelogram', params: { a: 10, b: 7, h: 5 } };
    case 'rhombus':
      return { shape: 'rhombus', params: { d1: 8, d2: 6, side: 5 } };
    case 'trapezoid':
      return { shape: 'trapezoid', params: { a: 12, b: 6, h: 5, showMidline: 1, midline: 9 } };
    case 'circle':
      return { shape: 'circle', params: { r: 4, d: 8 } };
    case 'compound':
      return { shape: 'compound_park', params: { rectW: 10, rectH: 5, triH: 4 } };
    default:
      return { shape: 'lines_angles', params: { mode: 'supplementary', angle: 65 } };
  }
}

export const EncyclopediaView: React.FC<EncyclopediaViewProps> = ({ onOpenLab }) => {
  const [selectedId, setSelectedId] = useState(ENCYCLOPEDIA_ENTRIES[0].id);
  const active =
    ENCYCLOPEDIA_ENTRIES.find((e) => e.id === selectedId) ?? ENCYCLOPEDIA_ENTRIES[0];

  return (
    <div className="h-full overflow-y-auto custom-scroll bg-slate-50 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-sky-700">Müstəvi fiqurlar bələdçisi</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Fiqurlar ensiklopediyası
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenLab}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold whitespace-nowrap transition-colors"
          >
            <FlaskConical className="w-4 h-4" />
            Laboratoriyada sına
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Navigation List */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-2.5 space-y-1">
            {ENCYCLOPEDIA_ENTRIES.map((entry) => {
              const isSelected = entry.id === active.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`w-full text-left px-3.5 py-3 rounded-xl transition-colors flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-sm font-bold">{entry.name}</span>
                  <BookOpen className={`w-4 h-4 shrink-0 ${isSelected ? 'text-sky-100' : 'text-slate-400'}`} />
                </button>
              );
            })}
          </div>

          {/* Right Detailed Knowledge Card */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-2xl font-extrabold text-slate-900">{active.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{active.subtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <GeometryDiagram spec={getPreviewSpec(active)} />

              <div className="space-y-3">
                <div className="rounded-xl bg-sky-50 border border-sky-100 p-3.5">
                  <div className="text-xs font-semibold text-sky-700">Sahə / Əsas düstur</div>
                  <div className="mt-1 font-math text-base font-bold text-sky-950">
                    {active.areaFormula}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3.5">
                  <div className="text-xs font-semibold text-emerald-700">Perimetr / Xassə</div>
                  <div className="mt-1 font-math text-base font-bold text-emerald-950">
                    {active.perimeterFormula}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <h4 className="text-sm font-bold text-slate-900">Əsas həndəsi xassələr</h4>
              <ul className="space-y-2 text-sm text-slate-700">
                {active.properties.map((prop, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-math font-bold text-sky-600">{i + 1}.</span>
                    <span>{prop}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <div className="text-xs font-bold text-slate-800">Memarlıqda tətbiqi</div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {active.architectureExample}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Lightbulb className="w-4 h-4 text-amber-600" />
                  Geo-nun məsləhəti
                </div>
                <p className="mt-1 text-xs text-amber-900 leading-relaxed">{active.tip}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
