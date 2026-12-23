// Finger curl values are in [0, 1] for [index, middle, ring, pinky].
// Thumb uses [curl, tuckAcross].
// splay values adjust finger root spread [index, middle, ring, pinky] in radians.
// wrist values adjust whole-hand base rotation [x, y, z] in radians.

export const GESTURES = {
  hello: {
    id: 'hello',
    label: 'Hello',
    phrase: 'HELLO',
    speech: 'Hello',
    fingers: [0.02, 0.01, 0.02, 0.03],
    thumb: [0.08, -0.05],
    splay: [0.16, 0.05, -0.06, -0.17],
    wrist: [-0.04, -0.12, 0],
    anim: 'wave',
  },
  food: {
    id: 'food',
    label: 'Food',
    phrase: 'FOOD',
    speech: 'I want food',
    fingers: [0.58, 0.62, 0.58, 0.54],
    thumb: [0.55, 0.62],
    splay: [-0.06, -0.02, 0.02, 0.06],
    wrist: [0.22, -0.14, 0.08],
    anim: 'bounce',
  },
  water: {
    id: 'water',
    label: 'Drink water',
    phrase: 'DRINK WATER',
    speech: 'I want to drink water',
    fingers: [0.04, 0.04, 0.04, 0.92],
    thumb: [0.72, 0.68],
    splay: [0.12, 0.02, -0.1, 0],
    wrist: [0.1, -0.16, -0.22],
    anim: 'tilt',
  },
  washroom: {
    id: 'washroom',
    label: 'Washroom',
    phrase: 'WASHROOM',
    speech: 'I need the washroom',
    fingers: [0.88, 0.95, 0.96, 0.96],
    thumb: [0.35, 0.72],
    splay: [0, 0, 0, 0],
    wrist: [0.08, -0.12, 0],
    anim: 'shake',
  },
  yes: {
    id: 'yes',
    label: 'Yes',
    phrase: 'YES',
    speech: 'Yes',
    fingers: [0.95, 0.98, 0.98, 0.98],
    thumb: [0.65, 0.75],
    splay: [0, 0, 0, 0],
    wrist: [0, -0.1, 0],
    anim: 'nod',
  },
  no: {
    id: 'no',
    label: 'No',
    phrase: 'NO',
    speech: 'No',
    fingers: [0.42, 0.44, 0.96, 0.96],
    thumb: [0.46, 0.52],
    splay: [0.05, 0.02, 0, 0],
    wrist: [0.06, -0.2, 0],
    anim: 'shake',
  },
  thankyou: {
    id: 'thankyou',
    label: 'Thank you',
    phrase: 'THANK YOU',
    speech: 'Thank you',
    fingers: [0.03, 0.02, 0.03, 0.04],
    thumb: [0.15, 0.1],
    splay: [0.02, 0.01, -0.01, -0.02],
    wrist: [-0.28, -0.1, 0],
    anim: 'bow',
  },
  please: {
    id: 'please',
    label: 'Please',
    phrase: 'PLEASE',
    speech: 'Please',
    fingers: [0.05, 0.04, 0.05, 0.06],
    thumb: [0.18, 0.1],
    splay: [0.03, 0.01, -0.01, -0.03],
    wrist: [0.08, -0.08, 0],
    anim: 'circle',
  },
  help: {
    id: 'help',
    label: 'Help',
    phrase: 'HELP',
    speech: 'Please help me',
    fingers: [0.95, 0.96, 0.96, 0.96],
    thumb: [0.04, -0.12],
    splay: [0, 0, 0, 0],
    wrist: [-0.08, -0.14, 0.05],
    anim: 'lift',
  },
  good: {
    id: 'good',
    label: 'Good',
    phrase: 'GOOD',
    speech: 'Good',
    fingers: [0.96, 0.98, 0.98, 0.98],
    thumb: [0.02, -0.2],
    splay: [0, 0, 0, 0],
    wrist: [0, -0.18, -0.18],
    anim: 'lift',
  },
  bad: {
    id: 'bad',
    label: 'Bad',
    phrase: 'BAD',
    speech: 'Bad',
    fingers: [0.96, 0.98, 0.98, 0.98],
    thumb: [0.05, -0.18],
    splay: [0, 0, 0, 0],
    wrist: [0.18, -0.18, 2.75],
    anim: 'shake',
  },
  peace: {
    id: 'peace',
    label: 'Peace',
    phrase: 'PEACE',
    speech: 'Peace',
    fingers: [0.02, 0.02, 0.96, 0.96],
    thumb: [0.68, 0.66],
    splay: [0.18, -0.12, 0, 0],
    wrist: [0, -0.12, 0],
    anim: 'idle',
  },
  love: {
    id: 'love',
    label: 'Love',
    phrase: 'I LOVE YOU',
    speech: 'I love you',
    fingers: [0.02, 0.96, 0.96, 0.02],
    thumb: [0.02, -0.16],
    splay: [0.12, 0, 0, -0.18],
    wrist: [-0.02, -0.12, 0],
    anim: 'rock',
  },
  ok: {
    id: 'ok',
    label: 'OK',
    phrase: 'OKAY',
    speech: 'Okay',
    fingers: [0.62, 0.06, 0.05, 0.04],
    thumb: [0.52, 0.56],
    splay: [0.02, 0.1, -0.06, -0.14],
    wrist: [0, -0.12, 0],
    anim: 'idle',
  },
  stop: {
    id: 'stop',
    label: 'Stop',
    phrase: 'STOP',
    speech: 'Stop',
    fingers: [0.02, 0.01, 0.02, 0.02],
    thumb: [0.1, -0.04],
    splay: [0.02, 0.01, -0.01, -0.02],
    wrist: [0.06, -0.04, 0],
    anim: 'push',
  },
  sorry: {
    id: 'sorry',
    label: 'Sorry',
    phrase: 'SORRY',
    speech: 'Sorry',
    fingers: [0.94, 0.96, 0.96, 0.96],
    thumb: [0.58, 0.54],
    splay: [0, 0, 0, 0],
    wrist: [0.05, -0.1, 0],
    anim: 'circle',
  },
  call: {
    id: 'call',
    label: 'Call me',
    phrase: 'CALL ME',
    speech: 'Call me',
    fingers: [0.96, 0.98, 0.98, 0.02],
    thumb: [0.02, -0.22],
    splay: [0, 0, 0, -0.22],
    wrist: [0.06, -0.2, 0.35],
    anim: 'rock',
  },
  wait: {
    id: 'wait',
    label: 'Wait',
    phrase: 'WAIT',
    speech: 'Please wait',
    fingers: [0.28, 0.24, 0.28, 0.32],
    thumb: [0.25, 0.12],
    splay: [0.18, 0.07, -0.07, -0.18],
    wrist: [-0.14, -0.12, 0],
    anim: 'bounce',
  },
};

// Fingerspelling poses (ASL-inspired A–Z) for custom typed words
export const LETTERS = {
  a: { fingers: [0.95, 0.98, 0.98, 0.98], thumb: [0.15, 0.08], splay: [0, 0, 0, 0] },
  b: { fingers: [0.02, 0.02, 0.02, 0.02], thumb: [0.68, 0.72], splay: [0.01, 0, 0, -0.01] },
  c: { fingers: [0.46, 0.46, 0.46, 0.44], thumb: [0.38, 0.22], splay: [0.02, 0, 0, -0.02] },
  d: { fingers: [0.02, 0.85, 0.88, 0.9], thumb: [0.55, 0.56], splay: [0.04, 0, 0, 0] },
  e: { fingers: [0.84, 0.86, 0.86, 0.86], thumb: [0.75, 0.8], splay: [0, 0, 0, 0] },
  f: { fingers: [0.62, 0.04, 0.04, 0.04], thumb: [0.52, 0.54], splay: [0, 0.09, -0.06, -0.12] },
  g: { fingers: [0.08, 0.95, 0.96, 0.96], thumb: [0.16, 0.18], splay: [0.06, 0, 0, 0], wrist: [0, -0.25, 0.85] },
  h: { fingers: [0.05, 0.05, 0.95, 0.96], thumb: [0.62, 0.6], splay: [0.02, 0, 0, 0], wrist: [0, -0.25, 0.85] },
  i: { fingers: [0.95, 0.96, 0.96, 0.02], thumb: [0.68, 0.66], splay: [0, 0, 0, -0.12] },
  j: { fingers: [0.95, 0.96, 0.96, 0.02], thumb: [0.68, 0.66], splay: [0, 0, 0, -0.14], anim: 'rock' },
  k: { fingers: [0.02, 0.05, 0.96, 0.96], thumb: [0.32, 0.42], splay: [0.14, -0.08, 0, 0] },
  l: { fingers: [0.02, 0.96, 0.96, 0.96], thumb: [0.02, -0.2], splay: [0.06, 0, 0, 0] },
  m: { fingers: [0.78, 0.78, 0.78, 0.96], thumb: [0.72, 0.78], splay: [0, 0, 0, 0] },
  n: { fingers: [0.78, 0.78, 0.96, 0.96], thumb: [0.72, 0.76], splay: [0, 0, 0, 0] },
  o: { fingers: [0.58, 0.6, 0.6, 0.58], thumb: [0.52, 0.5], splay: [0, 0, 0, 0] },
  p: { fingers: [0.08, 0.16, 0.96, 0.96], thumb: [0.36, 0.45], splay: [0.1, -0.06, 0, 0], wrist: [0.55, -0.2, 0.25] },
  q: { fingers: [0.12, 0.95, 0.96, 0.96], thumb: [0.22, 0.22], splay: [0.05, 0, 0, 0], wrist: [0.75, -0.2, 0.2] },
  r: { fingers: [0.04, 0.08, 0.96, 0.96], thumb: [0.68, 0.62], splay: [-0.08, 0.08, 0, 0] },
  s: { fingers: [0.96, 0.98, 0.98, 0.98], thumb: [0.7, 0.72], splay: [0, 0, 0, 0] },
  t: { fingers: [0.85, 0.96, 0.96, 0.96], thumb: [0.38, 0.68], splay: [0, 0, 0, 0] },
  u: { fingers: [0.02, 0.02, 0.96, 0.96], thumb: [0.68, 0.64], splay: [-0.02, 0.02, 0, 0] },
  v: { fingers: [0.02, 0.02, 0.96, 0.96], thumb: [0.68, 0.64], splay: [0.18, -0.14, 0, 0] },
  w: { fingers: [0.02, 0.02, 0.02, 0.95], thumb: [0.68, 0.68], splay: [0.14, 0, -0.14, 0] },
  x: { fingers: [0.52, 0.96, 0.96, 0.96], thumb: [0.68, 0.62], splay: [0, 0, 0, 0] },
  y: { fingers: [0.96, 0.98, 0.98, 0.02], thumb: [0.02, -0.2], splay: [0, 0, 0, -0.22] },
  z: { fingers: [0.02, 0.96, 0.96, 0.96], thumb: [0.66, 0.6], splay: [0.05, 0, 0, 0], anim: 'wave' },
};

// Phrases sorted longest-first for greedy matching in free text input
const PHRASE_ALIASES = [
  ['i love you', 'love'],
  ['drink water', 'water'],
  ['thank you', 'thankyou'],
  ['thanks a lot', 'thankyou'],
  ['call me', 'call'],
  ['hold on', 'wait'],
  ['no good', 'bad'],
  ['all good', 'good'],
  ['excuse me', 'sorry'],
  ['washroom', 'washroom'],
  ['bathroom', 'washroom'],
  ['restroom', 'washroom'],
  ['toilet', 'washroom'],
  ['hungry', 'food'],
  ['thirsty', 'water'],
  ['thanks', 'thankyou'],
  ['hello', 'hello'],
  ['hey', 'hello'],
  ['hi', 'hello'],
  ['food', 'food'],
  ['eat', 'food'],
  ['water', 'water'],
  ['drink', 'water'],
  ['yes', 'yes'],
  ['yeah', 'yes'],
  ['yep', 'yes'],
  ['sure', 'yes'],
  ['no', 'no'],
  ['nope', 'no'],
  ['please', 'please'],
  ['pls', 'please'],
  ['help', 'help'],
  ['good', 'good'],
  ['great', 'good'],
  ['nice', 'good'],
  ['bad', 'bad'],
  ['peace', 'peace'],
  ['victory', 'peace'],
  ['love', 'love'],
  ['ily', 'love'],
  ['okay', 'ok'],
  ['ok', 'ok'],
  ['fine', 'ok'],
  ['stop', 'stop'],
  ['halt', 'stop'],
  ['sorry', 'sorry'],
  ['wait', 'wait'],
  ['call', 'call'],
  ['phone', 'call'],
];

/**
 * Converts arbitrary user text into a playable queue of gesture steps.
 * Recognizes known phrases & aliases as full signs, and fingerspells unknown words A–Z.
 */
export function buildGestureQueue(rawText) {
  const cleaned = rawText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const tokens = cleaned.split(' ');
  const queue = [];
  let i = 0;

  while (i < tokens.length) {
    let matched = false;
    for (const [alias, gestureId] of PHRASE_ALIASES) {
      const parts = alias.split(' ');
      if (i + parts.length <= tokens.length) {
        let equal = true;
        for (let k = 0; k < parts.length; k += 1) {
          if (tokens[i + k] !== parts[k]) {
            equal = false;
            break;
          }
        }
        if (equal) {
          const g = GESTURES[gestureId];
          queue.push({
            type: 'gesture',
            gestureId,
            display: g.phrase,
            sublabel: 'SIGN PHRASE',
            pose: g,
            duration: 1.45,
          });
          i += parts.length;
          matched = true;
          break;
        }
      }
    }

    if (!matched) {
      const word = tokens[i];
      const upperWord = word.toUpperCase();
      for (let c = 0; c < word.length; c += 1) {
        const ch = word[c];
        const pose = LETTERS[ch];
        if (!pose) continue;
        queue.push({
          type: 'letter',
          gestureId: null,
          display: `${upperWord}  [${ch.toUpperCase()}]`,
          sublabel: 'FINGERSPELLING',
          pose: {
            fingers: pose.fingers,
            thumb: pose.thumb,
            splay: pose.splay || [0, 0, 0, 0],
            wrist: pose.wrist || [0, -0.1, 0],
            anim: pose.anim || 'idle',
          },
          duration: 0.72,
        });
      }
      i += 1;
    }
  }

  return queue;
}

export const FEATURED_BUTTON_IDS = [
  'hello',
  'food',
  'water',
  'washroom',
  'thankyou',
  'please',
  'yes',
  'no',
  'help',
  'good',
  'peace',
  'love',
  'ok',
  'stop',
  'sorry',
  'call',
];
