import type { IconName } from '@/components/ui/Icon'

export type ArenaCategoryId = 'web' | 'science' | 'history'

export interface PracticeOption {
  id: string
  text: string
}

export interface PracticeQuestion {
  id: string
  prompt: string
  options: PracticeOption[]
  correctOptionId: string
  explanation: string
  rivalOptionId: string
  rivalSecondsRemaining: number
}

export interface PracticeCategory {
  id: ArenaCategoryId
  name: string
  tagline: string
  icon: IconName
  samplePrompt: string
}

export const PRACTICE_SECONDS = 20
export const BASE_POINTS = 100
export const SPEED_BONUS_PER_SECOND = 5
export const PRACTICE_ROUNDS = 5

export const PRACTICE_CATEGORIES: readonly PracticeCategory[] = [
  {
    id: 'web',
    name: 'Web & Code',
    tagline: 'HTTP, JavaScript, CSS and React fundamentals.',
    icon: 'code',
    samplePrompt: 'Which HTTP status code means a new resource was created?',
  },
  {
    id: 'science',
    name: 'Science',
    tagline: 'Physics, chemistry, biology and the solar system.',
    icon: 'flask',
    samplePrompt: 'Which particle carries a negative charge in an atom?',
  },
  {
    id: 'history',
    name: 'World History',
    tagline: 'Ideas, places and turning points that shaped the world.',
    icon: 'globe',
    samplePrompt: 'Which civilization built the citadel of Machu Picchu?',
  },
]

export const PRACTICE_QUESTIONS: Record<ArenaCategoryId, PracticeQuestion[]> = {
  web: [
    {
      id: 'web-http-201',
      prompt: 'Which HTTP status code means a new resource was created?',
      options: [
        { id: '200', text: '200 OK' },
        { id: '201', text: '201 Created' },
        { id: '204', text: '204 No Content' },
        { id: '409', text: '409 Conflict' },
      ],
      correctOptionId: '201',
      explanation: '201 Created confirms that the request succeeded and a new resource now exists.',
      rivalOptionId: '201',
      rivalSecondsRemaining: 9,
    },
    {
      id: 'web-array-filter',
      prompt: 'Which array method returns a new array containing only the items that pass a test?',
      options: [
        { id: 'map', text: 'map()' },
        { id: 'filter', text: 'filter()' },
        { id: 'reduce', text: 'reduce()' },
        { id: 'forEach', text: 'forEach()' },
      ],
      correctOptionId: 'filter',
      explanation:
        'filter() evaluates a predicate and returns a new array with the matching elements.',
      rivalOptionId: 'map',
      rivalSecondsRemaining: 7,
    },
    {
      id: 'web-strict-equality',
      prompt: 'What does the === operator check in JavaScript?',
      options: [
        { id: 'value', text: 'Value only' },
        { id: 'type', text: 'Type only' },
        { id: 'both', text: 'Both value and type' },
        { id: 'reference', text: 'Object reference only' },
      ],
      correctOptionId: 'both',
      explanation: 'Strict equality compares both value and type without type coercion.',
      rivalOptionId: 'both',
      rivalSecondsRemaining: 11,
    },
    {
      id: 'web-css-padding',
      prompt:
        'Which CSS property adds space inside an element, between its content and its border?',
      options: [
        { id: 'margin', text: 'margin' },
        { id: 'padding', text: 'padding' },
        { id: 'gap', text: 'gap' },
        { id: 'outline', text: 'outline' },
      ],
      correctOptionId: 'padding',
      explanation: 'padding controls inner spacing; margin controls space outside the border.',
      rivalOptionId: 'padding',
      rivalSecondsRemaining: 6,
    },
    {
      id: 'web-react-store',
      prompt: 'Which React hook subscribes a component to an external store?',
      options: [
        { id: 'useSyncExternalStore', text: 'useSyncExternalStore' },
        { id: 'useState', text: 'useState' },
        { id: 'useEffect', text: 'useEffect' },
        { id: 'useReducer', text: 'useReducer' },
      ],
      correctOptionId: 'useSyncExternalStore',
      explanation: 'useSyncExternalStore reads and subscribes to data outside React safely.',
      rivalOptionId: 'useEffect',
      rivalSecondsRemaining: 8,
    },
  ],
  science: [
    {
      id: 'science-electron',
      prompt: 'Which particle carries a negative charge in an atom?',
      options: [
        { id: 'proton', text: 'Proton' },
        { id: 'neutron', text: 'Neutron' },
        { id: 'electron', text: 'Electron' },
        { id: 'photon', text: 'Photon' },
      ],
      correctOptionId: 'electron',
      explanation:
        'Electrons are negatively charged; protons are positive and neutrons are neutral.',
      rivalOptionId: 'electron',
      rivalSecondsRemaining: 10,
    },
    {
      id: 'science-gold',
      prompt: 'What is the chemical symbol for gold?',
      options: [
        { id: 'au', text: 'Au' },
        { id: 'ag', text: 'Ag' },
        { id: 'gd', text: 'Gd' },
        { id: 'go', text: 'Go' },
      ],
      correctOptionId: 'au',
      explanation: 'Au comes from aurum, the Latin word for gold. Ag is silver.',
      rivalOptionId: 'ag',
      rivalSecondsRemaining: 6,
    },
    {
      id: 'science-mars',
      prompt: 'Which planet is known as the Red Planet?',
      options: [
        { id: 'venus', text: 'Venus' },
        { id: 'mars', text: 'Mars' },
        { id: 'jupiter', text: 'Jupiter' },
        { id: 'mercury', text: 'Mercury' },
      ],
      correctOptionId: 'mars',
      explanation: 'Iron oxide on the surface gives Mars its distinctive reddish colour.',
      rivalOptionId: 'mars',
      rivalSecondsRemaining: 12,
    },
    {
      id: 'science-gravity',
      prompt: 'Which force keeps the planets in orbit around the Sun?',
      options: [
        { id: 'magnetism', text: 'Magnetism' },
        { id: 'friction', text: 'Friction' },
        { id: 'gravity', text: 'Gravity' },
        { id: 'tension', text: 'Tension' },
      ],
      correctOptionId: 'gravity',
      explanation:
        'Gravity pulls each planet toward the Sun while its forward motion keeps it in orbit.',
      rivalOptionId: 'gravity',
      rivalSecondsRemaining: 9,
    },
    {
      id: 'science-mitochondria',
      prompt: 'Which organelle is known as the powerhouse of the cell?',
      options: [
        { id: 'nucleus', text: 'Nucleus' },
        { id: 'ribosome', text: 'Ribosome' },
        { id: 'mitochondria', text: 'Mitochondria' },
        { id: 'golgi', text: 'Golgi apparatus' },
      ],
      correctOptionId: 'mitochondria',
      explanation: 'Mitochondria produce most of the cell’s ATP, its usable chemical energy.',
      rivalOptionId: 'nucleus',
      rivalSecondsRemaining: 8,
    },
  ],
  history: [
    {
      id: 'history-machu-picchu',
      prompt: 'Which civilization built the citadel of Machu Picchu?',
      options: [
        { id: 'aztec', text: 'Aztec' },
        { id: 'inca', text: 'Inca' },
        { id: 'maya', text: 'Maya' },
        { id: 'olmec', text: 'Olmec' },
      ],
      correctOptionId: 'inca',
      explanation: 'Machu Picchu was built in the 15th century by the Inca civilization in Peru.',
      rivalOptionId: 'inca',
      rivalSecondsRemaining: 8,
    },
    {
      id: 'history-first-president',
      prompt: 'Who was the first President of the United States?',
      options: [
        { id: 'adams', text: 'John Adams' },
        { id: 'jefferson', text: 'Thomas Jefferson' },
        { id: 'washington', text: 'George Washington' },
        { id: 'franklin', text: 'Benjamin Franklin' },
      ],
      correctOptionId: 'washington',
      explanation: 'George Washington served as the first U.S. president from 1789 to 1797.',
      rivalOptionId: 'washington',
      rivalSecondsRemaining: 10,
    },
    {
      id: 'history-renaissance',
      prompt: 'Which Italian city is widely called the birthplace of the Renaissance?',
      options: [
        { id: 'rome', text: 'Rome' },
        { id: 'florence', text: 'Florence' },
        { id: 'venice', text: 'Venice' },
        { id: 'milan', text: 'Milan' },
      ],
      correctOptionId: 'florence',
      explanation:
        'Florence became the heart of Renaissance art, banking and learning in the 14th–16th centuries.',
      rivalOptionId: 'rome',
      rivalSecondsRemaining: 5,
    },
    {
      id: 'history-great-wall',
      prompt: 'The Great Wall stretches across which country?',
      options: [
        { id: 'japan', text: 'Japan' },
        { id: 'india', text: 'India' },
        { id: 'china', text: 'China' },
        { id: 'mongolia', text: 'Mongolia' },
      ],
      correctOptionId: 'china',
      explanation:
        'The Great Wall was built and rebuilt across northern China over many centuries.',
      rivalOptionId: 'china',
      rivalSecondsRemaining: 9,
    },
    {
      id: 'history-we-the-people',
      prompt: 'Which document opens with the words “We the People”?',
      options: [
        { id: 'constitution', text: 'United States Constitution' },
        { id: 'declaration', text: 'Declaration of Independence' },
        { id: 'bill-of-rights', text: 'Bill of Rights' },
        { id: 'gettysburg', text: 'Gettysburg Address' },
      ],
      correctOptionId: 'constitution',
      explanation: 'The Preamble to the United States Constitution begins with “We the People”.',
      rivalOptionId: 'declaration',
      rivalSecondsRemaining: 7,
    },
  ],
}

export function isArenaCategoryId(value: string | null | undefined): value is ArenaCategoryId {
  return value === 'web' || value === 'science' || value === 'history'
}

export function getPracticeCategory(id: ArenaCategoryId): PracticeCategory {
  return PRACTICE_CATEGORIES.find((category) => category.id === id) ?? PRACTICE_CATEGORIES[0]!
}

export function scoreAnswer(correct: boolean, secondsRemaining: number): number {
  return correct
    ? BASE_POINTS + Math.max(0, Math.ceil(secondsRemaining)) * SPEED_BONUS_PER_SECOND
    : 0
}
