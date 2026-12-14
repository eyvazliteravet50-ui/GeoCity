import { Difficulty, MissionTask } from '../types';
import {
  PI_APPROX,
  buildChoiceOptions,
  circleArea,
  circleCircumference,
  formatNum,
  parallelogramArea,
  pickOne,
  randInt,
  rectangleArea,
  rectanglePerimeter,
  rhombusAreaFromDiagonals,
  round2,
  squareArea,
  squarePerimeter,
  trapezoidArea,
  triangleArea,
} from '../utils/mathEngine';

function scaleRange(diff: Difficulty, easy: [number, number], med: [number, number], hard: [number, number]): number {
  const [min, max] = diff === 'easy' ? easy : diff === 'medium' ? med : hard;
  return randInt(min, max);
}

/**
 * Generates a fresh randomized sequence of deterministic tasks for each of the 10 missions.
 * Numbers regenerate every time a mission starts; distractors reflect real student errors.
 */
export function generateMissionTasks(missionId: number, difficulty: Difficulty): MissionTask[] {
  switch (missionId) {
    case 1:
      return buildMission1Rectangle(difficulty);
    case 2:
      return buildMission2Square(difficulty);
    case 3:
      return buildMission3Triangle(difficulty);
    case 4:
      return buildMission4Parallelogram(difficulty);
    case 5:
      return buildMission5Trapezoid(difficulty);
    case 6:
      return buildMission6Circle(difficulty);
    case 7:
      return buildMission7Rhombus(difficulty);
    case 8:
      return buildMission8Compound(difficulty);
    case 9:
      return buildMission9LinesAngles(difficulty);
    case 10:
    default:
      return buildMission10Master(difficulty);
  }
}

// MISSIYA 1: Yaşayış evi – Düzbucaqlı
function buildMission1Rectangle(diff: Difficulty): MissionTask[] {
  const b = scaleRange(diff, [4, 7], [5, 10], [7, 13]);
  const aRaw = scaleRange(diff, [6, 10], [9, 15], [12, 22]);
  const a = aRaw <= b ? b + randInt(2, 4) : aRaw; // Always ensure uzunluq (a) > en (b)
  const area = rectangleArea(a, b);
  const perim = rectanglePerimeter(a, b);

  // Task 1: Formula selection
  const t1: MissionTask = {
    id: `m1_t1_${a}_${b}`,
    kind: 'formula',
    kindLabel: 'Düsturu seç',
    prompt: 'Yaşayış evinin düzbucaqlı formalı bünövrəsinin sahəsini (S) tapmaq üçün hansı düsturdan istifadə edərik?',
    diagram: {
      shape: 'rectangle',
      params: { a, b, showGrid: 1 },
    },
    options: [
      { id: 'f1', label: 'S = a × b', isCorrect: true },
      { id: 'f2', label: 'S = 2 × (a + b)', isCorrect: false },
      { id: 'f3', label: 'S = (a × b) / 2', isCorrect: false },
      { id: 'f4', label: 'S = a + b + a', isCorrect: false },
    ].sort(() => Math.random() - 0.5),
    hints: {
      visual: 'Şəkildəki 1×1 vahid kvadratlara bax: uzunluq boyunca a, en boyunca b cərgə kvadrat düzülüb.',
      formula: 'Düzbucaqlının sahəsi uzunluqla enin hasilinə bərabərdir: S = a × b.',
      firstStep: `Burada uzunluq a = ${a} m və en b = ${b} m olduğu üçün onları bir-birinə vurmaq lazımdır.`,
    },
    successMessage: 'Əla! Düzbucaqlının sahə düsturunu dəqiq seçdin!',
  };

  // Task 2: Numeric area or missing side (in hard mode)
  const isHardMissing = diff === 'hard';
  const t2: MissionTask = isHardMissing
    ? {
        id: `m1_t2_hard_${a}_${b}`,
        kind: 'numeric',
        kindLabel: 'Ədədi cavab (Çatışmayan ölçü)',
        prompt: `Yaşayış evinin düzbucaqlı torpaq sahəsi S = ${area} m², uzunluğu isə a = ${a} m-dir. Evin eni (b) neçə metr olmalıdır?`,
        diagram: {
          shape: 'rectangle',
          params: { a, b: '?', area },
        },
        correctNumeric: b,
        numericUnit: 'm',
        numericTolerance: 0.05,
        commonMistakes: [
          {
            value: area * a,
            message: 'Çatışmayan tərəfi tapmaq üçün sahəni uzunluğa vurmaq deyil, bölmək lazımdır: b = S ÷ a.',
          },
          {
            value: area - a,
            message: 'Çıxma deyil, bölmə əməli tətbiq olunur: çünki S = a × b ⇒ b = S ÷ a.',
          },
        ],
        hints: {
          visual: 'Ümumi sahə uzunluqla enin hasilidir. Eni tapmaq üçün sahəni uzunluğa böl.',
          formula: 'S = a × b ⇒ b = S ÷ a',
          firstStep: `b = ${area} ÷ ${a} hesabını yerinə yetir.`,
          workedExample: 'Nümunə: S = 24 m², a = 6 m olarsa, b = 24 ÷ 6 = 4 m.',
        },
        simplerFallback: {
          id: 'm1_t2_simple',
          kind: 'numeric',
          kindLabel: 'Sadələşdirilmiş tapşırıq',
          prompt: 'Uzunluğu 5 m, eni 4 m olan düzbucaqlı otağın sahəsini hesabla (m²).',
          diagram: { shape: 'rectangle', params: { a: 5, b: 4, showGrid: 1 } },
          correctNumeric: 20,
          numericUnit: 'm²',
          numericTolerance: 0.05,
          hints: {
            visual: '5 sütun və 4 sətir vahid kvadrat var.',
            formula: 'S = a × b',
            firstStep: 'S = 5 × 4',
          },
          successMessage: 'Afərin! İndi düzbucaqlının sahəsini tam anladın!',
        },
        successMessage: 'Super! Çatışmayan eni dəqiq tapdın!',
      }
    : {
        id: `m1_t2_${a}_${b}`,
        kind: 'numeric',
        kindLabel: 'Ədədi cavab',
        prompt: `Evin torpaq sahəsinin uzunluğu ${a} m, eni isə ${b} m-dir. Torpaq sahəsinin sahəsini (m² ilə) hesabla.`,
        diagram: {
          shape: 'rectangle',
          params: { a, b, showGrid: diff === 'easy' ? 1 : 0 },
        },
        correctNumeric: area,
        numericUnit: 'm²',
        numericTolerance: 0.05,
        commonMistakes: [
          {
            value: perim,
            message: `Sən perimetri (2 × (${a} + ${b}) = ${perim} m) hesablamısan! Sahə üçün uzunluğu enə vur: S = a × b.`,
          },
          {
            value: a + b,
            message: 'Tərəfləri toplamaq deyil, bir-birinə vurmaq lazımdır: S = a × b.',
          },
        ],
        hints: {
          visual: `Torpağın içini ${a} sütun və ${b} sətir 1 m²-lik plitələrlə örtürük.`,
          formula: 'S = a × b',
          firstStep: `S = ${a} × ${b} hasilini hesabla.`,
          workedExample: 'Nümunə: a = 5 m, b = 3 m olarsa, S = 5 × 3 = 15 m².',
        },
        simplerFallback: {
          id: 'm1_t2_easy_fb',
          kind: 'numeric',
          kindLabel: 'Sadələşdirilmiş tapşırıq',
          prompt: 'Uzunluğu 6 m, eni 3 m olan kiçik eyvanın sahəsini hesabla (m²).',
          diagram: { shape: 'rectangle', params: { a: 6, b: 3, showGrid: 1 } },
          correctNumeric: 18,
          numericUnit: 'm²',
          numericTolerance: 0.05,
          hints: {
            visual: '6 × 3 = 18 kvadrat metr.',
            formula: 'S = a × b',
            firstStep: '6-nı 3-ə vur.',
          },
          successMessage: 'Əla! Düzbucaqlının sahəsini düzgün hesabladın!',
        },
        successMessage: 'Əla! Düzbucaqlının sahəsini düzgün hesabladın!',
      };

  // Task 3: Find the error / Word problem
  const wrongStudentArea = perim;
  const t3: MissionTask = {
    id: `m1_t3_${a}_${b}`,
    kind: 'find_error',
    kindLabel: 'Səhvi tap',
    prompt: `Bir köməkçi usta ${a} m × ${b} m ölçülü evin sahəsini "${wrongStudentArea} m²" hesablayıb. Usta hansı səhvi edib və düzgün cavab nədir?`,
    diagram: {
      shape: 'rectangle',
      params: { a, b },
    },
    options: [
      { id: 'e1', label: `Perimetri hesablayıb; düzgün sahə ${area} m²-dir`, isCorrect: true },
      { id: 'e2', label: `Tərəfləri yarıya bölüb; düzgün sahə ${a + b} m²-dir`, isCorrect: false },
      { id: 'e3', label: `Düzgün hesablayıb; sahə həqiqətən ${wrongStudentArea} m²-dir`, isCorrect: false },
      { id: 'e4', label: `Eni iki dəfə vurub; düzgün sahə ${area * 2} m²-dir`, isCorrect: false },
    ].sort(() => Math.random() - 0.5),
    hints: {
      visual: `Diqqət et: 2 × (${a} + ${b}) = ${perim}. Bu, evin kənar uzunluğu, yəni perimetridir!`,
      formula: 'Perimetr P = 2 × (a + b), Sahə S = a × b.',
      firstStep: `Düzgün sahə üçün ${a} × ${b} = ${area} m² hesablanmalıdır.`,
    },
    successMessage: 'Bəli! Səhvi dərhal aşkar etdin. Kran işə düşür, ev inşa olunur!',
  };

  return [t1, t2, t3];
}

// MISSIYA 2: Məktəb bağı – Kvadrat
function buildMission2Square(diff: Difficulty): MissionTask[] {
  const a = scaleRange(diff, [5, 9], [8, 16], [12, 24]);
  const perim = squarePerimeter(a);
  const area = squareArea(a);

  const t1: MissionTask = {
    id: `m2_t1_${a}`,
    kind: 'word_problem',
    kindLabel: 'Gündəlik həyat məsələsi',
    prompt: `Kvadrat formalı məktəb bağının bir tərəfi ${a} m-dir. Bağın ətrafına tam hasar çəkmək üçün neçə metr hasar lazımdır?`,
    diagram: {
      shape: 'square',
      params: { a, highlightBorder: 1 },
    },
    options: buildChoiceOptions(perim, [area, a * 2, a * 3], 'm'),
    hints: {
      visual: 'Hasar bağın yalnız 4 xarici kənarı boyunca çəkilir — bütün 4 tərəf eyni uzunluqdadır.',
      formula: 'Kvadratın perimetri: P = 4 × a',
      firstStep: `P = 4 × ${a} hesabını apar.`,
    },
    successMessage: 'Mükəmməl! Hasarın uzunluğunu — yəni perimetri dəqiq tapdın!',
  };

  const gate = diff === 'easy' ? 2 : randInt(2, 4);
  const fenceWithGate = perim - gate;
  const t2: MissionTask = {
    id: `m2_t2_${a}_${gate}`,
    kind: 'numeric',
    kindLabel: 'Ədədi cavab',
    prompt:
      diff === 'easy'
        ? `Tərəfi ${a} m olan kvadrat bağın bütün 4 tərəfinin ümumi uzunluğunu (perimetrini) daxil et.`
        : `Tərəfi ${a} m olan kvadrat bağın ətrafına hasar çəkilir, lakin giriş üçün ${gate} m enində darvaza yeri açıq saxlanılır. Neçə metr hasar materialı lazımdır?`,
    diagram: {
      shape: 'square',
      params: { a, gate: diff === 'easy' ? 0 : gate },
    },
    correctNumeric: diff === 'easy' ? perim : fenceWithGate,
    numericUnit: 'm',
    numericTolerance: 0.05,
    commonMistakes:
      diff === 'easy'
        ? [
            {
              value: area,
              message: `Sən sahəni (${a} × ${a} = ${area} m²) tapmısan! Perimetr üçün 4 tərəfi topla: P = 4 × ${a}.`,
            },
          ]
        : [
            {
              value: perim,
              message: `Tam perimetri (${perim} m) düz tapdın, amma ${gate} m-lik darvaza yerini çıxmağı unutdun!`,
            },
            {
              value: area,
              message: `Sən sahəni (a²) hesablamısan. Hasar üçün əvvəlcə perimetri (4 × a) tap, sonra darvazanı çıx!`,
            },
          ],
    hints: {
      visual:
        diff === 'easy'
          ? 'Kvadratın 4 bərabər tərəfini topla.'
          : `Əvvəlcə tam perimetri (4 × ${a}) tap, sonra ${gate} m-lik darvaza hissəsini çıx.`,
      formula: diff === 'easy' ? 'P = 4 × a' : 'Hasar = (4 × a) − darvaza',
      firstStep:
        diff === 'easy'
          ? `P = 4 × ${a}`
          : `Tam perimetr 4 × ${a} = ${perim} m. İndi ${perim} − ${gate} hesabla.`,
      workedExample:
        diff === 'easy'
          ? 'Nümunə: a = 6 m olarsa, P = 4 × 6 = 24 m.'
          : 'Nümunə: a = 7 m, darvaza 2 m olarsa, Hasar = (4 × 7) − 2 = 26 m.',
    },
    simplerFallback: {
      id: 'm2_t2_fb',
      kind: 'numeric',
      kindLabel: 'Sadələşdirilmiş tapşırıq',
      prompt: 'Tərəfi 5 m olan kvadrat gül ləyinin perimetrini tap (m).',
      diagram: { shape: 'square', params: { a: 5 } },
      correctNumeric: 20,
      numericUnit: 'm',
      numericTolerance: 0.05,
      hints: {
        visual: '5 + 5 + 5 + 5 = 20 m.',
        formula: 'P = 4 × a',
        firstStep: '4 × 5 = 20',
      },
      successMessage: 'Əla! Kvadratın perimetrini artıq rahatlıqla tapırsan!',
    },
    successMessage: 'Afərin! Məktəb bağının hasarı, ağacları və oturacaqları hazırdır!',
  };

  // Task 3: Compare two gardens
  const sqSide = scaleRange(diff, [6, 8], [7, 10], [8, 12]);
  const rectA = sqSide + 2;
  const rectB = sqSide - 2;
  const t3: MissionTask = {
    id: `m2_t3_${sqSide}`,
    kind: 'compare',
    kindLabel: 'Fiqurları müqayisə et',
    prompt: `A bağı tərəfi ${sqSide} m olan kvadrat, B bağı isə ${rectA} m × ${rectB} m ölçülü düzbucaqlıdır. Hansının sahəsi daha böyükdür?`,
    diagram: {
      shape: 'compare_pair',
      params: { leftType: 'square', leftA: sqSide, rightType: 'rectangle', rightA: rectA, rightB: rectB },
    },
    options: [
      { id: 'c1', label: `A bağı daha böyükdür (${sqSide * sqSide} m² > ${rectA * rectB} m²)`, isCorrect: true },
      { id: 'c2', label: `B bağı daha böyükdür (${rectA * rectB} m² > ${sqSide * sqSide} m²)`, isCorrect: false },
      { id: 'c3', label: `İkisinin də sahəsi eynidir (${sqSide * 4} m²)`, isCorrect: false },
      { id: 'c4', label: `Müqayisə etmək üçün hündürlük çatmır`, isCorrect: false },
    ].sort(() => Math.random() - 0.5),
    hints: {
      visual: 'İkisinin perimetri bərabərdir, amma sahələri fərqlidir! Hər ikisinin sahəsini ayrı hesabla.',
      formula: 'S_kvadrat = a²  və  S_düzbucaqlı = a × b',
      firstStep: `A bağı: ${sqSide} × ${sqSide} = ${sqSide * sqSide} m². B bağı: ${rectA} × ${rectB} = ${rectA * rectB} m².`,
    },
    successMessage: 'Super müşahidə! Eyni perimetrdə kvadrat daha böyük sahə tutur!',
  };

  return [t1, t2, t3];
}

// MISSIYA 3: Kitabxana – Üçbucaq
function buildMission3Triangle(diff: Difficulty): MissionTask[] {
  const base = scaleRange(diff, [6, 10], [8, 16], [10, 20]);
  const height = scaleRange(diff, [4, 8], [6, 12], [7, 15]);
  // Ensure clean number or .5
  const area = triangleArea(base, height);

  const targetArea = diff === 'easy' ? 24 : diff === 'medium' ? 36 : 45;

  // Task 1: Interactive roof design (adjust base & height interactively!)
  const t1: MissionTask = {
    id: `m3_t1_design_${targetArea}`,
    kind: 'design',
    kindLabel: 'İnteraktiv layihələndirmə',
    prompt: `Kitabxananın üçbucaq damının oturacağını (a) və hündürlüyünü (h) sürüşdürərək sahəsi tam ${targetArea} m² olan dam layihələndir!`,
    diagram: {
      shape: 'triangle',
      params: { a: 8, h: 4 },
      interactiveSliders: [
        { key: 'a', label: 'Oturacaq (a)', min: 4, max: 18, step: 1, unit: 'm' },
        { key: 'h', label: 'Hündürlük (h)', min: 2, max: 14, step: 1, unit: 'm' },
      ],
    },
    designConfig: {
      mode: 'triangle_roof',
      targetArea,
    },
    hints: {
      visual: 'Oturacağı və hündürlüyü elə seç ki, hasillərinin yarısı hədəf sahəyə bərabər olsun.',
      formula: 'S = (a × h) / 2 ⇒ a × h = 2 × S',
      firstStep: `a × h = ${targetArea * 2} olmalıdır. Məsələn, a = ${targetArea === 24 ? 8 : targetArea === 36 ? 12 : 10} seçib h-ı tap!`,
    },
    successMessage: `Əla memar işi! Sahəsi ${targetArea} m² olan kitabxana damını qurdun!`,
  };

  // Task 2: Numeric area calculation
  const t2: MissionTask = {
    id: `m3_t2_${base}_${height}`,
    kind: 'numeric',
    kindLabel: 'Ədədi cavab',
    prompt: `Kitabxananın əsas fasadındakı üçbucaq alınlığın oturacağı a = ${base} m, hündürlüyü h = ${height} m-dir. Onun sahəsini (m²) hesabla.`,
    diagram: {
      shape: 'triangle',
      params: { a: base, h: height },
    },
    correctNumeric: area,
    numericUnit: 'm²',
    numericTolerance: 0.05,
    commonMistakes: [
      {
        value: base * height,
        message: `Diqqət! ${base} × ${height} = ${base * height} düzbucaqlının sahəsidir. Üçbucaq onun yarısı olduğu üçün 2-yə bölməyi unutma!`,
      },
      {
        value: base + height,
        message: 'Oturacaqla hündürlüyü toplamaq olmaz: onları vurub 2-yə bölməlisən: S = (a × h) / 2.',
      },
    ],
    hints: {
      visual: 'Üçbucaq eyni oturacaqlı və hündürlüklü düzbucaqlının tam yarısıdır.',
      formula: 'S = (a × h) / 2',
      firstStep: `Əvvəlcə ${base} × ${height} = ${base * height} tap, sonra 2-yə böl.`,
      workedExample: 'Nümunə: a = 8 m, h = 5 m olarsa, S = (8 × 5) ÷ 2 = 40 ÷ 2 = 20 m².',
    },
    simplerFallback: {
      id: 'm3_t2_fb',
      kind: 'numeric',
      kindLabel: 'Sadələşdirilmiş tapşırıq',
      prompt: 'Oturacağı 6 m, hündürlüyü 4 m olan üçbucağın sahəsini hesabla (m²).',
      diagram: { shape: 'triangle', params: { a: 6, h: 4 } },
      correctNumeric: 12,
      numericUnit: 'm²',
      numericTolerance: 0.05,
      hints: {
        visual: '6 × 4 = 24, yarısı 12.',
        formula: 'S = (a × h) / 2',
        firstStep: '(6 × 4) ÷ 2 = 12',
      },
      successMessage: 'Əla! Üçbucağın sahə düsturunu mənimsədin!',
    },
    successMessage: 'Düzgündür! Kitabxananın üçbucaq damı quraşdırılır!',
  };

  // Task 3: Match pairs
  const t3: MissionTask = {
    id: `m3_t3_match`,
    kind: 'match',
    kindLabel: 'Uyğunlaşdır (Sürüklə / Seç)',
    prompt: 'Üçbucaq anlayışlarını onların düzgün izahı ilə uyğunlaşdır:',
    diagram: {
      shape: 'triangle',
      params: { a: 10, h: 6 },
    },
    matchPairs: [
      { id: 'p1', left: 'Hündürlük (h)', right: 'Təpədən oturacağa perpendikulyar parça' },
      { id: 'p2', left: 'Üçbucağın sahəsi', right: '(a × h) / 2' },
      { id: 'p3', left: 'Bucaqların cəmi', right: '180°' },
    ],
    hints: {
      visual: 'Şəkildə qırıq xətlə göstərilən 90°-li xətt hündürlükdür.',
      formula: 'S = (a × h) / 2 və bucaqların cəmi 180°.',
      firstStep: '"Hündürlük (h)" anlayışını "perpendikulyar parça" ilə birləşdir.',
    },
    successMessage: 'Möhtəşəm! Bütün üçbucaq xassələrini dəqiq uyğunlaşdırdın!',
  };

  return [t1, t2, t3];
}

// MISSIYA 4: İdman meydançası – Paraleloqram
function buildMission4Parallelogram(diff: Difficulty): MissionTask[] {
  const a = scaleRange(diff, [7, 11], [9, 15], [12, 20]);
  const h = scaleRange(diff, [4, 7], [5, 9], [6, 12]);
  const sideB = h + randInt(2, 4); // slanted side is ALWAYS > height
  const area = parallelogramArea(a, h);

  // Task 1: Distinguish height vs slanted side!
  const t1: MissionTask = {
    id: `m4_t1_${a}_${h}_${sideB}`,
    kind: 'dimensions',
    kindLabel: 'Ölçüləri müəyyən et',
    prompt: `İdman meydançasının oturacağı a = ${a} m, maili yan tərəfi b = ${sideB} m, hündürlüyü isə h = ${h} m-dir. Sahəni tapmaq üçün hansı iki ölçünü bir-birinə vurmalıyıq?`,
    diagram: {
      shape: 'parallelogram',
      params: { a, b: sideB, h },
    },
    options: [
      { id: 'p1', label: `Oturacaq (${a} m) və hündürlük (${h} m)`, isCorrect: true },
      { id: 'p2', label: `Oturacaq (${a} m) və yan tərəf (${sideB} m)`, isCorrect: false },
      { id: 'p3', label: `Yan tərəf (${sideB} m) və hündürlük (${h} m)`, isCorrect: false },
      { id: 'p4', label: `Bütün dörd tərəfin uzunluğu (${a} və ${sideB})`, isCorrect: false },
    ].sort(() => Math.random() - 0.5),
    hints: {
      visual: 'Paraleloqramın bir kənar üçbucağını kəsib o biri tərəfə köçürəndə eni h olan düzbucaqlı alınır!',
      formula: 'S = a × h (yan tərəf b sahə düsturunda iştirak etmir)',
      firstStep: `Düz bucaq (90°) işarəsi olan xətt hündürlükdür: h = ${h} m.`,
    },
    successMessage: 'Bəli! Hündürlüklə maili yan tərəfin fərqini əla ayırd etdin!',
  };

  // Task 2: Numeric area
  const t2: MissionTask = {
    id: `m4_t2_${a}_${h}`,
    kind: 'numeric',
    kindLabel: 'Ədədi cavab',
    prompt: `Oturacağı ${a} m, yan tərəfi ${sideB} m və hündürlüyü ${h} m olan paraleloqram formalı meydançanın sahəsini (m²) hesabla.`,
    diagram: {
      shape: 'parallelogram',
      params: { a, b: sideB, h },
    },
    correctNumeric: area,
    numericUnit: 'm²',
    numericTolerance: 0.05,
    commonMistakes: [
      {
        value: a * sideB,
        message: `Diqqət! Maili yan tərəfi (b = ${sideB} m) vurmusan! Sahə üçün 90°-li hündürlüyü (h = ${h} m) vur: S = ${a} × ${h}.`,
      },
      {
        value: (a * h) / 2,
        message: 'Paraleloqram üçbucaq deyil — burada 2-yə bölmək lazım deyil! Düstur: S = a × h.',
      },
      {
        value: 2 * (a + sideB),
        message: 'Sən perimetri hesablamısan. Sahə üçün oturacağı hündürlüyə vur: S = a × h.',
      },
    ],
    hints: {
      visual: `Yan tərəf (${sideB} m) yalnız perimetr üçündür. Sahə üçün ${a} m və ${h} m istifadə olunur.`,
      formula: 'S = a × h',
      firstStep: `S = ${a} × ${h} hesabını yerinə yetir.`,
      workedExample: 'Nümunə: a = 9 m, b = 6 m, h = 4 m olarsa, S = 9 × 4 = 36 m² (b istifadə olunmur).',
    },
    simplerFallback: {
      id: 'm4_t2_fb',
      kind: 'numeric',
      kindLabel: 'Sadələşdirilmiş tapşırıq',
      prompt: 'Oturacağı 7 m, hündürlüyü 4 m olan paraleloqramın sahəsini hesabla (m²).',
      diagram: { shape: 'parallelogram', params: { a: 7, b: 5, h: 4 } },
      correctNumeric: 28,
      numericUnit: 'm²',
      numericTolerance: 0.05,
      hints: {
        visual: '7 × 4 = 28 m².',
        formula: 'S = a × h',
        firstStep: '7-ni 4-ə vur.',
      },
      successMessage: 'Afərin! Paraleloqramın sahəsini doğru tapdın!',
    },
    successMessage: 'Əla! İdman meydançası açılır və idmançılar məşqə başlayır!',
  };

  // Task 3: Perimeter vs Area check
  const perim = 2 * (a + sideB);
  const t3: MissionTask = {
    id: `m4_t3_${a}_${sideB}`,
    kind: 'word_problem',
    kindLabel: 'Gündəlik həyat məsələsi',
    prompt: `İdmançılar tərəfləri ${a} m və ${sideB} m olan bu paraleloqram meydançanın ətrafında 1 tam dövrə qaçırlar. Onlar neçə metr məsafə qət edirlər?`,
    diagram: {
      shape: 'parallelogram',
      params: { a, b: sideB, h },
    },
    options: buildChoiceOptions(perim, [area, a + sideB, 2 * (a + h)], 'm'),
    hints: {
      visual: 'Ətrafında qaçmaq meydançanın perimetrini — yəni 4 tərəfin cəmini qət etmək deməkdir.',
      formula: 'P = 2 × (a + b)',
      firstStep: `P = 2 × (${a} + ${sideB}) = 2 × ${a + sideB}.`,
    },
    successMessage: 'Mükəmməl! Həm sahəni, həm perimetri ustalıqla ayırd edirsən!',
  };

  return [t1, t2, t3];
}

// MISSIYA 5: Şəhər muzeyi – Trapesiya
function buildMission5Trapezoid(diff: Difficulty): MissionTask[] {
  const b = scaleRange(diff, [4, 7], [6, 10], [8, 14]);
  const a = b + scaleRange(diff, [4, 6], [4, 8], [6, 10]);
  const h = scaleRange(diff, [4, 6], [5, 9], [6, 11]);
  const area = trapezoidArea(a, b, h);

  const t1: MissionTask = {
    id: `m5_t1_${a}_${b}_${h}`,
    kind: 'identify',
    kindLabel: 'Fiquru və elementlərini tanı',
    prompt: `Şəhər muzeyinin damı trapesiya formasındadır. Şəkildə hansı ölçülər trapesiyanın paralel oturacaqlarıdır?`,
    diagram: {
      shape: 'trapezoid',
      params: { a, b, h },
    },
    options: [
      { id: 'tr1', label: `Alt oturacaq ${a} m və üst oturacaq ${b} m`, isCorrect: true },
      { id: 'tr2', label: `Alt oturacaq ${a} m və hündürlük ${h} m`, isCorrect: false },
      { id: 'tr3', label: `Üst oturacaq ${b} m və hündürlük ${h} m`, isCorrect: false },
      { id: 'tr4', label: `İki maili yan tərəf və hündürlük ${h} m`, isCorrect: false },
    ].sort(() => Math.random() - 0.5),
    hints: {
      visual: 'Trapesiyanın yalnız bir cüt paralel tərəfi var — onlar üst və alt oturacaqlardır.',
      formula: 'Oturacaqlar: a ∥ b',
      firstStep: `Yuxarıdakı paralel tərəf ${b} m, aşağıdakı paralel tərəf ${a} m-dir.`,
    },
    successMessage: 'Düzgün! Trapesiyanın oturacaqlarını dəqiq müəyyən etdin!',
  };

  const t2: MissionTask = {
    id: `m5_t2_${a}_${b}_${h}`,
    kind: 'numeric',
    kindLabel: 'Ədədi cavab',
    prompt: `Oturacaqları a = ${a} m və b = ${b} m, hündürlüyü h = ${h} m olan muzey damının sahəsini (m²) hesabla.`,
    diagram: {
      shape: 'trapezoid',
      params: { a, b, h },
    },
    correctNumeric: area,
    numericUnit: 'm²',
    numericTolerance: 0.05,
    commonMistakes: [
      {
        value: (a + b) * h,
        message: `Oturacaqları toplayıb hündürlüyə vurmusan (${(a + b) * h}), amma 2-yə bölməyi unutmusan! S = ((a + b) ÷ 2) × h.`,
      },
      {
        value: a * h,
        message: 'Yalnız alt oturacağı götürmüsən — trapesiyada hər iki paralel oturacağın (a və b) orta qiyməti lazımdır!',
      },
    ],
    hints: {
      visual: 'İki eyni trapesiyanı birləşdirdikdə oturacağı (a + b) olan paraleloqram yaranır; birinin sahəsi onun yarısıdır.',
      formula: 'S = ((a + b) / 2) × h',
      firstStep: `Əvvəlcə oturacaqları topla: ${a} + ${b} = ${a + b}. Sonra 2-yə bölüb ${h}-a vur.`,
      workedExample: 'Nümunə: a = 10 m, b = 6 m, h = 4 m ⇒ ((10 + 6) ÷ 2) × 4 = 8 × 4 = 32 m².',
    },
    simplerFallback: {
      id: 'm5_t2_fb',
      kind: 'numeric',
      kindLabel: 'Sadələşdirilmiş tapşırıq',
      prompt: 'Oturacaqları 8 m və 4 m, hündürlüyü 5 m olan trapesiyanın sahəsini tap (m²).',
      diagram: { shape: 'trapezoid', params: { a: 8, b: 4, h: 5 } },
      correctNumeric: 30,
      numericUnit: 'm²',
      numericTolerance: 0.05,
      hints: {
        visual: '(8 + 4) / 2 = 6; sonra 6 × 5 = 30.',
        formula: 'S = ((a + b) / 2) × h',
        firstStep: '(8 + 4) ÷ 2 × 5',
      },
      successMessage: 'Afərin! Trapesiyanın sahəsini əla hesabladın!',
    },
    successMessage: 'Möhtəşəm! Şəhər muzeyinin inşası başlayır!',
  };

  const midLine = round2((a + b) / 2);
  const t3: MissionTask = {
    id: `m5_t3_${a}_${b}`,
    kind: 'formula',
    kindLabel: 'Məntiqi tətbiq',
    prompt: `Muzeyin vitraj pəncərəsi orta xətti m = ${formatNum(midLine)} m və hündürlüyü h = ${h} m olan trapesiyadır. Onun sahəsi nə qədərdir?`,
    diagram: {
      shape: 'trapezoid',
      params: { a, b, h, showMidline: 1, midline: midLine },
    },
    options: buildChoiceOptions(area, [midLine * h * 2, midLine + h, (midLine * h) / 2], 'm²'),
    hints: {
      visual: 'Orta xətt elə (a + b) / 2 deməkdir!',
      formula: 'S = m × h',
      firstStep: `S = ${formatNum(midLine)} × ${h}`,
      workedExample: 'Nümunə: m = 7 m, h = 4 m olarsa, S = 7 × 4 = 28 m².',
    },
    successMessage: 'Dahiyanə! Orta xətt düsturundan məharətlə istifadə etdin!',
  };

  return [t1, t2, t3];
}

// MISSIYA 6: Mərkəzi fəvvarə – Dairə və çevrə
function buildMission6Circle(diff: Difficulty): MissionTask[] {
  const r = scaleRange(diff, [3, 6], [4, 9], [5, 12]);
  const d = r * 2;
  const circ = circleCircumference(r, PI_APPROX);
  const area = circleArea(r, PI_APPROX);

  const t1: MissionTask = {
    id: `m6_t1_${r}`,
    kind: 'dimensions',
    kindLabel: 'Radius və diametr',
    prompt: `Mərkəzi fəvvarənin dairəvi hovuzunun diametri d = ${d} m-dir. Hovuzun radiusu (r) nə qədərdir?`,
    diagram: {
      shape: 'circle',
      params: { r, d, showDiameter: 1 },
    },
    options: buildChoiceOptions(r, [d, d * 2, round2(r * PI_APPROX)], 'm'),
    hints: {
      visual: 'Diametr dairənin bir kənarından mərkəzdən keçərək qarşı kənarına qədər olan uzunluqdur; radius onun yarısıdır.',
      formula: 'r = d ÷ 2',
      firstStep: `r = ${d} ÷ 2`,
    },
    successMessage: 'Düzgündür! Radius diametrin tam yarısıdır.',
  };

  const t2: MissionTask = {
    id: `m6_t2_${r}`,
    kind: 'numeric',
    kindLabel: 'Çevrənin uzunluğu (π ≈ 3,14)',
    prompt: `Radiusu r = ${r} m olan fəvvarənin kənarına mərmər haşiyə düzülür. Çevrənin uzunluğunu (C) hesabla (π = 3,14 götür).`,
    diagram: {
      shape: 'circle',
      params: { r, d },
    },
    correctNumeric: circ,
    numericUnit: 'm',
    numericTolerance: 0.15,
    commonMistakes: [
      {
        value: round2(PI_APPROX * r),
        tolerance: 0.15,
        message: 'Bu, çevrənin yalnız yarısıdır (π × r)! Tam çevrə üçün 2-yə vurmağı unutma: C = 2 × π × r.',
      },
      {
        value: area,
        tolerance: 0.25,
        message: 'Sən dairənin sahəsini (π × r²) hesablamısan! Burada kənar uzunluğu, yəni çevrə (C = 2 × π × r) soruşulur.',
      },
    ],
    hints: {
      visual: 'Haşiyə dairənin kənarı boyunca — yəni çevrə üzrə gedir.',
      formula: 'C = 2 × π × r  (π = 3,14)',
      firstStep: `C = 2 × 3,14 × ${r} = ${formatNum(2 * r)} × 3,14`,
      workedExample: 'Nümunə: r = 5 m olarsa, C = 2 × 3,14 × 5 = 10 × 3,14 = 31,4 m.',
    },
    simplerFallback: {
      id: 'm6_t2_fb',
      kind: 'numeric',
      kindLabel: 'Sadələşdirilmiş tapşırıq',
      prompt: 'Radiusu r = 5 m olan çevrənin uzunluğunu hesabla (π = 3,14).',
      diagram: { shape: 'circle', params: { r: 5, d: 10 } },
      correctNumeric: 31.4,
      numericUnit: 'm',
      numericTolerance: 0.1,
      hints: {
        visual: 'Diametr 10 m-dir. 10 × 3,14 = 31,4.',
        formula: 'C = 2 × π × r',
        firstStep: '2 × 3,14 × 5 = 31,4',
      },
      successMessage: 'Əla! Çevrənin uzunluğunu dəqiq tapdın!',
    },
    successMessage: 'Afərin! Fəvvarənin mərmər kənarı hazırdır!',
  };

  const t3: MissionTask = {
    id: `m6_t3_${r}`,
    kind: 'numeric',
    kindLabel: 'Dairənin sahəsi (π ≈ 3,14)',
    prompt: `Radiusu r = ${r} m olan fəvvarə hovuzunun su səthinin sahəsini (S) hesabla (π = 3,14).`,
    diagram: {
      shape: 'circle',
      params: { r, d, fillArea: 1 },
    },
    correctNumeric: area,
    numericUnit: 'm²',
    numericTolerance: Math.max(0.2, round2(0.003 * r * r)),
    commonMistakes: [
      {
        value: circ,
        tolerance: 0.2,
        message: `Bu, çevrənin uzunluğudur (2 × π × r)! Dairənin sahəsi üçün r² = ${r} × ${r} = ${r * r} hesablayıb 3,14-ə vur!`,
      },
      {
        value: round2(PI_APPROX * r),
        tolerance: 0.2,
        message: `Radiusu kvadrata yüksəltməyi unutmusan: r² = ${r} × ${r} = ${r * r}, sonra 3,14 × ${r * r}.`,
      },
    ],
    hints: {
      visual: 'Unutma: r² demək r × r (özünə vurmaq) deməkdir, 2 × r deyil!',
      formula: 'S = π × r²  (π = 3,14)',
      firstStep: `Əvvəlcə r² = ${r} × ${r} = ${r * r} tap, sonra 3,14-ə vur.`,
      workedExample: 'Nümunə: r = 3 m olarsa, r² = 3 × 3 = 9 ⇒ S = 3,14 × 9 = 28,26 m².',
    },
    simplerFallback: {
      id: 'm6_t3_fb',
      kind: 'numeric',
      kindLabel: 'Sadələşdirilmiş tapşırıq',
      prompt: 'Radiusu r = 2 m olan kiçik hovuzun sahəsini hesabla (π = 3,14).',
      diagram: { shape: 'circle', params: { r: 2, d: 4, fillArea: 1 } },
      correctNumeric: 12.56,
      numericUnit: 'm²',
      numericTolerance: 0.1,
      hints: {
        visual: 'r² = 2 × 2 = 4. Sonra 3,14 × 4 hesabla.',
        formula: 'S = π × r²',
        firstStep: '3,14 × 4 = 12,56',
      },
      successMessage: 'Əla! Dairənin sahəsini tam öyrəndin!',
    },
    successMessage: 'Super! Mərkəzi fəvvarə işə düşdü və şəhərə sərinlik gətirdi!',
  };

  return [t1, t2, t3];
}

// MISSIYA 7: Almaz meydanı – Romb
function buildMission7Rhombus(diff: Difficulty): MissionTask[] {
  const d1 = scaleRange(diff, [6, 10], [8, 16], [10, 22]);
  const d2Raw = scaleRange(diff, [4, 8], [6, 14], [8, 18]);
  const d2 = d2Raw === d1 ? d2Raw + 2 : d2Raw; // Distinct diagonals so rhombus doesn't collapse into square
  const area = rhombusAreaFromDiagonals(d1, d2);

  const t1: MissionTask = {
    id: `m7_t1_${d1}_${d2}`,
    kind: 'formula',
    kindLabel: 'Düsturu seç',
    prompt: 'Almaz meydanı romb formasındadır. Diaqonalları d₁ və d₂ məlumdursa, rombun sahəsini hansı düsturla taparıq?',
    diagram: {
      shape: 'rhombus',
      params: { d1, d2 },
    },
    options: [
      { id: 'r1', label: 'S = (d₁ × d₂) / 2', isCorrect: true },
      { id: 'r2', label: 'S = d₁ × d₂', isCorrect: false },
      { id: 'r3', label: 'S = 2 × (d₁ + d₂)', isCorrect: false },
      { id: 'r4', label: 'S = (d₁ + d₂) / 2', isCorrect: false },
    ].sort(() => Math.random() - 0.5),
    hints: {
      visual: 'Diaqonallar rombu 4 düzbucaqlı üçbucağa bölür; bu da tərəfləri d₁ və d₂ olan düzbucaqlının yarısıdır.',
      formula: 'S = (d₁ × d₂) / 2',
      firstStep: 'Diaqonalları vurub 2-yə bölən düsturu seç.',
    },
    successMessage: 'Düzgün! Rombun diaqonal düsturunu əla bilirsən!',
  };

  const t2: MissionTask = {
    id: `m7_t2_${d1}_${d2}`,
    kind: 'numeric',
    kindLabel: 'Ədədi cavab',
    prompt: `Almaz meydanının diaqonalları d₁ = ${d1} m və d₂ = ${d2} m-dir. Meydanın sahəsini (m²) hesabla.`,
    diagram: {
      shape: 'rhombus',
      params: { d1, d2 },
    },
    correctNumeric: area,
    numericUnit: 'm²',
    numericTolerance: 0.05,
    commonMistakes: [
      {
        value: d1 * d2,
        message: `Diaqonalları vurmusan (${d1 * d2}), amma 2-yə bölməyi unutmusan! Romb d₁ × d₂ düzbucaqlısının yarısıdır.`,
      },
      {
        value: d1 + d2,
        message: 'Diaqonalları toplamaq deyil, vurub 2-yə bölmək lazımdır: S = (d₁ × d₂) / 2.',
      },
    ],
    hints: {
      visual: 'İki diaqonal perpendikulyardır. Hasillərinin yarısı meydanın sahəsidir.',
      formula: 'S = (d₁ × d₂) / 2',
      firstStep: `${d1} × ${d2} = ${d1 * d2}, indi bu ədədi 2-yə böl.`,
      workedExample: 'Nümunə: d₁ = 10 m, d₂ = 6 m olarsa, S = (10 × 6) ÷ 2 = 30 m².',
    },
    simplerFallback: {
      id: 'm7_t2_fb',
      kind: 'numeric',
      kindLabel: 'Sadələşdirilmiş tapşırıq',
      prompt: 'Diaqonalları 8 m və 6 m olan rombun sahəsini hesabla (m²).',
      diagram: { shape: 'rhombus', params: { d1: 8, d2: 6 } },
      correctNumeric: 24,
      numericUnit: 'm²',
      numericTolerance: 0.05,
      hints: {
        visual: '8 × 6 = 48, yarısı 24.',
        formula: 'S = (d₁ × d₂) / 2',
        firstStep: '(8 × 6) ÷ 2 = 24',
      },
      successMessage: 'Afərin! Rombun sahəsini doğru tapdın!',
    },
    successMessage: 'Parlaq nəticə! Almaz meydanı qurulur!',
  };

  const side = scaleRange(diff, [5, 8], [7, 12], [9, 16]);
  const t3: MissionTask = {
    id: `m7_t3_${side}`,
    kind: 'word_problem',
    kindLabel: 'Gündəlik həyat məsələsi',
    prompt: `Almaz meydanının hər bir kənar tərəfi a = ${side} m-dir. Meydanın dörd kənarına işıqlı bordür düzüləcək. Ümumi bordür uzunluğu nə qədərdir?`,
    diagram: {
      shape: 'rhombus',
      // Only show side length so no contradictory random diagonals appear on the diagram!
      params: { side },
    },
    options: buildChoiceOptions(4 * side, [side * side, 2 * side, 3 * side], 'm'),
    hints: {
      visual: 'Rombun bütün 4 tərəfi kvadrat kimi bir-birinə bərabərdir.',
      formula: 'P = 4 × a',
      firstStep: `P = 4 × ${side}`,
      workedExample: 'Nümunə: a = 7 m olarsa, P = 4 × 7 = 28 m.',
    },
    successMessage: 'Əla! Almaz meydanı bütün şəhəri işıqlandırır!',
  };

  return [t1, t2, t3];
}

// MISSIYA 8: Böyük şəhər parkı – Mürəkkəb müstəvi fiqurlar
function buildMission8Compound(diff: Difficulty): MissionTask[] {
  const rectW = scaleRange(diff, [8, 12], [10, 15], [12, 18]);
  const rectH = scaleRange(diff, [4, 6], [5, 8], [6, 10]);
  const triH = scaleRange(diff, [4, 6], [4, 8], [6, 10]);
  const totalArea = rectangleArea(rectW, rectH) + triangleArea(rectW, triH);

  // Task 1: Decompose & calculate compound figure
  const t1: MissionTask = {
    id: `m8_t1_${rectW}_${rectH}_${triH}`,
    kind: 'numeric',
    kindLabel: 'Mürəkkəb fiqurun sahəsi',
    prompt: `Şəhər parkı ${rectW} m × ${rectH} m ölçülü düzbucaqlı çəmənlikdən və ona bitişik oturacağı ${rectW} m, hündürlüyü ${triH} m olan üçbucaq gül bağçasından ibarətdir. Parkın ümumi sahəsini (m²) hesabla.`,
    diagram: {
      shape: 'compound_park',
      params: { rectW, rectH, triH },
    },
    correctNumeric: totalArea,
    numericUnit: 'm²',
    numericTolerance: 0.05,
    commonMistakes: [
      {
        value: rectW * rectH + rectW * triH,
        message: 'Üçbucaq hissəsinin sahəsində 2-yə bölməyi unutmusan! S₂ = (a × h) ÷ 2 olmalıdır.',
      },
      {
        value: rectW * rectH,
        message: 'Yalnız düzbucaqlı çəmənliyin sahəsini tapmısan — yuxarıdakı üçbucaq bağçanın sahəsini də əlavə et!',
      },
    ],
    hints: {
      visual: 'Parkı iki sadə hissəyə böl: aşağıda düzbucaqlı (S₁), yuxarıda üçbucaq (S₂).',
      formula: 'S_ümumi = (a × b) + (a × h) / 2',
      firstStep: `S₁ = ${rectW} × ${rectH} = ${rectW * rectH} m². S₂ = (${rectW} × ${triH}) / 2 = ${formatNum(triangleArea(rectW, triH))} m². İndi topla!`,
      workedExample: 'Nümunə: 10×4 düzbucaqlı (40 m²) + oturacağı 10, h=4 üçbucaq (20 m²) = 60 m².',
    },
    simplerFallback: {
      id: 'm8_t1_fb',
      kind: 'numeric',
      kindLabel: 'Sadələşdirilmiş tapşırıq',
      prompt: 'Sahəsi 20 m² olan düzbucaqlı və sahəsi 10 m² olan üçbucaq birləşdirilib. Ümumi sahə neçə m²-dir?',
      diagram: { shape: 'compound_park', params: { rectW: 5, rectH: 4, triH: 4 } },
      correctNumeric: 30,
      numericUnit: 'm²',
      numericTolerance: 0.05,
      hints: {
        visual: 'İki hissənin sahəsini sadəcə topla.',
        formula: 'S = S₁ + S₂',
        firstStep: '20 + 10 = 30',
      },
      successMessage: 'Əla! Mürəkkəb fiquru hissələrə ayıraraq sahəsini tapdın!',
    },
    successMessage: 'Mükəmməl! Hissələri birləşdirərək parkın ümumi sahəsini dəqiq tapdın!',
  };

  // Task 2: Interactive compound park builder!
  const targetParkArea = diff === 'easy' ? 60 : diff === 'medium' ? 84 : 100;
  const t2: MissionTask = {
    id: `m8_t2_design_${targetParkArea}`,
    kind: 'design',
    kindLabel: 'Park layihələndirməsi',
    prompt: `Böyük şəhər parkı üçün düzbucaqlı çəmənlik və kvadrat oyun meydançası ölçülərini elə seç ki, ümumi sahə tam ${targetParkArea} m² olsun!`,
    diagram: {
      shape: 'compound_l',
      params: { rw: 8, rh: 5, sq: 4 },
      interactiveSliders: [
        { key: 'rw', label: 'Çəmənlik uzunluğu', min: 4, max: 14, step: 1, unit: 'm' },
        { key: 'rh', label: 'Çəmənlik eni', min: 3, max: 10, step: 1, unit: 'm' },
        { key: 'sq', label: 'Oyun meydançası (kvadrat tərəfi)', min: 2, max: 8, step: 1, unit: 'm' },
      ],
    },
    designConfig: {
      mode: 'park_compound',
      targetArea: targetParkArea,
    },
    hints: {
      visual: 'Ümumi sahə = (Çəmənlik uzunluğu × eni) + (Kvadrat tərəfi²).',
      formula: 'S_ümumi = (a × b) + c²',
      firstStep: `Məsələn, kvadrat tərəfini ${targetParkArea === 60 ? 4 : targetParkArea === 84 ? 6 : 6} m seçib qalan sahəni düzbucaqlı ilə tamamla!`,
    },
    successMessage: 'Möhtəşəm park layihəsi! Böyük şəhər parkı yaşıl rəngə bürünür!',
  };

  return [t1, t2];
}

// MISSIYA 9: Şəhər yolları – Paralel və perpendikulyar xətlər, bucaqlar
function buildMission9LinesAngles(diff: Difficulty): MissionTask[] {
  const angle1 = pickOne(diff === 'easy' ? [60, 70, 80, 120] : [55, 65, 72, 115, 130]);
  const supplement = 180 - angle1;

  const t1: MissionTask = {
    id: `m9_t1_ident`,
    kind: 'identify',
    kindLabel: 'Yolların qarşılıqlı vəziyyəti',
    prompt: 'Şəhərin İstiqlal və Gənclik prospektləri heç vaxt kəsişmir və aralarındakı məsafə həmişə eynidir. Bu iki yol bir-birinə nəzərən necə yerləşib?',
    diagram: {
      shape: 'lines_angles',
      params: { mode: 'parallel', angle: 90 },
    },
    options: [
      { id: 'l1', label: 'Paralel düz xətlərdir (a ∥ b)', isCorrect: true },
      { id: 'l2', label: 'Perpendikulyar düz xətlərdir (a ⊥ b)', isCorrect: false },
      { id: 'l3', label: 'İti bucaq altında kəsişən xətlərdir', isCorrect: false },
      { id: 'l4', label: 'Kor bucaq əmələ gətirən şüalardır', isCorrect: false },
    ].sort(() => Math.random() - 0.5),
    hints: {
      visual: 'Eyni müstəvidə heç vaxt kəsişməyən düz xətlər paralel adlanır.',
      formula: 'Paralel xətlər işarəsi: a ∥ b',
      firstStep: 'Heç vaxt kəsişməyən yollar paraleldir.',
    },
    successMessage: 'Düzgün! Paralel prospektlər şəhər hərəkətini nizamlayır!',
  };

  const t2: MissionTask = {
    id: `m9_t2_${angle1}`,
    kind: 'numeric',
    kindLabel: 'Qonşu bucağı hesabla',
    prompt: `İki prospekt kəsişərək qonşu bucaqlar əmələ gətirir. Bucaqlardan biri ${angle1}° olarsa, ona qonşu olan digər bucaq neçə dərəcədir?`,
    diagram: {
      shape: 'lines_angles',
      params: { mode: 'supplementary', angle: angle1 },
    },
    correctNumeric: supplement,
    numericUnit: '°',
    numericTolerance: 0.1,
    commonMistakes: [
      ...(angle1 < 90
        ? [
            {
              value: 90 - angle1,
              message: 'Qonşu bucaqların cəmi 90° deyil, 180°-dir (açıq bucaq)! 180° − α hesabla.',
            },
          ]
        : []),
      {
        value: 360 - angle1,
        message: 'Düz xətt boyunca qonşu bucaqların cəmi 360° deyil, 180°-dir!',
      },
    ],
    hints: {
      visual: 'Düz yol boyunca yerləşən iki qonşu bucaq birlikdə açıq bucaq (180°) əmələ gətirir.',
      formula: 'α + β = 180°',
      firstStep: `β = 180° − ${angle1}° hesabını apar.`,
      workedExample: 'Nümunə: α = 70° olarsa, β = 180° − 70° = 110°.',
    },
    simplerFallback: {
      id: 'm9_t2_fb',
      kind: 'numeric',
      kindLabel: 'Sadələşdirilmiş tapşırıq',
      prompt: 'İki yol perpendikulyar kəsişir. Onların arasındakı düz bucaq neçə dərəcədir?',
      diagram: { shape: 'lines_angles', params: { mode: 'perpendicular', angle: 90 } },
      correctNumeric: 90,
      numericUnit: '°',
      numericTolerance: 0.1,
      hints: {
        visual: 'Perpendikulyar xətlər düz bucaq yaradır.',
        formula: 'Düz bucaq = 90°',
        firstStep: 'Cavab 90-dır.',
      },
      successMessage: 'Əla! Düz bucaq 90°-dir!',
    },
    successMessage: 'Super! Yol kəsişməsindəki bucağı dəqiq hesabladın!',
  };

  const t3: MissionTask = {
    id: `m9_t3_match`,
    kind: 'match',
    kindLabel: 'Bucaq növlərini uyğunlaşdır',
    prompt: 'Yol kəsişmələrindəki bucaqları növləri ilə uyğunlaşdır:',
    diagram: {
      shape: 'lines_angles',
      params: { mode: 'perpendicular', angle: 90 },
    },
    matchPairs: [
      { id: 'a1', left: '90° bucaq', right: 'Düz bucaq (Perpendikulyar)' },
      { id: 'a2', left: '45° bucaq', right: 'İti bucaq (< 90°)' },
      { id: 'a3', left: '135° bucaq', right: 'Kor bucaq (> 90°)' },
    ],
    hints: {
      visual: '90°-dən kiçik bucaqlar iti, 90° düz, 90°-dən böyük (180°-dən kiçik) bucaqlar kor bucaqdır.',
      formula: '0° < İti < 90° = Düz < Kor < 180°',
      firstStep: '90° bucağı "Düz bucaq (Perpendikulyar)" ilə birləşdir.',
    },
    successMessage: 'Əla! Şəhər yol qovşağı və işıqforlar aktivləşdi!',
  };

  return [t1, t2, t3];
}

// MISSIYA 10: Baş memarın sınağı – Müstəqil şəhər layihəsi
function buildMission10Master(diff: Difficulty): MissionTask[] {
  const maxArea = diff === 'easy' ? 180 : diff === 'medium' ? 220 : 260;
  const minArea = diff === 'easy' ? 100 : diff === 'medium' ? 140 : 180;
  const maxBudget = diff === 'easy' ? 450 : diff === 'medium' ? 560 : 660;

  const t1: MissionTask = {
    id: `m10_t1_master_${diff}`,
    kind: 'design',
    kindLabel: 'Baş memar layihəsi (Açıq tipli)',
    prompt: `Müstəqil şəhər kvartalı layihələndir! Şərtlər: ən azı 3 fərqli həndəsi bina seç, ümumi sahə ${minArea}–${maxArea} m² aralığında olsun və büdcə ${maxBudget} qızılı aşmasın.`,
    contextNote: 'Hər bina növünün 1 m² tikinti dəyəri fərqlidir (2,0–3,5 qızıl/m²). Sahə, perimetr və büdcə canlı hesablanır!',
    diagram: {
      shape: 'master_grid',
      params: { maxArea, minArea, maxBudget },
    },
    designConfig: {
      mode: 'master_city',
      minArea,
      maxArea,
      maxBudget,
      minBuildings: 3,
    },
    hints: {
      visual: 'Ən azı 3 müxtəlif fiqurlu bina əlavə et (məsələn: Düzbucaqlı ev, Kvadrat həyət, Üçbucaq pavilyon).',
      formula: 'S_ümumi = S₁ + S₂ + S₃ ...   |   Büdcə = ∑ (S_i × vahid qiymət)',
      firstStep: `Ümumi sahəni ${minArea}–${maxArea} m² aralığında saxla. Büdcə aşarsa, daha qənaətli fiqurlara (Kvadrat: 2,0 qızıl/m², Düzbucaqlı: 2,5 qızıl/m²) üstünlük ver!`,
    },
    successMessage: 'Təbriklər, Şəhərin Baş Memarı! Möhtəşəm Baş Memar Qülləsi və Əyləncə Çarxı ucalır!',
  };

  return [t1];
}
