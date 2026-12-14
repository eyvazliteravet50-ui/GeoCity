import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Combine, Grid3X3, Move, Pause, Play, RotateCcw, Scissors } from 'lucide-react';
import {
  PI_APPROX,
  circleArea,
  circleCircumference,
  formatNum,
  isoscelesTrapezoidPerimeter,
  parallelogramArea,
  parallelogramPerimeter,
  rectangleArea,
  rectanglePerimeter,
  rhombusAreaFromDiagonals,
  rhombusPerimeterFromDiagonals,
  rhombusSideFromDiagonals,
  round2,
  squareArea,
  squarePerimeter,
  trapezoidArea,
  triangleArea,
} from '../utils/mathEngine';

type LabShapeId =
  | 'square'
  | 'rectangle'
  | 'triangle'
  | 'parallelogram'
  | 'rhombus'
  | 'trapezoid'
  | 'circle'
  | 'compound';

type DragMode = 'move' | 'resizeA' | 'resizeB' | 'resizeH' | 'resizeR' | null;

interface GeometryLabProps {
  onInteract: () => void;
  animationsEnabled: boolean;
}

const SHAPE_TABS: { id: LabShapeId; label: string }[] = [
  { id: 'square', label: 'Kvadrat' },
  { id: 'rectangle', label: 'Düzbucaqlı' },
  { id: 'triangle', label: 'Üçbucaq' },
  { id: 'parallelogram', label: 'Paraleloqram' },
  { id: 'rhombus', label: 'Romb' },
  { id: 'trapezoid', label: 'Trapesiya' },
  { id: 'circle', label: 'Dairə' },
  { id: 'compound', label: 'Mürəkkəb fiqur' },
];

const UNIT_PX = 24;

export const GeometryLab: React.FC<GeometryLabProps> = ({ onInteract, animationsEnabled }) => {
  const [shape, setShape] = useState<LabShapeId>('triangle');

  const [a, setA] = useState(8);
  const [b, setB] = useState(5);
  const [h, setH] = useState(5);
  const [r, setR] = useState(4);
  const [angleDeg, setAngleDeg] = useState(65);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [guardNotice, setGuardNotice] = useState<string | null>(null);

  const [showUnitGrid, setShowUnitGrid] = useState(true);
  const [splitParts, setSplitParts] = useState(false);

  const [compoundHasTriangle, setCompoundHasTriangle] = useState(true);
  const [compoundHasSquare, setCompoundHasSquare] = useState(true);

  // Piece-movement formula derivation proof (0..1)
  const [proofProgress, setProofProgress] = useState(0);
  const [proofPlaying, setProofPlaying] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    mode: DragMode;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origVal: number;
  }>({
    mode: null,
    startClientX: 0,
    startClientY: 0,
    origX: 0,
    origY: 0,
    origVal: 0,
  });

  const hasProof =
    shape === 'triangle' ||
    shape === 'parallelogram' ||
    shape === 'trapezoid' ||
    shape === 'circle' ||
    shape === 'rhombus';

  const selectShape = (next: LabShapeId) => {
    setShape(next);
    setProofPlaying(false);
    setProofProgress(0);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setGuardNotice(null);
    if (next === 'trapezoid' && b >= a) {
      setA(10);
      setB(5);
    }
    onInteract();
  };

  useEffect(() => {
    if (!proofPlaying) return;
    if (!animationsEnabled) {
      setProofProgress(1);
      setProofPlaying(false);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setProofProgress((prev) => {
        const next = prev + dt * 0.38;
        if (next >= 1) {
          setProofPlaying(false);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [proofPlaying, animationsEnabled]);

  const updateA = (val: number) => {
    const snapped = Math.round(val * 2) / 2;
    const clamped = Math.max(2, Math.min(12, snapped));
    if (shape === 'trapezoid' && clamped <= b) {
      setGuardNotice('Trapesiyada alt oturacaq (a) üst oturacaqdan (b) böyük olmalıdır.');
      setA(Math.min(12, b + 2));
      return;
    }
    setGuardNotice(null);
    setA(clamped);
    onInteract();
  };

  const updateB = (val: number) => {
    const snapped = Math.round(val * 2) / 2;
    const clamped = Math.max(2, Math.min(10, snapped));
    if (shape === 'trapezoid' && clamped >= a) {
      setGuardNotice('Üst oturacaq (b) alt oturacaqdan (a) kiçik olmalıdır!');
      setB(Math.max(2, a - 2));
      return;
    }
    setGuardNotice(null);
    setB(clamped);
    onInteract();
  };

  const updateH = (val: number) => {
    const snapped = Math.round(val * 2) / 2;
    setH(Math.max(2, Math.min(9, snapped)));
    setGuardNotice(null);
    onInteract();
  };

  const updateRadius = (val: number) => {
    const snapped = Math.round(val * 2) / 2;
    setR(Math.max(1.5, Math.min(5.5, snapped)));
    setGuardNotice(null);
    onInteract();
  };

  const updateDiameter = (dVal: number) => {
    if (dVal < 3 || dVal > 11) {
      setGuardNotice('Diametr 3 m ilə 11 m arasında olmalıdır (d = 2 × r).');
      return;
    }
    setGuardNotice(null);
    setR(round2(dVal / 2));
    onInteract();
  };

  // Synchronized live step narration for piece-movement formula proofs
  const getProofStepText = (): string => {
    const t = proofProgress;
    if (shape === 'triangle') {
      if (t < 0.15) return 'Addım 1: Oturacağı a, hündürlüyü h olan üçbucağın eyni sürətini hazırlayırıq.';
      if (t < 0.85) return 'Addım 2: İkinci eyni üçbucaq 180° fırlanaraq birinciyə birləşir...';
      return `Nəticə: Sahəsi a × h = ${formatNum(a * h)} m² olan paraleloqram yarandı! Bir üçbucağın sahəsi onun yarısıdır: S = (a × h) / 2 = ${formatNum(triangleArea(a, h))} m².`;
    }
    if (shape === 'parallelogram') {
      if (t < 0.15) return 'Addım 1: Paraleloqramın sol küncündən hündürlük (h) boyunca düzbucaqlı üçbucaq kəsilir.';
      if (t < 0.85) return 'Addım 2: Kəsilmiş sarı üçbucaq üfüqi sürüşərək sağ kənara birləşir...';
      return `Nəticə: Oturacağı a = ${formatNum(a)} m, eni h = ${formatNum(h)} m olan tam düzbucaqlı alındı! S = a × h = ${formatNum(parallelogramArea(a, h))} m².`;
    }
    if (shape === 'trapezoid') {
      if (t < 0.15) return 'Addım 1: Eyni ölçülü ikinci trapesiyanı kənara yerləşdiririk.';
      if (t < 0.85) return 'Addım 2: İkinci trapesiya 180° çevrilərək yan tərəfdən birləşir...';
      return `Nəticə: Oturacağı (a + b) = ${formatNum(a + b)} m olan paraleloqram alındı! Bir trapesiya onun yarısıdır: S = ((a + b) / 2) × h = ${formatNum(trapezoidArea(a, b, h))} m².`;
    }
    if (shape === 'rhombus') {
      if (t < 0.15) return 'Addım 1: Diaqonallar rombu 4 bərabər düzbucaqlı üçbucağa bölür.';
      if (t < 0.85) return 'Addım 2: 4 kənar üçbucağın kopyası kənarlara açılaraq d₁ × d₂ düzbucaqlısını tamamlayır...';
      return `Nəticə: Romb d₁ × d₂ düzbucaqlısının tam yarısını tutur: S = (d₁ × d₂) / 2 = ${formatNum(rhombusAreaFromDiagonals(a, b))} m².`;
    }
    if (shape === 'circle') {
      if (t < 0.15) return 'Addım 1: Dairə 12 bərabər sektora (dilimə) bölünür.';
      if (t < 0.85) return 'Addım 2: Sektorlar növbəli şəkildə açılaraq bir-birinin içinə düzülür...';
      return `Nəticə: Uzunluğu ≈ π × r, eni r olan düzbucaqlıya yaxın fiqur alınır: S = π × r × r = π × r² = ${formatNum(circleArea(r, PI_APPROX))} m².`;
    }
    return '';
  };

  const metrics = (() => {
    switch (shape) {
      case 'square':
        return {
          area: squareArea(a),
          perimeter: squarePerimeter(a),
          areaFormula: `S = a² = ${formatNum(a)} × ${formatNum(a)} = ${formatNum(squareArea(a))} m²`,
          perimFormula: `P = 4 × a = 4 × ${formatNum(a)} = ${formatNum(squarePerimeter(a))} m`,
        };
      case 'rectangle':
        return {
          area: rectangleArea(a, b),
          perimeter: rectanglePerimeter(a, b),
          areaFormula: `S = a × b = ${formatNum(a)} × ${formatNum(b)} = ${formatNum(rectangleArea(a, b))} m²`,
          perimFormula: `P = 2 × (a + b) = 2 × (${formatNum(a)} + ${formatNum(b)}) = ${formatNum(rectanglePerimeter(a, b))} m`,
        };
      case 'triangle': {
        const leg = round2(Math.hypot(a / 2, h));
        const perim = round2(a + 2 * leg);
        return {
          area: triangleArea(a, h),
          perimeter: perim,
          areaFormula: `S = (a × h) / 2 = (${formatNum(a)} × ${formatNum(h)}) / 2 = ${formatNum(triangleArea(a, h))} m²`,
          perimFormula: `P = a + 2c = ${formatNum(a)} + 2 × ${formatNum(leg)} = ${formatNum(perim)} m`,
        };
      }
      case 'parallelogram': {
        const rad = (angleDeg * Math.PI) / 180;
        const sideB = round2(h / Math.sin(rad));
        return {
          area: parallelogramArea(a, h),
          perimeter: parallelogramPerimeter(a, sideB),
          areaFormula: `S = a × h = ${formatNum(a)} × ${formatNum(h)} = ${formatNum(parallelogramArea(a, h))} m²`,
          perimFormula: `P = 2 × (a + b) = 2 × (${formatNum(a)} + ${formatNum(sideB)}) = ${formatNum(parallelogramPerimeter(a, sideB))} m`,
        };
      }
      case 'rhombus': {
        const area = rhombusAreaFromDiagonals(a, b);
        const perim = rhombusPerimeterFromDiagonals(a, b);
        return {
          area,
          perimeter: perim,
          areaFormula: `S = (d₁ × d₂) / 2 = (${formatNum(a)} × ${formatNum(b)}) / 2 = ${formatNum(area)} m²`,
          perimFormula: `P = 4 × tərəf = ${formatNum(perim)} m`,
        };
      }
      case 'trapezoid': {
        const area = trapezoidArea(a, b, h);
        const perim = isoscelesTrapezoidPerimeter(a, b, h);
        return {
          area,
          perimeter: perim,
          areaFormula: `S = ((a + b) / 2) × h = ((${formatNum(a)} + ${formatNum(b)}) / 2) × ${formatNum(h)} = ${formatNum(area)} m²`,
          perimFormula: `P = a + b + 2c = ${formatNum(perim)} m`,
        };
      }
      case 'circle': {
        const area = circleArea(r, PI_APPROX);
        const circ = circleCircumference(r, PI_APPROX);
        return {
          area,
          perimeter: circ,
          areaFormula: `S = π × r² = 3,14 × ${formatNum(r)}² = ${formatNum(area)} m²`,
          perimFormula: `C = 2 × π × r = 2 × 3,14 × ${formatNum(r)} = ${formatNum(circ)} m`,
        };
      }
      case 'compound': {
        const rectS = rectangleArea(a, b);
        const triS = compoundHasTriangle ? triangleArea(a, h) : 0;
        const sqSide = Math.min(b, 4);
        const sqS = compoundHasSquare ? squareArea(sqSide) : 0;
        const total = round2(rectS + triS + sqS);
        const triLeg = round2(Math.hypot(a / 2, h));
        const perim = round2(
          a +
            b +
            (compoundHasTriangle ? 2 * triLeg : a) +
            (compoundHasSquare ? b - sqSide + 3 * sqSide : b)
        );
        return {
          area: total,
          perimeter: perim,
          areaFormula: `S = ${formatNum(rectS)}${compoundHasTriangle ? ` + ${formatNum(triS)}` : ''}${compoundHasSquare ? ` + ${formatNum(sqS)}` : ''} = ${formatNum(total)} m²`,
          perimFormula: `Xarici perimetr P ≈ ${formatNum(perim)} m`,
        };
      }
    }
  })();

  // Start direct drag on canvas or on glowing resize handles!
  const startDrag = (e: React.PointerEvent, mode: DragMode, origVal = 0) => {
    e.stopPropagation();
    dragRef.current = {
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: offset.x,
      origY: offset.y,
      origVal,
    };
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const onStagePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const dr = dragRef.current;
    if (!dr.mode || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = 560 / Math.max(rect.width, 1);
    const scaleY = 360 / Math.max(rect.height, 1);
    const dx = (e.clientX - dr.startClientX) * scaleX;
    const dy = (e.clientY - dr.startClientY) * scaleY;

    if (dr.mode === 'move') {
      setOffset({
        x: Math.max(-130, Math.min(130, dr.origX + dx)),
        y: Math.max(-90, Math.min(90, dr.origY + dy)),
      });
    } else if (dr.mode === 'resizeA') {
      updateA(dr.origVal + (dx * 2) / UNIT_PX);
    } else if (dr.mode === 'resizeB') {
      updateB(dr.origVal + (dy * 2) / UNIT_PX);
    } else if (dr.mode === 'resizeH') {
      updateH(dr.origVal - (dy * 2) / UNIT_PX);
    } else if (dr.mode === 'resizeR') {
      updateRadius(dr.origVal + dx / UNIT_PX);
    }
  };

  const onStagePointerUp = () => {
    dragRef.current.mode = null;
  };

  // Helper to render tactile glowing drag handle directly on shape vertices/edges
  const renderHandle = (hx: number, hy: number, mode: DragMode, origVal: number, label: string, color = '#0284c7') => (
    <g
      onPointerDown={(e) => startDrag(e, mode, origVal)}
      className="cursor-ew-resize"
      role="slider"
      aria-label={label}
    >
      <circle cx={hx} cy={hy} r="13" fill="transparent" />
      <circle cx={hx} cy={hy} r="6.5" fill="#ffffff" stroke={color} strokeWidth="3" />
    </g>
  );

  const renderCanvasShape = () => {
    const cx = 280 + offset.x;
    const cy = 185 + offset.y;
    const t = proofProgress;
    const showHandles = t < 0.02 && rotation === 0;

    // Animated Circle Sector Proof
    if (shape === 'circle' && t > 0.01) {
      const R = r * UNIT_PX;
      const N = 12;
      const dTheta = (Math.PI * 2) / N;
      const arcW = (Math.PI * R) / (N / 2);
      const startX = cx - (Math.PI * R) / 2;

      return (
        <g transform={`rotate(${rotation} ${cx} ${cy})`}>
          {Array.from({ length: N }, (_, i) => {
            const isTop = i % 2 === 0;
            const pairIdx = Math.floor(i / 2);
            const startAngle = i * dTheta;
            const midAngle = startAngle + dTheta / 2;

            const targetX = startX + pairIdx * arcW + (isTop ? arcW / 2 : arcW);
            const targetY = isTop ? cy - R * 0.5 : cy + R * 0.5;
            const targetRotDeg = isTop
              ? 90 - (midAngle * 180) / Math.PI
              : -90 - (midAngle * 180) / Math.PI;

            const curX = cx + (targetX - cx) * t;
            const curY = cy + (targetY - cy) * t;
            const curRot = targetRotDeg * t;

            const x1 = Math.cos(startAngle) * R;
            const y1 = Math.sin(startAngle) * R;
            const x2 = Math.cos(startAngle + dTheta) * R;
            const y2 = Math.sin(startAngle + dTheta) * R;

            return (
              <path
                key={i}
                d={`M 0 0 L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`}
                transform={`translate(${curX}, ${curY}) rotate(${curRot})`}
                fill={isTop ? 'rgba(14, 165, 233, 0.58)' : 'rgba(245, 158, 11, 0.58)'}
                stroke="#0369a1"
                strokeWidth="1.5"
              />
            );
          })}
          {t > 0.72 && (
            <g opacity={Math.min(1, (t - 0.72) * 3.5)}>
              <text x={cx} y={cy - R * 0.65} textAnchor="middle" className="font-math text-xs font-bold fill-slate-800">
                Uzunluq ≈ π × r = {formatNum(PI_APPROX * r)} m
              </text>
              <text x={cx + (Math.PI * R) / 2 + 14} y={cy + 4} className="font-math text-xs font-bold fill-rose-600">
                r = {formatNum(r)} m
              </text>
            </g>
          )}
        </g>
      );
    }

    return (
      <g transform={`rotate(${rotation} ${cx} ${cy})`}>
        {shape === 'square' && (() => {
          const s = a * UNIT_PX;
          const x0 = cx - s / 2;
          const y0 = cy - s / 2;
          const wholeCols = Math.floor(a);
          return (
            <g>
              <rect x={x0} y={y0} width={s} height={s} fill="rgba(5, 150, 105, 0.24)" stroke="#059669" strokeWidth="3" />
              {showUnitGrid && (
                <g stroke="rgba(15, 23, 42, 0.22)" strokeWidth="1">
                  {Array.from({ length: wholeCols }, (_, i) => {
                    const pos = (i + 1) * UNIT_PX;
                    if (pos >= s - 1) return null;
                    return (
                      <React.Fragment key={i}>
                        <line x1={x0 + pos} y1={y0} x2={x0 + pos} y2={y0 + s} />
                        <line x1={x0} y1={y0 + pos} x2={x0 + s} y2={y0 + pos} />
                      </React.Fragment>
                    );
                  })}
                </g>
              )}
              <path d={`M ${x0} ${y0 + 12} L ${x0 + 12} ${y0 + 12} L ${x0 + 12} ${y0}`} fill="none" stroke="#047857" strokeWidth="1.8" />
              {splitParts && (
                <>
                  <line x1={x0} y1={y0} x2={x0 + s} y2={y0 + s} stroke="#d97706" strokeWidth="2.5" strokeDasharray="6 4" />
                  <text x={x0 + s * 0.24} y={y0 + s * 0.74} className="font-math text-xs font-bold fill-amber-900">
                    S₁ = {formatNum(squareArea(a) / 2)}
                  </text>
                  <text x={x0 + s * 0.58} y={y0 + s * 0.34} className="font-math text-xs font-bold fill-amber-900">
                    S₂ = {formatNum(squareArea(a) / 2)}
                  </text>
                </>
              )}
              <text x={cx} y={y0 - 12} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {formatNum(a)} m
              </text>
              {showHandles && renderHandle(x0 + s, cy, 'resizeA', a, 'Tərəfi dəyiş', '#059669')}
            </g>
          );
        })()}

        {shape === 'rectangle' && (() => {
          const w = a * UNIT_PX;
          const ht = b * UNIT_PX;
          const x0 = cx - w / 2;
          const y0 = cy - ht / 2;
          const wholeCols = Math.floor(a);
          const wholeRows = Math.floor(b);
          return (
            <g>
              <rect x={x0} y={y0} width={w} height={ht} fill="rgba(234, 88, 12, 0.22)" stroke="#ea580c" strokeWidth="3" />
              {showUnitGrid && (
                <g stroke="rgba(15, 23, 42, 0.22)" strokeWidth="1">
                  {Array.from({ length: wholeCols }, (_, i) => {
                    const gx = x0 + (i + 1) * UNIT_PX;
                    if (gx >= x0 + w - 1) return null;
                    return <line key={`c${i}`} x1={gx} y1={y0} x2={gx} y2={y0 + ht} />;
                  })}
                  {Array.from({ length: wholeRows }, (_, i) => {
                    const gy = y0 + (i + 1) * UNIT_PX;
                    if (gy >= y0 + ht - 1) return null;
                    return <line key={`r${i}`} x1={x0} y1={gy} x2={x0 + w} y2={gy} />;
                  })}
                </g>
              )}
              <path d={`M ${x0} ${y0 + 12} L ${x0 + 12} ${y0 + 12} L ${x0 + 12} ${y0}`} fill="none" stroke="#c2410c" strokeWidth="1.8" />
              {splitParts && (
                <>
                  <line x1={x0} y1={y0 + ht} x2={x0 + w} y2={y0} stroke="#0284c7" strokeWidth="2.5" strokeDasharray="6 4" />
                  <text x={cx - w * 0.24} y={cy - ht * 0.12} className="font-math text-xs font-bold fill-sky-800">
                    S₁ = {formatNum(rectangleArea(a, b) / 2)}
                  </text>
                  <text x={cx + w * 0.06} y={cy + ht * 0.24} className="font-math text-xs font-bold fill-sky-800">
                    S₂ = {formatNum(rectangleArea(a, b) / 2)}
                  </text>
                </>
              )}
              <text x={cx} y={y0 - 12} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {formatNum(a)} m
              </text>
              <text x={x0 + w + 14} y={cy + 5} className="font-math text-sm font-bold fill-slate-800">
                b = {formatNum(b)} m
              </text>
              {showHandles && (
                <>
                  {renderHandle(x0 + w, cy, 'resizeA', a, 'Uzunluğu dəyiş', '#ea580c')}
                  {renderHandle(cx, y0 + ht, 'resizeB', b, 'Eni dəyiş', '#0284c7')}
                </>
              )}
            </g>
          );
        })()}

        {shape === 'triangle' && (() => {
          const w = a * UNIT_PX;
          const ht = h * UNIT_PX;
          const xL = cx - w / 2;
          const xR = cx + w / 2;
          const yBot = cy + ht / 2;
          const yTop = cy - ht / 2;
          const mx = (cx + xR) / 2;
          const my = (yTop + yBot) / 2;
          const pts = `${xL},${yBot} ${xR},${yBot} ${cx},${yTop}`;
          return (
            <g>
              <clipPath id="clipTri">
                <polygon points={pts} />
              </clipPath>
              {t > 0.01 && (
                <g transform={`rotate(${180 * t} ${mx} ${my})`} opacity={Math.min(1, t * 2)}>
                  <polygon
                    points={pts}
                    fill="rgba(245, 158, 11, 0.36)"
                    stroke="#d97706"
                    strokeWidth="2.5"
                    strokeDasharray="6 3"
                  />
                </g>
              )}
              <polygon points={pts} fill="rgba(37, 99, 235, 0.24)" stroke="#2563eb" strokeWidth="3" strokeLinejoin="round" />
              {showUnitGrid && t < 0.02 && (
                <rect x={xL} y={yTop} width={w} height={ht} fill="url(#innerUnitTile)" clipPath="url(#clipTri)" />
              )}
              <line x1={cx} y1={yTop} x2={cx} y2={yBot} stroke="#dc2626" strokeWidth="2.2" strokeDasharray="5 4" />
              <path d={`M ${cx} ${yBot - 11} L ${cx + 11} ${yBot - 11} L ${cx + 11} ${yBot}`} fill="none" stroke="#dc2626" strokeWidth="1.8" />
              {splitParts && (
                <text x={cx - w * 0.22} y={cy + 18} className="font-math text-xs font-bold fill-blue-900">
                  ½S = {formatNum(triangleArea(a, h) / 2)}
                </text>
              )}
              <text x={cx} y={yBot + 22} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {formatNum(a)} m
              </text>
              <text x={cx + 8} y={cy + 4} className="font-math text-sm font-bold fill-rose-600">
                h = {formatNum(h)} m
              </text>
              {showHandles && (
                <>
                  {renderHandle(xR, yBot, 'resizeA', a, 'Oturacağı dəyiş', '#2563eb')}
                  {renderHandle(cx, yTop, 'resizeH', h, 'Hündürlüyü dəyiş', '#dc2626')}
                </>
              )}
            </g>
          );
        })()}

        {shape === 'parallelogram' && (() => {
          const rad = (angleDeg * Math.PI) / 180;
          const rawShiftUnits = angleDeg >= 89.9 ? 0 : h / Math.tan(rad);
          const sideB = round2(h / Math.sin(rad));
          // Uniform scale so exact true angle alpha is ALWAYS geometrically faithful!
          const totalUnitsW = a + rawShiftUnits;
          const pxPerUnit = Math.min(UNIT_PX, 410 / Math.max(totalUnitsW, 1), 210 / Math.max(h, 1));
          const w = a * pxPerUnit;
          const ht = h * pxPerUnit;
          const shift = rawShiftUnits * pxPerUnit;
          const x1 = cx - (w + shift) / 2;
          const x2 = x1 + w;
          const yBot = cy + ht / 2;
          const yTop = cy - ht / 2;
          const cutX = x1 + shift;
          const canCutInside = shift <= w && shift > 1;
          const fullPts = `${x1},${yBot} ${x2},${yBot} ${x2 + shift},${yTop} ${cutX},${yTop}`;
          return (
            <g>
              <clipPath id="clipPara">
                <polygon points={fullPts} />
              </clipPath>
              {canCutInside ? (
                <>
                  <polygon
                    points={`${cutX},${yBot} ${x2},${yBot} ${x2 + shift},${yTop} ${cutX},${yTop}`}
                    fill="rgba(124, 58, 237, 0.24)"
                    stroke="#7c3aed"
                    strokeWidth="3"
                  />
                  {showUnitGrid && t < 0.02 && (
                    <rect x={x1} y={yTop} width={w + shift} height={ht} fill="url(#innerUnitTile)" clipPath="url(#clipPara)" />
                  )}
                  <g transform={`translate(${w * t}, 0)`}>
                    <polygon
                      points={`${x1},${yBot} ${cutX},${yBot} ${cutX},${yTop}`}
                      fill={t > 0.02 || splitParts ? 'rgba(245, 158, 11, 0.44)' : 'rgba(124, 58, 237, 0.24)'}
                      stroke={t > 0.02 || splitParts ? '#d97706' : '#7c3aed'}
                      strokeWidth="3"
                    />
                  </g>
                </>
              ) : (
                <>
                  <polygon points={fullPts} fill="rgba(124, 58, 237, 0.24)" stroke="#7c3aed" strokeWidth="3" />
                  {showUnitGrid && t < 0.02 && (
                    <rect x={x1} y={yTop} width={w + shift} height={ht} fill="url(#innerUnitTile)" clipPath="url(#clipPara)" />
                  )}
                  {/* Base extension line when height foot falls outside base */}
                  {shift > w && (
                    <line x1={x2} y1={yBot} x2={cutX} y2={yBot} stroke="#94a3b8" strokeWidth="1.6" strokeDasharray="4 3" />
                  )}
                </>
              )}
              <line x1={cutX} y1={yTop} x2={cutX} y2={yBot} stroke="#dc2626" strokeWidth="2.4" strokeDasharray="5 4" />
              <path d={`M ${cutX} ${yBot - 11} L ${cutX + 11} ${yBot - 11} L ${cutX + 11} ${yBot}`} fill="none" stroke="#dc2626" strokeWidth="1.8" />
              <text x={(x1 + x2) / 2} y={yBot + 22} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {formatNum(a)} m (α = {angleDeg}°)
              </text>
              <text x={cutX + 8} y={cy + 4} className="font-math text-sm font-bold fill-rose-600">
                h = {formatNum(h)} m
              </text>
              <text x={x2 + shift / 2 + 12} y={cy + 4} textAnchor="start" className="font-math text-xs font-bold fill-violet-700">
                b = {formatNum(sideB)} m
              </text>
              {showHandles && (
                <>
                  {renderHandle(x2, yBot, 'resizeA', a, 'Oturacağı dəyiş', '#7c3aed')}
                  {renderHandle(cutX, yTop, 'resizeH', h, 'Hündürlüyü dəyiş', '#dc2626')}
                </>
              )}
            </g>
          );
        })()}

        {shape === 'rhombus' && (() => {
          const d1Px = a * UNIT_PX;
          const d2Px = b * UNIT_PX;
          const xL = cx - d1Px / 2;
          const xR = cx + d1Px / 2;
          const yT = cy - d2Px / 2;
          const yB = cy + d2Px / 2;
          const pts = `${cx},${yT} ${xR},${cy} ${cx},${yB} ${xL},${cy}`;
          return (
            <g>
              {/* Bounding rectangle + 4 unfolding corner triangles proving S = (d1 × d2) / 2! */}
              {t > 0.01 && (
                <g opacity={Math.min(1, t * 1.8)}>
                  <rect
                    x={xL}
                    y={yT}
                    width={d1Px}
                    height={d2Px}
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />
                  {/* 4 duplicate triangles rotating 180° around each rhombus edge midpoint */}
                  <polygon
                    points={`${cx},${cy} ${xL},${cy} ${cx},${yT}`}
                    transform={`rotate(${180 * t} ${(xL + cx) / 2} ${(cy + yT) / 2})`}
                    fill="rgba(245, 158, 11, 0.34)"
                    stroke="#d97706"
                    strokeWidth="2"
                  />
                  <polygon
                    points={`${cx},${cy} ${xR},${cy} ${cx},${yT}`}
                    transform={`rotate(${-180 * t} ${(xR + cx) / 2} ${(cy + yT) / 2})`}
                    fill="rgba(245, 158, 11, 0.34)"
                    stroke="#d97706"
                    strokeWidth="2"
                  />
                  <polygon
                    points={`${cx},${cy} ${xL},${cy} ${cx},${yB}`}
                    transform={`rotate(${-180 * t} ${(xL + cx) / 2} ${(cy + yB) / 2})`}
                    fill="rgba(245, 158, 11, 0.34)"
                    stroke="#d97706"
                    strokeWidth="2"
                  />
                  <polygon
                    points={`${cx},${cy} ${xR},${cy} ${cx},${yB}`}
                    transform={`rotate(${180 * t} ${(xR + cx) / 2} ${(cy + yB) / 2})`}
                    fill="rgba(245, 158, 11, 0.34)"
                    stroke="#d97706"
                    strokeWidth="2"
                  />
                </g>
              )}
              <clipPath id="clipRhom">
                <polygon points={pts} />
              </clipPath>
              <polygon points={pts} fill="rgba(225, 29, 72, 0.22)" stroke="#e11d48" strokeWidth="3" />
              {showUnitGrid && t < 0.02 && (
                <rect x={xL} y={yT} width={d1Px} height={d2Px} fill="url(#innerUnitTile)" clipPath="url(#clipRhom)" />
              )}
              <line x1={xL} y1={cy} x2={xR} y2={cy} stroke="#0284c7" strokeWidth="2.2" strokeDasharray="5 4" />
              <line x1={cx} y1={yT} x2={cx} y2={yB} stroke="#059669" strokeWidth="2.2" strokeDasharray="5 4" />
              <path d={`M ${cx} ${cy - 10} L ${cx + 10} ${cy - 10} L ${cx + 10} ${cy}`} fill="none" stroke="#334155" strokeWidth="1.8" />
              {splitParts && (
                <text x={cx + d1Px * 0.14} y={cy - d2Px * 0.12} className="font-math text-xs font-bold fill-rose-800">
                  ¼S = {formatNum(rhombusAreaFromDiagonals(a, b) / 4)}
                </text>
              )}
              <text x={cx + d1Px / 4} y={cy + 16} textAnchor="middle" className="font-math text-xs font-bold fill-sky-700">
                d₁ = {formatNum(a)} m
              </text>
              <text x={cx + 8} y={cy - d2Px / 4} className="font-math text-xs font-bold fill-emerald-700">
                d₂ = {formatNum(b)} m
              </text>
              <text x={(xL + cx) / 2 - 10} y={(cy + yT) / 2 - 8} textAnchor="end" className="font-math text-xs font-bold fill-rose-700">
                tərəf = {formatNum(rhombusSideFromDiagonals(a, b))} m
              </text>
              {showHandles && (
                <>
                  {renderHandle(xR, cy, 'resizeA', a, 'Birinci diaqonalı dəyiş', '#0284c7')}
                  {renderHandle(cx, yB, 'resizeB', b, 'İkinci diaqonalı dəyiş', '#059669')}
                </>
              )}
            </g>
          );
        })()}

        {shape === 'trapezoid' && (() => {
          const botW = a * UNIT_PX;
          const topW = b * UNIT_PX;
          const ht = h * UNIT_PX;
          const yBot = cy + ht / 2;
          const yTop = cy - ht / 2;
          const xBL = cx - botW / 2;
          const xBR = cx + botW / 2;
          const xTL = cx - topW / 2;
          const xTR = cx + topW / 2;
          const mx = (xBR + xTR) / 2;
          const my = (yBot + yTop) / 2;
          const pts = `${xBL},${yBot} ${xBR},${yBot} ${xTR},${yTop} ${xTL},${yTop}`;
          return (
            <g>
              <clipPath id="clipTrap">
                <polygon points={pts} />
              </clipPath>
              {t > 0.01 && (
                <g transform={`rotate(${180 * t} ${mx} ${my})`} opacity={Math.min(1, t * 2)}>
                  <polygon
                    points={pts}
                    fill="rgba(14, 165, 233, 0.34)"
                    stroke="#0284c7"
                    strokeWidth="2.5"
                    strokeDasharray="6 3"
                  />
                </g>
              )}
              <polygon points={pts} fill="rgba(217, 119, 6, 0.24)" stroke="#d97706" strokeWidth="3" />
              {showUnitGrid && t < 0.02 && (
                <rect x={xBL} y={yTop} width={botW} height={ht} fill="url(#innerUnitTile)" clipPath="url(#clipTrap)" />
              )}
              <line x1={xTL} y1={yTop} x2={xTL} y2={yBot} stroke="#dc2626" strokeWidth="2.2" strokeDasharray="5 4" />
              <path d={`M ${xTL} ${yBot - 11} L ${xTL + 11} ${yBot - 11} L ${xTL + 11} ${yBot}`} fill="none" stroke="#dc2626" strokeWidth="1.8" />
              {splitParts && (
                <line x1={xTR} y1={yTop} x2={xTR} y2={yBot} stroke="#dc2626" strokeWidth="2" strokeDasharray="4 4" />
              )}
              <text x={cx} y={yTop - 12} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                b = {formatNum(b)} m
              </text>
              <text x={cx} y={yBot + 22} textAnchor="middle" className="font-math text-sm font-bold fill-slate-800">
                a = {formatNum(a)} m
              </text>
              <text x={xTL + 8} y={cy + 4} className="font-math text-sm font-bold fill-rose-600">
                h = {formatNum(h)} m
              </text>
              {showHandles && (
                <>
                  {renderHandle(xBR, yBot, 'resizeA', a, 'Alt oturacağı dəyiş', '#d97706')}
                  {renderHandle(xTL, yTop, 'resizeH', h, 'Hündürlüyü dəyiş', '#dc2626')}
                </>
              )}
            </g>
          );
        })()}

        {shape === 'circle' && (() => {
          const R = r * UNIT_PX;
          return (
            <g>
              <clipPath id="clipCircle">
                <circle cx={cx} cy={cy} r={R} />
              </clipPath>
              <circle cx={cx} cy={cy} r={R} fill="rgba(8, 145, 178, 0.22)" stroke="#0891b2" strokeWidth="3.2" />
              {showUnitGrid && (
                <rect x={cx - R} y={cy - R} width={R * 2} height={R * 2} fill="url(#innerUnitTile)" clipPath="url(#clipCircle)" />
              )}
              {splitParts && (
                <g stroke="#0891b2" strokeWidth="1.2" strokeOpacity="0.6">
                  {Array.from({ length: 8 }, (_, i) => {
                    const ang = (i * Math.PI) / 4;
                    return <line key={i} x1={cx} y1={cy} x2={cx + Math.cos(ang) * R} y2={cy + Math.sin(ang) * R} />;
                  })}
                </g>
              )}
              <circle cx={cx} cy={cy} r="3.5" fill="#0f172a" />
              <line x1={cx} y1={cy} x2={cx + R} y2={cy} stroke="#dc2626" strokeWidth="2.5" />
              <text x={cx + R / 2} y={cy - 10} textAnchor="middle" className="font-math text-sm font-bold fill-rose-600">
                r = {formatNum(r)} m
              </text>
              <text x={cx} y={cy + R + 22} textAnchor="middle" className="font-math text-xs font-semibold fill-slate-600">
                d = {formatNum(r * 2)} m
              </text>
              {showHandles && renderHandle(cx + R, cy, 'resizeR', r, 'Radiusu dəyiş', '#dc2626')}
            </g>
          );
        })()}

        {shape === 'compound' && (() => {
          const sqSideUnits = Math.min(b, 4);
          // Unified scale across all compound parts so rectangle, triangle, and square are strictly proportional!
          const totalUnitsW = a + (compoundHasSquare ? sqSideUnits : 0);
          const totalUnitsH = b + (compoundHasTriangle ? h : 0);
          const compScale = Math.min(20, 420 / Math.max(totalUnitsW, 1), 255 / Math.max(totalUnitsH, 1));
          const rw = a * compScale;
          const rh = b * compScale;
          const th = h * compScale;
          const sqSide = sqSideUnits * compScale;
          const totalPxW = rw + (compoundHasSquare ? sqSide : 0);
          const x0 = cx - totalPxW / 2;
          const yBot = cy + (compoundHasTriangle ? (rh + th) / 2 - 12 : rh / 2);
          const y0 = yBot - rh;
          return (
            <g>
              <rect x={x0} y={y0} width={rw} height={rh} fill="rgba(34, 197, 94, 0.26)" stroke="#16a34a" strokeWidth="3" />
              <text x={x0 + rw / 2} y={y0 + rh / 2 + 4} textAnchor="middle" className="font-math text-xs font-bold fill-emerald-900">
                S₁ = {formatNum(rectangleArea(a, b))} m²
              </text>
              <text x={x0 + rw / 2} y={yBot + 18} textAnchor="middle" className="font-math text-xs font-bold fill-slate-700">
                a = {formatNum(a)} m
              </text>
              <text x={x0 - 10} y={y0 + rh / 2 + 4} textAnchor="end" className="font-math text-xs font-bold fill-slate-700">
                b = {formatNum(b)} m
              </text>

              {compoundHasTriangle && (
                <g>
                  <polygon
                    points={`${x0},${y0} ${x0 + rw},${y0} ${x0 + rw / 2},${y0 - th}`}
                    fill="rgba(245, 158, 11, 0.28)"
                    stroke="#d97706"
                    strokeWidth="3"
                  />
                  <line x1={x0 + rw / 2} y1={y0 - th} x2={x0 + rw / 2} y2={y0} stroke="#dc2626" strokeWidth="2" strokeDasharray="5 4" />
                  <path d={`M ${x0 + rw / 2} ${y0 - 9} L ${x0 + rw / 2 + 9} ${y0 - 9} L ${x0 + rw / 2 + 9} ${y0}`} fill="none" stroke="#dc2626" strokeWidth="1.6" />
                  <text x={x0 + rw / 2 + 8} y={y0 - th * 0.45} textAnchor="start" className="font-math text-xs font-bold fill-rose-600">
                    h = {formatNum(h)} m
                  </text>
                  <text x={x0 + rw / 2 - 12} y={y0 - th * 0.28} textAnchor="end" className="font-math text-xs font-bold fill-amber-900">
                    S₂ = {formatNum(triangleArea(a, h))}
                  </text>
                </g>
              )}

              {compoundHasSquare && (
                <g>
                  <rect
                    x={x0 + rw}
                    y={yBot - sqSide}
                    width={sqSide}
                    height={sqSide}
                    fill="rgba(14, 165, 233, 0.28)"
                    stroke="#0284c7"
                    strokeWidth="3"
                  />
                  <text x={x0 + rw + sqSide / 2} y={yBot - sqSide / 2 + 4} textAnchor="middle" className="font-math text-xs font-bold fill-sky-900">
                    S₃ = {formatNum(squareArea(sqSideUnits))}
                  </text>
                  <text x={x0 + rw + sqSide / 2} y={yBot + 18} textAnchor="middle" className="font-math text-xs font-bold fill-sky-700">
                    c = {formatNum(sqSideUnits)} m
                  </text>
                </g>
              )}
            </g>
          );
        })()}
      </g>
    );
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-y-auto custom-scroll p-4 sm:p-6">
      <div className="max-w-6xl mx-auto w-full space-y-5">
        {/* Header & Shape Selector */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-sky-700">Real vaxtda interaktiv həndəsə tədqiqatı</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Həndəsə laboratoriyası
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200">
            {SHAPE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectShape(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                  shape === tab.id
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Two-Zone Educational Sandbox Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Zone: Interactive Coordinate Stage with Direct Drag Handles */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowUnitGrid((v) => !v);
                    onInteract();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    showUnitGrid ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  Vahid kvadratlar (1×1)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSplitParts((v) => !v);
                    onInteract();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    splitParts ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Scissors className="w-3.5 h-3.5" />
                  Hissələrə ayır
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOffset({ x: 0, y: 0 });
                  setRotation(0);
                  setProofProgress(0);
                  setProofPlaying(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Mərkəzə qaytar
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
              <svg
                ref={svgRef}
                viewBox="0 0 560 360"
                className="w-full h-auto cursor-grab active:cursor-grabbing touch-none select-none"
                onPointerDown={(e) => startDrag(e, 'move')}
                onPointerMove={onStagePointerMove}
                onPointerUp={onStagePointerUp}
                onPointerCancel={onStagePointerUp}
              >
                <defs>
                  <pattern id="unitSquareGrid" width={UNIT_PX} height={UNIT_PX} patternUnits="userSpaceOnUse">
                    <path d={`M ${UNIT_PX} 0 L 0 0 0 ${UNIT_PX}`} fill="none" stroke="#e2e8f0" strokeWidth="1" />
                  </pattern>
                  <pattern id="innerUnitTile" width={UNIT_PX} height={UNIT_PX} patternUnits="userSpaceOnUse">
                    <path d={`M ${UNIT_PX} 0 L 0 0 0 ${UNIT_PX}`} fill="none" stroke="rgba(15, 23, 42, 0.22)" strokeWidth="1" />
                  </pattern>
                </defs>
                {showUnitGrid && <rect x="0" y="0" width="560" height="360" fill="url(#unitSquareGrid)" />}
                {renderCanvasShape()}
              </svg>
              <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-600 bg-white/95 px-2.5 py-1 rounded-lg border border-slate-200">
                <Move className="w-3.5 h-3.5 text-sky-600" />
                <span>Fiquru sürüşdür və ya ağ nöqtələri çəkərək ölçünü canlı dəyiş · 1 dama = 1 m²</span>
              </div>
            </div>

            {/* Piece-Movement Formula Derivation Proof Bar */}
            {hasProof && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-amber-900">Hissələrin hərəkəti ilə düsturun isbatı</p>
                    <p className="text-xs text-amber-900 mt-0.5 leading-snug">{getProofStepText()}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (proofProgress >= 0.99) setProofProgress(0);
                      setProofPlaying((p) => !p);
                      onInteract();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                  >
                    {proofPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {proofPlaying ? 'Dayandır' : proofProgress > 0.95 ? 'Yenidən göstər' : 'Hərəkəti başlat'}
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(proofProgress * 100)}
                    onChange={(e) => {
                      setProofPlaying(false);
                      setProofProgress(Number(e.target.value) / 100);
                    }}
                    aria-label="İsbat animasiyası mərhələsi"
                    className="flex-1 accent-amber-600"
                  />
                  <span className="font-math text-xs font-bold text-amber-900 w-10 text-right">
                    {Math.round(proofProgress * 100)}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right Zone: Live Calculations & Dimension Sliders */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h3 className="text-base font-bold text-slate-900">Canlı hesablamalar</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-sky-50 p-3.5 border border-sky-100">
                  <div className="text-xs font-medium text-sky-700">Sahə (S)</div>
                  <div className="mt-1 font-math text-2xl font-bold text-sky-950">
                    {formatNum(metrics.area)} <span className="text-sm font-semibold">m²</span>
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3.5 border border-emerald-100">
                  <div className="text-xs font-medium text-emerald-700">
                    {shape === 'circle' ? 'Çevrə uzunluğu (C)' : 'Perimetr (P)'}
                  </div>
                  <div className="mt-1 font-math text-2xl font-bold text-emerald-950">
                    {formatNum(metrics.perimeter)} <span className="text-sm font-semibold">m</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1 text-xs font-math text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div>{metrics.areaFormula}</div>
                <div className="text-slate-500">{metrics.perimFormula}</div>
              </div>

              {guardNotice && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{guardNotice}</span>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h3 className="text-base font-bold text-slate-900">Ölçüləri və bucaqları dəyiş</h3>

              {shape !== 'circle' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>
                      {shape === 'rhombus'
                        ? 'Birinci diaqonal (d₁)'
                        : shape === 'square'
                        ? 'Tərəf (a)'
                        : 'Oturacaq / Uzunluq (a)'}
                    </span>
                    <span className="font-math text-sky-700">{formatNum(a)} m</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={12}
                    step={0.5}
                    value={a}
                    onChange={(e) => updateA(Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>
              )}

              {(shape === 'rectangle' || shape === 'rhombus' || shape === 'trapezoid' || shape === 'compound') && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>
                      {shape === 'rhombus'
                        ? 'İkinci diaqonal (d₂)'
                        : shape === 'trapezoid'
                        ? 'Üst oturacaq (b)'
                        : 'En (b)'}
                    </span>
                    <span className="font-math text-sky-700">{formatNum(b)} m</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    step={0.5}
                    value={b}
                    onChange={(e) => updateB(Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>
              )}

              {(shape === 'triangle' || shape === 'parallelogram' || shape === 'trapezoid' || shape === 'compound') && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Hündürlük (h)</span>
                    <span className="font-math text-rose-600">{formatNum(h)} m</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={9}
                    step={0.5}
                    value={h}
                    onChange={(e) => updateH(Number(e.target.value))}
                    className="w-full accent-rose-600"
                  />
                </div>
              )}

              {shape === 'parallelogram' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>İti bucaq (α) · Yan tərəf b = {formatNum(round2(h / Math.sin((angleDeg * Math.PI) / 180)))} m</span>
                    <span className="font-math text-violet-700">{angleDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={45}
                    max={90}
                    step={1}
                    value={angleDeg}
                    onChange={(e) => {
                      setAngleDeg(Number(e.target.value));
                      onInteract();
                    }}
                    className="w-full accent-violet-600"
                  />
                </div>
              )}

              {shape === 'circle' && (
                <>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>Radius (r)</span>
                      <span className="font-math text-sky-700">{formatNum(r)} m</span>
                    </div>
                    <input
                      type="range"
                      min={1.5}
                      max={5.5}
                      step={0.5}
                      value={r}
                      onChange={(e) => updateRadius(Number(e.target.value))}
                      className="w-full accent-sky-600"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>Diametr (d = 2 × r)</span>
                      <span className="font-math text-cyan-700">{formatNum(r * 2)} m</span>
                    </div>
                    <input
                      type="range"
                      min={3}
                      max={11}
                      step={1}
                      value={r * 2}
                      onChange={(e) => updateDiameter(Number(e.target.value))}
                      className="w-full accent-cyan-600"
                    />
                  </div>
                </>
              )}

              {shape === 'compound' && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Combine className="w-4 h-4 text-sky-600" />
                    Fiqurları birləşdir
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCompoundHasTriangle((v) => !v)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        compoundHasTriangle
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {compoundHasTriangle ? 'Üçbucaq dam: Açıq' : 'Üçbucaq dam: Bağlı'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompoundHasSquare((v) => !v)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        compoundHasSquare
                          ? 'bg-sky-50 border-sky-300 text-sky-900'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {compoundHasSquare ? 'Kvadrat qanad: Açıq' : 'Kvadrat qanad: Bağlı'}
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Fiquru döndər</span>
                  <span className="font-math text-slate-800">{rotation}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={15}
                  value={rotation}
                  onChange={(e) => {
                    setRotation(Number(e.target.value));
                    onInteract();
                  }}
                  className="w-full accent-slate-700"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
