// ============================================
// ГЕНЕРАТОР МУЗЫКИ
// ============================================
// Небольшой детерминированный генератор: одно зерно и настроение
// всегда дают один и тот же трек. Ноты строятся по ладу и аккордам,
// поэтому случайность не превращается в кашу.

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  pentatonic: [0, 2, 4, 7, 9]
};

const MOODS = {
  calm: {
    label: "Спокойное",
    root: 220,
    tempo: 88,
    scale: "major",
    rest: 0.34,
    chords: [
      [0, 4, 7],
      [5, 9, 12],
      [3, 7, 10],
      [4, 7, 11]
    ]
  },
  cheerful: {
    label: "Бодрое",
    root: 261.63,
    tempo: 120,
    scale: "major",
    rest: 0.2,
    chords: [
      [0, 4, 7],
      [3, 7, 10],
      [5, 9, 12],
      [4, 7, 11]
    ]
  },
  tense: {
    label: "Тревожное",
    root: 196,
    tempo: 104,
    scale: "minor",
    rest: 0.24,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [3, 7, 10],
      [4, 7, 11]
    ]
  },
  boss: {
    label: "Босс",
    root: 146.83,
    tempo: 138,
    scale: "minor",
    rest: 0.12,
    chords: [
      [0, 3, 7],
      [0, 3, 7],
      [5, 8, 12],
      [4, 7, 11]
    ]
  },
  forest: {
    label: "Лес",
    root: 220,
    tempo: 96,
    scale: "pentatonic",
    rest: 0.28,
    chords: [
      [0, 4, 7],
      [2, 5, 9],
      [3, 7, 10],
      [5, 9, 12]
    ]
  },
  hub: {
    label: "Перекрёсток",
    root: 220,
    tempo: 84,
    scale: "major",
    rest: 0.22,
    chords: [
      [0, 4, 7],
      [5, 9, 12],
      [3, 7, 10],
      [4, 7, 11]
    ]
  },
  caves: {
    label: "Пещеры",
    root: 174.61,
    tempo: 84,
    scale: "minor",
    rest: 0.3,
    chords: [
      [0, 3, 7],
      [2, 5, 9],
      [3, 7, 10],
      [0, 3, 8]
    ]
  },
  sky: {
    label: "Небо",
    root: 220,
    tempo: 100,
    scale: "major",
    rest: 0.24,
    chords: [
      [0, 4, 7],
      [5, 9, 12],
      [7, 11, 14],
      [4, 7, 11]
    ]
  },
  castle: {
    label: "Замок",
    root: 164.81,
    tempo: 88,
    scale: "minor",
    rest: 0.28,
    chords: [
      [0, 3, 7],
      [5, 8, 12],
      [3, 7, 10],
      [0, 4, 7]
    ]
  },
  snow: {
    label: "Снега",
    root: 196,
    tempo: 92,
    scale: "minor",
    rest: 0.26,
    chords: [
      [0, 3, 7],
      [2, 5, 9],
      [5, 8, 12],
      [3, 7, 10]
    ]
  }
};

export const MUSIC_MOODS = Object.entries(MOODS).map(([id, mood]) => ({
  id,
  label: mood.label
}));

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function hashSeed(value) {
  const text = String(value);
  let hash = 2166136261;

  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function createRandom(seed) {
  let state = hashSeed(seed);

  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function noteFrequency(root, scale, degree, octaveShift = 0) {
  const octave = Math.floor(degree / scale.length) + octaveShift;
  const semitone = scale[degree % scale.length] + octave * 12;

  return root * Math.pow(2, semitone / 12);
}

export function generateMusic(options = {}) {
  const moodId = MOODS[options.mood] ? options.mood : "calm";
  const mood = MOODS[moodId];
  const scale = SCALES[mood.scale];
  const tempo = Math.round(
    clamp(Number(options.tempo) || mood.tempo, 60, 180)
  );
  const seed =
    Number.isFinite(Number(options.seed)) && Number(options.seed) !== 0
      ? Math.trunc(Number(options.seed))
      : 20261203;
  const random = createRandom(`${moodId}:${seed}`);
  const steps = [];
  let degree = 3 + Math.floor(random() * 3);

  for (let step = 0; step < 32; step++) {
    const bar = Math.floor(step / 8);
    const beat = step % 8;
    const chord = mood.chords[bar % mood.chords.length];
    const leadRest = random() < mood.rest;
    const move = [-2, -1, -1, 0, 1, 1, 2][Math.floor(random() * 7)];
    degree = clamp(degree + move, 0, scale.length * 2 - 1);

    steps.push({
      lead: leadRest
        ? null
        : noteFrequency(mood.root, scale, degree),
      bass:
        beat % 4 === 0
          ? noteFrequency(mood.root, scale, chord[0], -1)
          : null,
      pad:
        beat === 0
          ? chord.slice(0, 3).map(degreeInChord =>
              noteFrequency(mood.root, scale, degreeInChord)
            )
          : null
    });
  }

  return {
    mood: moodId,
    seed,
    tempo,
    stepDuration: 60 / tempo / 2,
    steps
  };
}
