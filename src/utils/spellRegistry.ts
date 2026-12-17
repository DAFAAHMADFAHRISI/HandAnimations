export type SpellType =
  | 'maganghub'
  | 'dafa_intro'
  | 'haikal'
  | 'fadillah'
  | 'agiel'
  | 'windi'
  | 'rizqiya'
  | 'kun_fadhilah'
  | 'lailatul'
  | 'fatmawati'
  | 'tri_riski'
  | 'firda'
  | 'holifatus'
  | 'sofiatul'
  | 'faiz'
  | 'neny'
  | 'jaka'
  | 'rohimatul'
  | 'abdulloh'
  | 'agung'
  | 'dandy'
  | 'sirojuddin';

export type SpellTeamGroup =
  | 'Utama'
  | 'Tim 1 — IT & Arsip'
  | 'Tim 2 — K4 Monev'
  | 'Tim 3 — Digitasi & Scan'
  | 'Tim 4 — Admin & Yuridis';

export interface SpellDefinition {
  id: SpellType;
  gestureLabel: string;
  badgeClass: string;
  headline: string;
  subline: string;
  speechText: string;
  teamGroup: SpellTeamGroup;
}

export const SPELL_DEFINITIONS: ReadonlyArray<SpellDefinition> = [
  {
    id: 'maganghub',
    gestureLabel: '3 Jari',
    badgeClass: 'bg-cyan-500/20 text-cyan-300',
    headline: 'Halo saya anak magangHub Batch 3',
    subline: 'ATR/BPN Kab. Sampang',
    speechText: 'Halo, saya anak MagangHub Batch 3 ATR BPN Kabupaten Sampang',
    teamGroup: 'Utama',
  },
  {
    id: 'dafa_intro',
    gestureLabel: '2 Kelingking',
    badgeClass: 'bg-purple-500/20 text-purple-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Dafa Ahmad Fahrisi',
    speechText: 'Halo, perkenalkan saya Dafa Ahmad Fahrisi',
    teamGroup: 'Tim 1 — IT & Arsip',
  },
  {
    id: 'haikal',
    gestureLabel: '1 Telunjuk',
    badgeClass: 'bg-indigo-500/20 text-indigo-300',
    headline: 'Halo Perkenalkan saya',
    subline: "Muhammad Haikal Abda'u",
    speechText: "Halo, perkenalkan saya Muhammad Haikal Abda'u",
    teamGroup: 'Tim 1 — IT & Arsip',
  },
  {
    id: 'fadillah',
    gestureLabel: '1 Jempol Atas',
    badgeClass: 'bg-indigo-500/20 text-indigo-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'A. Fadillah',
    speechText: 'Halo, perkenalkan saya A. Fadillah',
    teamGroup: 'Tim 1 — IT & Arsip',
  },
  {
    id: 'agiel',
    gestureLabel: '1 Jempol Bawah',
    badgeClass: 'bg-indigo-500/20 text-indigo-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Agiel Maula',
    speechText: 'Halo, perkenalkan saya Agiel Maula',
    teamGroup: 'Tim 1 — IT & Arsip',
  },
  {
    id: 'windi',
    gestureLabel: 'Jari Peace',
    badgeClass: 'bg-emerald-500/20 text-emerald-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Windi Wulandari',
    speechText: 'Halo, perkenalkan saya Windi Wulandari',
    teamGroup: 'Tim 2 — K4 Monev',
  },
  {
    id: 'rizqiya',
    gestureLabel: 'Jari Pistol (L)',
    badgeClass: 'bg-emerald-500/20 text-emerald-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Rizqiya Ivada',
    speechText: 'Halo, perkenalkan saya Rizqiya Ivada',
    teamGroup: 'Tim 2 — K4 Monev',
  },
  {
    id: 'kun_fadhilah',
    gestureLabel: 'Jari ILY',
    badgeClass: 'bg-emerald-500/20 text-emerald-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Kun Fadhilah Aini',
    speechText: 'Halo, perkenalkan saya Kun Fadhilah Aini',
    teamGroup: 'Tim 2 — K4 Monev',
  },
  {
    id: 'lailatul',
    gestureLabel: '4 Jari',
    badgeClass: 'bg-emerald-500/20 text-emerald-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Lailatul Qomariyah',
    speechText: 'Halo, perkenalkan saya Lailatul Qomariyah',
    teamGroup: 'Tim 2 — K4 Monev',
  },
  {
    id: 'fatmawati',
    gestureLabel: '5 Jari',
    badgeClass: 'bg-sky-500/20 text-sky-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Fatmawati Sri Wahyuni',
    speechText: 'Halo, perkenalkan saya Fatmawati Sri Wahyuni',
    teamGroup: 'Tim 3 — Digitasi & Scan',
  },
  {
    id: 'tri_riski',
    gestureLabel: '2 Telunjuk',
    badgeClass: 'bg-sky-500/20 text-sky-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Tri Riski Ari Nugraha',
    speechText: 'Halo, perkenalkan saya Tri Riski Ari Nugraha',
    teamGroup: 'Tim 3 — Digitasi & Scan',
  },
  {
    id: 'firda',
    gestureLabel: '2 Jempol Atas',
    badgeClass: 'bg-sky-500/20 text-sky-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Firda Farasyi',
    speechText: 'Halo, perkenalkan saya Firda Farasyi',
    teamGroup: 'Tim 3 — Digitasi & Scan',
  },
  {
    id: 'holifatus',
    gestureLabel: '2 Jari Peace',
    badgeClass: 'bg-sky-500/20 text-sky-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Holifatus Solehah',
    speechText: 'Halo, perkenalkan saya Holifatus Solehah',
    teamGroup: 'Tim 3 — Digitasi & Scan',
  },
  {
    id: 'sofiatul',
    gestureLabel: '2 Jari Pistol (L)',
    badgeClass: 'bg-sky-500/20 text-sky-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Sofiatul Jannah',
    speechText: 'Halo, perkenalkan saya Sofiatul Jannah',
    teamGroup: 'Tim 3 — Digitasi & Scan',
  },
  {
    id: 'faiz',
    gestureLabel: 'Telunjuk + 5 Jari',
    badgeClass: 'bg-sky-500/20 text-sky-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Faiz Damara',
    speechText: 'Halo, perkenalkan saya Faiz Damara',
    teamGroup: 'Tim 3 — Digitasi & Scan',
  },
  {
    id: 'neny',
    gestureLabel: '2x3 Jari',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Neny Noviana Rahmadhani P.',
    speechText: 'Halo, perkenalkan saya Neny Noviana Rahmadhani',
    teamGroup: 'Tim 4 — Admin & Yuridis',
  },
  {
    id: 'jaka',
    gestureLabel: '2x4 Jari',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Jaka Dwi Sasmita',
    speechText: 'Halo, perkenalkan saya Jaka Dwi Sasmita',
    teamGroup: 'Tim 4 — Admin & Yuridis',
  },
  {
    id: 'rohimatul',
    gestureLabel: '10 Jari',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'St. Rohimatul Jannah',
    speechText: 'Halo, perkenalkan saya Siti Rohimatul Jannah',
    teamGroup: 'Tim 4 — Admin & Yuridis',
  },
  {
    id: 'abdulloh',
    gestureLabel: 'Jempol + Telunjuk',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Abdulloh Rizki',
    speechText: 'Halo, perkenalkan saya Abdulloh Rizki',
    teamGroup: 'Tim 4 — Admin & Yuridis',
  },
  {
    id: 'agung',
    gestureLabel: 'Jempol + Peace',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Agung Setiabudi Hidayatullah',
    speechText: 'Halo, perkenalkan saya Agung Setiabudi Hidayatullah',
    teamGroup: 'Tim 4 — Admin & Yuridis',
  },
  {
    id: 'dandy',
    gestureLabel: 'Telunjuk + Peace',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Moh. Noer Dandy Maulana',
    speechText: 'Halo, perkenalkan saya Mohammad Noer Dandy Maulana',
    teamGroup: 'Tim 4 — Admin & Yuridis',
  },
  {
    id: 'sirojuddin',
    gestureLabel: '9 Jari (4+5)',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    headline: 'Halo Perkenalkan saya',
    subline: 'Sirojuddin',
    speechText: 'Halo, perkenalkan saya Sirojuddin',
    teamGroup: 'Tim 4 — Admin & Yuridis',
  },
];

export const SPELL_BY_ID: Record<SpellType, SpellDefinition> = SPELL_DEFINITIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SpellType, SpellDefinition>
);
