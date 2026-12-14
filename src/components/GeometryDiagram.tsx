import React from 'react';
import { DiagramSpec } from '../types';
import { formatNum } from '../utils/mathEngine';

interface GeometryDiagramProps {
  spec: DiagramSpec;
  overrideParams?: Record<string, number | string>;
  showVisualHint?: boolean;
}

/**
 * Clean architectural blueprint SVG diagram renderer for all plane geometry missions.
 * Highlights right-angle symbols, height lines, diagonals, parallel ticks, and unit grids.
 */
export const GeometryDiagram: React.FC<GeometryDiagramProps> = ({
  spec,
  overrideParams,
  showVisualHint = false,
}) => {
  const params = { ...spec.params, ...overrideParams };

  return (
    <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-center">
      <svg
        viewBox="0 0 360 230"
        className="w-full max-w-[400px] h-auto select-none"
        role="img"
        aria-label="Həndəsi çertyoj"
      >
        {/* Subtle blueprint dot grid */}
        <defs>
          <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="360" height="230" rx="10" fill="url(#bpGrid)" />

        {spec.shape === 'rectangle' && (() => {
          const a = params.a;
          const b = params.b;
          const showGrid = Boolean(params.showGrid) || showVisualHint;
          const cols = typeof a === 'number' ? Math.min(12, Math.max(3, a)) : 8;
          const rows = typeof b === 'number' ? Math.min(8, Math.max(2, b)) : 5;
          const w = 210;
          const h = Math.round((rows / cols) * w);
          const clampedH = Math.max(85, Math.min(140, h));
          const x0 = (360 - w) / 2;
          const y0 = (230 - clampedH) / 2;
          return (
            <g>
              <rect
                x={x0}
                y={y0}
                width={w}
                height={clampedH}
                fill={showVisualHint ? 'rgba(251, 146, 60, 0.28)' : 'rgba(56, 189, 248, 0.22)'}
                stroke="#0284c7"
                strokeWidth="3"
                rx="2"
              />
              {showGrid && (
                <g stroke="#0ea5e9" strokeWidth="0.9" strokeOpacity="0.45">
                  {Array.from({ length: cols - 1 }, (_, i) => {
                    const gx = x0 + ((i + 1) * w) / cols;
                    return <line key={`c${i}`} x1={gx} y1={y0} x2={gx} y2={y0 + clampedH} />;
                  })}
                  {Array.from({ length: rows - 1 }, (_, i) => {
                    const gy = y0 + ((i + 1) * clampedH) / rows;
                    return <line key={`r${i}`} x1={x0} y1={gy} x2={x0 + w} y2={gy} />;
                  })}
                </g>
              )}
              {/* 90 deg mark */}
              <path d={`M ${x0} ${y0 + 14} L ${x0 + 14} ${y0 + 14} L ${x0 + 14} ${y0}`} fill="none" stroke="#0369a1" strokeWidth="2" />
              <text x={x0 + w / 2} y={y0 - 10} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {a} m
              </text>
              <text x={x0 + w + 12} y={y0 + clampedH / 2 + 5} textAnchor="start" className="font-math text-sm font-bold fill-slate-800">
                b = {b} m
              </text>
              {params.area && (
                <text x={x0 + w / 2} y={y0 + clampedH / 2 + 5} textAnchor="middle" className="font-math text-sm font-bold fill-sky-900">
                  S = {params.area} m²
                </text>
              )}
            </g>
          );
        })()}

        {spec.shape === 'square' && (() => {
          const a = params.a;
          const gate = Number(params.gate || 0);
          const s = 136;
          const x0 = (360 - s) / 2;
          const y0 = (230 - s) / 2;
          return (
            <g>
              <rect
                x={x0}
                y={y0}
                width={s}
                height={s}
                fill="rgba(34, 197, 94, 0.2)"
                stroke={showVisualHint || params.highlightBorder ? '#d97706' : '#059669'}
                strokeWidth={showVisualHint || params.highlightBorder ? '4.5' : '3'}
              />
              {/* Equal-side tick marks */}
              <line x1={x0 + s / 2} y1={y0 - 5} x2={x0 + s / 2} y2={y0 + 5} stroke="#047857" strokeWidth="2" />
              <line x1={x0 + s - 5} y1={y0 + s / 2} x2={x0 + s + 5} y2={y0 + s / 2} stroke="#047857" strokeWidth="2" />
              <line x1={x0 - 5} y1={y0 + s / 2} x2={x0 + 5} y2={y0 + s / 2} stroke="#047857" strokeWidth="2" />
              {gate <= 0 && (
                <line x1={x0 + s / 2} y1={y0 + s - 5} x2={x0 + s / 2} y2={y0 + s + 5} stroke="#047857" strokeWidth="2" />
              )}
              {gate > 0 && (
                <>
                  <line x1={x0 + s / 2 - 18} y1={y0 + s} x2={x0 + s / 2 + 18} y2={y0 + s} stroke="#f8fafc" strokeWidth="7" />
                  <text x={x0 + s / 2} y={y0 + s + 18} textAnchor="middle" className="font-math text-xs font-bold fill-rose-600">
                    Darvaza: {gate} m
                  </text>
                </>
              )}
              <path d={`M ${x0} ${y0 + 14} L ${x0 + 14} ${y0 + 14} L ${x0 + 14} ${y0}`} fill="none" stroke="#047857" strokeWidth="2" />
              <text x={x0 + s / 2} y={y0 - 12} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {a} m
              </text>
              <text x={x0 + s + 12} y={y0 + s / 2 + 5} textAnchor="start" className="font-math text-sm font-bold fill-slate-800">
                a = {a} m
              </text>
            </g>
          );
        })()}

        {spec.shape === 'triangle' && (() => {
          const a = Number(params.a || 8);
          const h = Number(params.h || 6);
          const scale = Math.min(220 / Math.max(a, 1), 132 / Math.max(h, 1));
          const drawW = Math.max(92, Math.min(240, a * scale));
          const drawH = Math.max(58, Math.min(138, h * scale));
          const cx = 180;
          const baseY = 182;
          const xL = cx - drawW / 2;
          const xR = cx + drawW / 2;
          const topY = baseY - drawH;
          return (
            <g>
              <polygon
                points={`${xL},${baseY} ${xR},${baseY} ${cx},${topY}`}
                fill="rgba(37, 99, 235, 0.2)"
                stroke="#2563eb"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Height line */}
              <line
                x1={cx}
                y1={topY}
                x2={cx}
                y2={baseY}
                stroke={showVisualHint ? '#ea580c' : '#dc2626'}
                strokeWidth={showVisualHint ? '3.5' : '2.2'}
                strokeDasharray="6 4"
              />
              <path d={`M ${cx} ${baseY - 12} L ${cx + 12} ${baseY - 12} L ${cx + 12} ${baseY}`} fill="none" stroke="#dc2626" strokeWidth="1.8" />
              <text x={cx} y={baseY + 22} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {formatNum(a)} m
              </text>
              <text x={cx + 10} y={(topY + baseY) / 2 + 4} textAnchor="start" className="font-math text-sm font-bold fill-rose-600">
                h = {formatNum(h)} m
              </text>
            </g>
          );
        })()}

        {spec.shape === 'parallelogram' && (() => {
          const a = Number(params.a || 10);
          const b = Number(params.b || 7);
          const h = Number(params.h || 5);
          // True horizontal shift from Pythagorean theorem: sqrt(b^2 - h^2)
          const trueShiftRatio = b > h ? Math.sqrt(Math.max(0.05, b * b - h * h)) / Math.max(h, 1) : 0.45;
          const drawH = 104;
          const shift = Math.max(26, Math.min(62, Math.round(drawH * Math.min(0.6, trueShiftRatio))));
          const drawW = Math.max(130, Math.min(182, Math.round((a / Math.max(h, 1)) * drawH * 0.85)));
          const x1 = Math.round((360 - (drawW + shift)) / 2) - 8;
          const x2 = x1 + drawW;
          const yBot = 174;
          const yTop = yBot - drawH;
          return (
            <g>
              <polygon
                points={`${x1},${yBot} ${x2},${yBot} ${x2 + shift},${yTop} ${x1 + shift},${yTop}`}
                fill="rgba(124, 58, 237, 0.18)"
                stroke="#7c3aed"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Visual hint highlights the cut triangle */}
              {showVisualHint && (
                <polygon
                  points={`${x1},${yBot} ${x1 + shift},${yBot} ${x1 + shift},${yTop}`}
                  fill="rgba(245, 158, 11, 0.35)"
                  stroke="#d97706"
                  strokeWidth="1.6"
                />
              )}
              {/* Parallel arrows on top & bottom bases */}
              <path d={`M ${x1 + drawW * 0.56} ${yBot - 4} L ${x1 + drawW * 0.56 + 6} ${yBot} L ${x1 + drawW * 0.56} ${yBot + 4}`} fill="none" stroke="#6d28d9" strokeWidth="2" />
              <path d={`M ${x1 + shift + drawW * 0.56} ${yTop - 4} L ${x1 + shift + drawW * 0.56 + 6} ${yTop} L ${x1 + shift + drawW * 0.56} ${yTop + 4}`} fill="none" stroke="#6d28d9" strokeWidth="2" />

              {/* Perpendicular Height line */}
              <line x1={x1 + shift} y1={yTop} x2={x1 + shift} y2={yBot} stroke="#dc2626" strokeWidth="2.6" strokeDasharray="6 4" />
              <path d={`M ${x1 + shift} ${yBot - 12} L ${x1 + shift + 12} ${yBot - 12} L ${x1 + shift + 12} ${yBot}`} fill="none" stroke="#dc2626" strokeWidth="1.8" />
              <text x={(x1 + x2) / 2} y={yBot + 22} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {formatNum(a)} m
              </text>
              <text x={x1 + shift + 8} y={(yTop + yBot) / 2 + 4} textAnchor="start" className="font-math text-sm font-bold fill-rose-600">
                h = {formatNum(h)} m
              </text>
              <text x={x2 + shift / 2 + 12} y={(yTop + yBot) / 2 + 4} textAnchor="start" className="font-math text-xs font-bold fill-violet-700">
                b = {formatNum(b)} m
              </text>
            </g>
          );
        })()}

        {spec.shape === 'trapezoid' && (() => {
          const a = Number(params.a || 12);
          const b = Number(params.b || 6);
          const h = Number(params.h || 5);
          const midVal = params.midline !== undefined ? Number(params.midline) : (a + b) / 2;
          const botW = 224;
          const ratio = Math.max(0.32, Math.min(0.82, b / Math.max(a, 1)));
          const topW = Math.round(botW * ratio);
          const xBL = (360 - botW) / 2;
          const xBR = xBL + botW;
          const xTL = (360 - topW) / 2;
          const xTR = xTL + topW;
          const yBot = 176;
          const yTop = 64;
          const yMid = (yBot + yTop) / 2;
          const xMidL = (xBL + xTL) / 2;
          const xMidR = (xBR + xTR) / 2;
          return (
            <g>
              <polygon
                points={`${xBL},${yBot} ${xBR},${yBot} ${xTR},${yTop} ${xTL},${yTop}`}
                fill="rgba(217, 119, 6, 0.18)"
                stroke="#d97706"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Parallel arrows on a and b */}
              <path d={`M 176 ${yTop - 4} L 182 ${yTop} L 176 ${yTop + 4}`} fill="none" stroke="#b45309" strokeWidth="2" />
              <path d={`M 176 ${yBot - 4} L 182 ${yBot} L 176 ${yBot + 4}`} fill="none" stroke="#b45309" strokeWidth="2" />

              {params.showMidline && (
                <>
                  <line x1={xMidL} y1={yMid} x2={xMidR} y2={yMid} stroke="#0284c7" strokeWidth="2.6" strokeDasharray="6 4" />
                  <text x={xMidR + 8} y={yMid + 4} textAnchor="start" className="font-math text-xs font-bold fill-sky-700">
                    m = {formatNum(midVal)} m
                  </text>
                </>
              )}
              <line x1={xTL} y1={yTop} x2={xTL} y2={yBot} stroke="#dc2626" strokeWidth="2.4" strokeDasharray="6 4" />
              <path d={`M ${xTL} ${yBot - 12} L ${xTL + 12} ${yBot - 12} L ${xTL + 12} ${yBot}`} fill="none" stroke="#dc2626" strokeWidth="1.8" />
              <text x="180" y={yTop - 12} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                b = {formatNum(b)} m
              </text>
              <text x="180" y={yBot + 22} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {formatNum(a)} m
              </text>
              <text x={xTL + 10} y={yMid - 10} textAnchor="start" className="font-math text-sm font-bold fill-rose-600">
                h = {formatNum(h)} m
              </text>
            </g>
          );
        })()}

        {spec.shape === 'circle' && (() => {
          const r = params.r;
          const d = params.d;
          const showDiam = Boolean(params.showDiameter);
          return (
            <g>
              <circle
                cx="180"
                cy="112"
                r="74"
                fill={params.fillArea || showVisualHint ? 'rgba(14, 165, 233, 0.28)' : 'rgba(14, 165, 233, 0.14)'}
                stroke="#0284c7"
                strokeWidth="3.5"
              />
              <circle cx="180" cy="112" r="4" fill="#0f172a" />
              {showDiam ? (
                <>
                  <line x1="106" y1="112" x2="254" y2="112" stroke="#dc2626" strokeWidth="2.8" />
                  <circle cx="106" cy="112" r="3" fill="#dc2626" />
                  <circle cx="254" cy="112" r="3" fill="#dc2626" />
                  <text x="180" y="99" textAnchor="middle" className="font-math text-sm font-bold fill-rose-600">
                    d = {d} m
                  </text>
                  {showVisualHint && (
                    <text x="217" y="130" textAnchor="middle" className="font-math text-xs font-bold fill-sky-700">
                      r = d ÷ 2
                    </text>
                  )}
                </>
              ) : (
                <>
                  <line x1="180" y1="112" x2="254" y2="112" stroke="#dc2626" strokeWidth="2.8" />
                  <circle cx="254" cy="112" r="3" fill="#dc2626" />
                  <text x="217" y="100" textAnchor="middle" className="font-math text-sm font-bold fill-rose-600">
                    r = {r} m
                  </text>
                  {showVisualHint && d !== undefined && (
                    <text x="180" y="138" textAnchor="middle" className="font-math text-xs font-semibold fill-slate-600">
                      (d = 2r = {d} m)
                    </text>
                  )}
                </>
              )}
              <text x="180" y="210" textAnchor="middle" className="font-math text-xs font-semibold fill-slate-500">
                π ≈ 3,14
              </text>
            </g>
          );
        })()}

        {spec.shape === 'rhombus' && (() => {
          const hasDiagonals = params.d1 !== undefined && params.d2 !== undefined;
          const d1Num = Number(params.d1 || 8);
          const d2Num = Number(params.d2 || 6);
          const side = params.side;
          const scale = hasDiagonals ? Math.min(200 / Math.max(d1Num, 1), 156 / Math.max(d2Num, 1)) : 18;
          const rx = hasDiagonals ? Math.max(54, Math.min(104, (d1Num * scale) / 2)) : 84;
          const ry = hasDiagonals ? Math.max(44, Math.min(80, (d2Num * scale) / 2)) : 70;
          const cx = 180;
          const cy = 115;
          return (
            <g>
              <polygon
                points={`${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`}
                fill="rgba(225, 29, 72, 0.16)"
                stroke="#e11d48"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {hasDiagonals && (
                <>
                  <line x1={cx - rx} y1={cy} x2={cx + rx} y2={cy} stroke="#0284c7" strokeWidth="2.2" strokeDasharray="6 4" />
                  <line x1={cx} y1={cy - ry} x2={cx} y2={cy + ry} stroke="#059669" strokeWidth="2.2" strokeDasharray="6 4" />
                  <path d={`M ${cx} ${cy - 12} L ${cx + 12} ${cy - 12} L ${cx + 12} ${cy}`} fill="none" stroke="#334155" strokeWidth="1.8" />
                  <text x={cx + rx * 0.52} y={cy - 8} textAnchor="middle" className="font-math text-xs font-bold fill-sky-700">
                    d₁ = {formatNum(d1Num)} m
                  </text>
                  <text x={cx + 8} y={cy + ry * 0.45} textAnchor="start" className="font-math text-xs font-bold fill-emerald-700">
                    d₂ = {formatNum(d2Num)} m
                  </text>
                </>
              )}
              {side !== undefined && (
                <>
                  {/* Equal-side tick marks on all 4 sides */}
                  {[
                    [cx - rx / 2, cy - ry / 2],
                    [cx + rx / 2, cy - ry / 2],
                    [cx + rx / 2, cy + ry / 2],
                    [cx - rx / 2, cy + ry / 2],
                  ].map(([mx, my], idx) => (
                    <circle key={idx} cx={mx} cy={my} r="3" fill="#e11d48" />
                  ))}
                  <text x={cx - rx * 0.56} y={cy - ry * 0.56} textAnchor="end" className="font-math text-sm font-bold fill-rose-700">
                    a = {side} m
                  </text>
                </>
              )}
            </g>
          );
        })()}

        {spec.shape === 'compound_park' && (() => {
          const rw = params.rectW;
          const rh = params.rectH;
          const th = params.triH;
          return (
            <g>
              {/* Bottom rectangle */}
              <rect x="85" y="114" width="175" height="74" fill="rgba(34, 197, 94, 0.24)" stroke="#16a34a" strokeWidth="3" />
              {/* Top triangle */}
              <polygon points="85,114 260,114 172.5,38" fill="rgba(245, 158, 11, 0.22)" stroke="#d97706" strokeWidth="3" strokeLinejoin="round" />
              {/* Height line + 90 deg mark */}
              <line x1="172.5" y1="38" x2="172.5" y2="114" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="5 4" />
              <path d="M 172.5 103 L 183.5 103 L 183.5 114" fill="none" stroke="#dc2626" strokeWidth="1.8" />
              <text x="172.5" y="156" textAnchor="middle" className="font-math text-xs font-bold fill-emerald-900">
                S₁: {rw} m × {rh} m
              </text>
              <text x="184" y="82" textAnchor="start" className="font-math text-xs font-bold fill-rose-600">
                h = {th} m
              </text>
              <text x="132" y="96" textAnchor="middle" className="font-math text-xs font-bold fill-amber-900">
                S₂
              </text>
              <text x="270" y="154" textAnchor="start" className="font-math text-xs font-bold fill-emerald-800">
                b = {rh} m
              </text>
              <text x="172.5" y="208" textAnchor="middle" className="font-math text-xs font-bold fill-slate-700">
                Oturacaq a = {rw} m
              </text>
            </g>
          );
        })()}

        {spec.shape === 'compound_l' && (() => {
          const rw = Number(params.rw || 8);
          const rh = Number(params.rh || 5);
          const sq = Number(params.sq || 4);
          const scale = 11;
          const drawRW = Math.min(170, rw * scale);
          const drawRH = Math.min(110, rh * scale);
          const drawSQ = Math.min(95, sq * scale);
          const startX = 48;
          const baseY = 185;
          return (
            <g>
              <rect
                x={startX}
                y={baseY - drawRH}
                width={drawRW}
                height={drawRH}
                fill="rgba(34, 197, 94, 0.28)"
                stroke="#16a34a"
                strokeWidth="3"
              />
              <rect
                x={startX + drawRW}
                y={baseY - drawSQ}
                width={drawSQ}
                height={drawSQ}
                fill="rgba(14, 165, 233, 0.26)"
                stroke="#0284c7"
                strokeWidth="3"
              />
              <text x={startX + drawRW / 2} y={baseY - drawRH / 2 + 4} textAnchor="middle" className="font-math text-xs font-bold fill-emerald-900">
                {rw}×{rh} = {rw * rh} m²
              </text>
              <text x={startX + drawRW + drawSQ / 2} y={baseY - drawSQ / 2 + 4} textAnchor="middle" className="font-math text-xs font-bold fill-sky-900">
                {sq}² = {sq * sq} m²
              </text>
            </g>
          );
        })()}

        {spec.shape === 'lines_angles' && (() => {
          const mode = String(params.mode || 'parallel');
          const angle = Number(params.angle || 60);
          if (mode === 'parallel') {
            return (
              <g>
                <line x1="40" y1="80" x2="320" y2="80" stroke="#0284c7" strokeWidth="4" />
                <line x1="40" y1="150" x2="320" y2="150" stroke="#0284c7" strokeWidth="4" />
                {/* Parallel arrows */}
                <path d="M 110 75 L 118 80 L 110 85" fill="none" stroke="#0369a1" strokeWidth="2.5" />
                <path d="M 110 145 L 118 150 L 110 155" fill="none" stroke="#0369a1" strokeWidth="2.5" />
                <text x="180" y="66" textAnchor="middle" className="font-math text-xs font-bold fill-sky-800">
                  İstiqlal prospekti (a)
                </text>
                <text x="180" y="172" textAnchor="middle" className="font-math text-xs font-bold fill-sky-800">
                  Gənclik prospekti (b)
                </text>
                <line x1="180" y1="80" x2="180" y2="150" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
                <path d="M 180 139 L 191 139 L 191 150" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
                <text x="192" y="119" className="font-math text-xs fill-slate-500">d = sabit</text>
              </g>
            );
          }
          if (mode === 'perpendicular') {
            return (
              <g>
                <line x1="50" y1="130" x2="310" y2="130" stroke="#475569" strokeWidth="5" />
                <line x1="180" y1="30" x2="180" y2="205" stroke="#475569" strokeWidth="5" />
                <rect x="180" y="112" width="18" height="18" fill="rgba(245,158,11,0.35)" stroke="#d97706" strokeWidth="2.5" />
                <text x="208" y="108" className="font-math text-sm font-bold fill-amber-700">90°</text>
              </g>
            );
          }
          // Supplementary angles: compute exact bisector coordinates for non-overlapping labels!
          const rad = (angle * Math.PI) / 180;
          const cx = 180;
          const cy = 162;
          const len = 108;
          const x2 = cx + Math.cos(rad) * len;
          const y2 = cy - Math.sin(rad) * len;
          const alphaMid = rad / 2;
          const betaMid = (rad + Math.PI) / 2;
          const labelR = 74;
          const alphaX = cx + Math.cos(alphaMid) * labelR;
          const alphaY = cy - Math.sin(alphaMid) * labelR;
          const betaX = cx + Math.cos(betaMid) * labelR;
          const betaY = cy - Math.sin(betaMid) * labelR;
          return (
            <g>
              <line x1="42" y1={cy} x2="318" y2={cy} stroke="#475569" strokeWidth="4" />
              <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#0284c7" strokeWidth="4" />
              <circle cx={cx} cy={cy} r="4" fill="#0f172a" />
              <path
                d={`M ${cx + 36} ${cy} A 36 36 0 0 0 ${cx + Math.cos(rad) * 36} ${cy - Math.sin(rad) * 36}`}
                fill="none"
                stroke="#059669"
                strokeWidth="3.2"
              />
              <path
                d={`M ${cx - 46} ${cy} A 46 46 0 0 1 ${cx + Math.cos(rad) * 46} ${cy - Math.sin(rad) * 46}`}
                fill="none"
                stroke="#dc2626"
                strokeWidth="3.2"
              />
              <text x={alphaX} y={alphaY} textAnchor="middle" className="font-math text-sm font-bold fill-emerald-700">
                α = {angle}°
              </text>
              <text x={betaX} y={betaY} textAnchor="middle" className="font-math text-sm font-bold fill-rose-600">
                β = ?
              </text>
              <text x={cx} y={cy + 26} textAnchor="middle" className="font-math text-xs font-semibold fill-slate-500">
                Açıq bucaq: α + β = 180°
              </text>
            </g>
          );
        })()}

        {spec.shape === 'compare_pair' && (() => {
          const leftA = params.leftA;
          const rightA = params.rightA;
          const rightB = params.rightB;
          return (
            <g>
              <rect x="44" y="65" width="96" height="96" fill="rgba(5, 150, 105, 0.2)" stroke="#059669" strokeWidth="3" />
              <text x="92" y="54" textAnchor="middle" className="font-math text-xs font-bold fill-emerald-800">
                A bağı ({leftA} m × {leftA} m)
              </text>
              <text x="92" y="178" textAnchor="middle" className="font-math text-xs font-semibold fill-emerald-700">
                a = {leftA} m
              </text>
              <rect x="184" y="77" width="132" height="72" fill="rgba(2, 132, 199, 0.2)" stroke="#0284c7" strokeWidth="3" />
              <text x="250" y="66" textAnchor="middle" className="font-math text-xs font-bold fill-sky-800">
                B bağı ({rightA} m × {rightB} m)
              </text>
              <text x="250" y="168" textAnchor="middle" className="font-math text-xs font-semibold fill-sky-700">
                a = {rightA} m, b = {rightB} m
              </text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
};
