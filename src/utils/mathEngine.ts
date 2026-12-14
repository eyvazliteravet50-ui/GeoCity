/**
 * Deterministic mathematical computation engine for 7th–8th grade plane geometry.
 * All geometry verification and live lab metrics run purely deterministically here.
 */

export const PI_APPROX = 3.14;

/**
 * Parses a decimal string accepting BOTH Azerbaijani comma (",") and dot (".").
 * Returns NaN if invalid.
 */
export function parseDecimalInput(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return Number.NaN;
  }
  return Number.parseFloat(cleaned);
}

/**
 * Formats a number in clean Azerbaijani-friendly style (up to 2 decimals, no trailing zeros).
 */
export function formatNum(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * Math.pow(10, maxDecimals)) / Math.pow(10, maxDecimals);
  return rounded.toString().replace('.', ',');
}

/**
 * Deterministic answer checker with configurable tolerance.
 */
export function isNumericAnswerCorrect(
  userInput: string,
  expected: number,
  tolerance = 0.05
): { valid: boolean; correct: boolean; parsed: number } {
  const parsed = parseDecimalInput(userInput);
  if (Number.isNaN(parsed)) {
    return { valid: false, correct: false, parsed };
  }
  return {
    valid: true,
    correct: Math.abs(parsed - expected) <= tolerance,
    parsed,
  };
}

// --- Plane Figure Deterministic Formulas ---

export function rectangleArea(a: number, b: number): number {
  return round2(a * b);
}

export function rectanglePerimeter(a: number, b: number): number {
  return round2(2 * (a + b));
}

export function squareArea(a: number): number {
  return round2(a * a);
}

export function squarePerimeter(a: number): number {
  return round2(4 * a);
}

export function triangleArea(base: number, height: number): number {
  return round2((base * height) / 2);
}

export function trianglePerimeter(a: number, b: number, c: number): number {
  return round2(a + b + c);
}

export function isValidTriangle(a: number, b: number, c: number): boolean {
  return a > 0 && b > 0 && c > 0 && a + b > c && a + c > b && b + c > a;
}

export function parallelogramArea(base: number, height: number): number {
  return round2(base * height);
}

export function parallelogramPerimeter(a: number, b: number): number {
  return round2(2 * (a + b));
}

export function rhombusAreaFromDiagonals(d1: number, d2: number): number {
  return round2((d1 * d2) / 2);
}

export function rhombusSideFromDiagonals(d1: number, d2: number): number {
  return round2(Math.hypot(d1 / 2, d2 / 2));
}

export function rhombusPerimeterFromDiagonals(d1: number, d2: number): number {
  return round2(4 * Math.hypot(d1 / 2, d2 / 2));
}

export function trapezoidArea(a: number, b: number, h: number): number {
  return round2(((a + b) / 2) * h);
}

export function isoscelesTrapezoidPerimeter(a: number, b: number, h: number): number {
  const leg = Math.hypot(Math.abs(a - b) / 2, h);
  return round2(a + b + 2 * leg);
}

export function circleArea(r: number, pi = PI_APPROX): number {
  return round2(pi * r * r);
}

export function circleCircumference(r: number, pi = PI_APPROX): number {
  return round2(2 * pi * r);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Helper to generate deterministic shuffled unique options where distractors
 * have identical numeric formatting so the correct answer cannot be guessed visually.
 */
export function buildChoiceOptions(
  correctValue: number,
  wrongValues: number[],
  unit: string
): { id: string; label: string; isCorrect: boolean }[] {
  const uniqueWrongs: number[] = [];
  for (const w of wrongValues) {
    const rw = round2(w);
    if (
      Number.isFinite(rw) &&
      rw > 0 &&
      Math.abs(rw - round2(correctValue)) > 0.01 &&
      !uniqueWrongs.some((u) => Math.abs(u - rw) <= 0.01)
    ) {
      uniqueWrongs.push(rw);
    }
    if (uniqueWrongs.length === 3) break;
  }

  // Fallback realistic nearby values if any distractor collided
  let step = Math.max(2, Math.round(correctValue * 0.15));
  while (uniqueWrongs.length < 3) {
    const candidate = round2(correctValue + step);
    if (!uniqueWrongs.some((u) => Math.abs(u - candidate) <= 0.01)) {
      uniqueWrongs.push(candidate);
    }
    step += Math.max(3, Math.round(correctValue * 0.12));
  }

  const raw = [
    { id: 'opt_correct', label: `${formatNum(correctValue)} ${unit}`, isCorrect: true },
    ...uniqueWrongs.map((val, idx) => ({
      id: `opt_wrong_${idx}`,
      label: `${formatNum(val)} ${unit}`,
      isCorrect: false,
    })),
  ];

  // Fisher-Yates shuffle
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw;
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pickOne<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
