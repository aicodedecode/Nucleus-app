// Test presets. quotas: per subject -> {total, types?: {type: count}} (type shortfalls are filled from any type).
export const PRESETS = [
  {
    id: 'neet-mock', exam: 'neet', name: 'NEET full mock', icon: 'timer',
    n: 180, minutes: 200,
    quotas: { physics: { total: 45 }, chemistry: { total: 45 }, biology: { total: 90 } },
    desc: () => '180 questions · 200 min · +4 / −1',
  },
  {
    id: 'jee-main-mock', exam: 'jee-main', name: 'JEE Main full mock', icon: 'timer',
    n: 75, minutes: 180,
    quotas: {
      physics: { total: 25, types: { mcq: 20, int: 5 } },
      chemistry: { total: 25, types: { mcq: 20, int: 5 } },
      mathematics: { total: 25, types: { mcq: 20, int: 5 } },
    },
    desc: () => '75 questions · 180 min · +4 / −1, numerical no negative',
  },
  {
    id: 'jee-adv-paper', exam: 'jee-adv', name: 'JEE Advanced paper', icon: 'timer',
    n: 54, minutes: 180,
    quotas: {
      physics: { total: 18, types: { mcq: 6, mcqm: 6, int: 6 } },
      chemistry: { total: 18, types: { mcq: 6, mcqm: 6, int: 6 } },
      mathematics: { total: 18, types: { mcq: 6, mcqm: 6, int: 6 } },
    },
    desc: () => '54 questions · 180 min · JEE Advanced marking with partial credit',
  },
  {
    id: 'cbse12-mcq', exam: 'cbse12', name: 'CBSE 12 objective practice', icon: 'timer',
    n: 30, minutes: 40, quotas: null,
    desc: () => '30 objective questions · 40 min · +1 each',
  },
  {
    id: 'chapter-quiz', exam: '*', name: 'Chapter quiz', icon: 'target',
    n: 20, minutes: 25, quotas: null, pickChapters: true,
    desc: (ex) => `20 questions from chapters you pick · 25 min${ex && ex.id.startsWith('cbse') ? '' : ' · +4 / −1'}`,
  },
  {
    id: 'custom', exam: '*', name: 'Custom test', icon: 'filter', hidden: true,
    n: 30, minutes: 45, quotas: null,
    desc: () => 'Choose subjects, chapters, years, length and time',
  },
];

export const presetById = (id) => PRESETS.find((p) => p.id === id) || null;
export const presetsFor = (examId) => PRESETS.filter((p) => p.exam === examId || p.exam === '*');
