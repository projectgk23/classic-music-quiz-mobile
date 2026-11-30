export interface BigThreeMember {
  label: string;
  composerJa: string;
  trackIds: string[];
  wikiTitle: string;
  note?: string;
}

export interface BigThreeGroup {
  id: string;
  name: string;
  kind: 'work' | 'composer';
  description: string;
  members: BigThreeMember[];
}

export const BIG_THREE_GROUPS: BigThreeGroup[] = [
  {
    id: 'beethoven-3-sonatas',
    name: 'ベートーヴェン三大ピアノソナタ',
    kind: 'work',
    description: 'ベートーヴェンが残した全32曲のピアノソナタの中で、特に名高い3作品。',
    members: [
      {
        label: 'ピアノソナタ第8番「悲愴」',
        composerJa: 'ベートーヴェン',
        trackIds: ['beethoven-pathetique2'],
        wikiTitle: 'ピアノソナタ第8番_(ベートーヴェン)',
      },
      {
        label: 'ピアノソナタ第14番「月光」',
        composerJa: 'ベートーヴェン',
        trackIds: ['beethoven-moonlight'],
        wikiTitle: 'ピアノソナタ第14番_(ベートーヴェン)',
      },
      {
        label: 'ピアノソナタ第23番「熱情」',
        composerJa: 'ベートーヴェン',
        trackIds: [],
        wikiTitle: 'ピアノソナタ第23番_(ベートーヴェン)',
      },
    ],
  },
  {
    id: 'three-great-symphonies',
    name: '三大交響曲',
    kind: 'work',
    description: '日本で古くから「世界三大交響曲」として親しまれている交響曲の代表3作品。',
    members: [
      {
        label: '交響曲第5番「運命」',
        composerJa: 'ベートーヴェン',
        trackIds: ['beethoven-sym5'],
        wikiTitle: '交響曲第5番_(ベートーヴェン)',
      },
      {
        label: '交響曲第7番（第8番）「未完成」',
        composerJa: 'シューベルト',
        trackIds: ['schubert-unfinished'],
        wikiTitle: '交響曲第7番_(シューベルト)',
      },
      {
        label: '交響曲第9番「新世界より」',
        composerJa: 'ドヴォルザーク',
        trackIds: ['dvorak-new-world-4', 'dvorak-new-world-2'],
        wikiTitle: '交響曲第9番_(ドヴォルザーク)',
      },
    ],
  },
  {
    id: 'mozart-3-symphonies',
    name: 'モーツァルト後期三大交響曲',
    kind: 'work',
    description: 'モーツァルトが1788年の夏、わずか約6週間で一気に書き上げた最後の3つの交響曲。',
    members: [
      {
        label: '交響曲第39番 変ホ長調 K.543',
        composerJa: 'モーツァルト',
        trackIds: [],
        wikiTitle: '交響曲第39番_(モーツァルト)',
      },
      {
        label: '交響曲第40番 ト短調 K.550',
        composerJa: 'モーツァルト',
        trackIds: ['mozart-sym40'],
        wikiTitle: '交響曲第40番_(モーツァルト)',
      },
      {
        label: '交響曲第41番「ジュピター」ハ長調 K.551',
        composerJa: 'モーツァルト',
        trackIds: ['mozart-jupiter'],
        wikiTitle: '交響曲第41番_(モーツァルト)',
      },
    ],
  },
  {
    id: 'three-violin-concertos',
    name: '三大ヴァイオリン協奏曲',
    kind: 'work',
    description: 'チャイコフスキーを加えて「四大ヴァイオリン協奏曲」とも呼ばれる定番の名協奏曲。',
    members: [
      {
        label: 'ヴァイオリン協奏曲 ニ長調 Op.61',
        composerJa: 'ベートーヴェン',
        trackIds: [],
        wikiTitle: 'ヴァイオリン協奏曲_(ベートーヴェン)',
      },
      {
        label: 'ヴァイオリン協奏曲 ホ短調 Op.64',
        composerJa: 'メンデルスゾーン',
        trackIds: ['mendelssohn-violin'],
        wikiTitle: 'ヴァイオリン協奏曲_(メンデルスゾーン)',
      },
      {
        label: 'ヴァイオリン協奏曲 ニ長調 Op.77',
        composerJa: 'ブラームス',
        trackIds: [],
        wikiTitle: 'ヴァイオリン協奏曲_(ブラームス)',
      },
    ],
  },
  {
    id: 'tchaikovsky-3-ballets',
    name: 'チャイコフスキー三大バレエ',
    kind: 'work',
    description: 'クラシック・バレエ音楽の代名詞となっているチャイコフスキーの3大傑作。',
    members: [
      {
        label: '白鳥の湖',
        composerJa: 'チャイコフスキー',
        trackIds: ['tchaikovsky-swan-lake'],
        wikiTitle: '白鳥の湖',
      },
      {
        label: '眠れる森の美女',
        composerJa: 'チャイコフスキー',
        trackIds: [],
        wikiTitle: '眠れる森の美女_(チャイコフスキー)',
      },
      {
        label: 'くるみ割り人形',
        composerJa: 'チャイコフスキー',
        trackIds: ['tchaikovsky-sugar-plum', 'tchaikovsky-waltz-flowers'],
        wikiTitle: 'くるみ割り人形',
      },
    ],
  },
  {
    id: 'three-ave-marias',
    name: '三大アヴェ・マリア',
    kind: 'work',
    description: '祈りの名曲として世界中で親しまれる3つの《アヴェ・マリア》。',
    members: [
      {
        label: 'シューベルトのアヴェ・マリア',
        composerJa: 'シューベルト',
        trackIds: ['schubert-ave-maria'],
        wikiTitle: 'エレンの歌第3番',
      },
      {
        label: 'グノーのアヴェ・マリア（原曲：平均律第1番）',
        composerJa: 'J.S.バッハ / グノー',
        trackIds: ['bach-wtc1'],
        wikiTitle: 'アヴェ・マリア_(グノー)',
      },
      {
        label: 'カッチーニのアヴェ・マリア',
        composerJa: 'カッチーニ（ヴァヴィロフ）',
        trackIds: [],
        wikiTitle: 'カッチーニのアヴェ・マリア',
      },
    ],
  },
  {
    id: 'three-lullabies',
    name: '世界三大子守歌',
    kind: 'work',
    description: 'クラシックの名曲として広く知られる3つの子守歌。',
    members: [
      {
        label: 'ブラームスの子守歌',
        composerJa: 'ブラームス',
        trackIds: ['brahms-lullaby'],
        wikiTitle: '子守歌_(ブラームス)',
      },
      {
        label: 'シューベルトの子守歌',
        composerJa: 'シューベルト',
        trackIds: [],
        wikiTitle: '子守歌_(シューベルト)',
      },
      {
        label: 'モーツァルトの子守歌（フリース作）',
        composerJa: 'モーツァルト（フリース）',
        trackIds: [],
        wikiTitle: 'ねむれよい子よ庭や牧場に',
      },
    ],
  },
  {
    id: 'three-requiems',
    name: '三大レクイエム',
    kind: 'work',
    description: '西洋音楽史を代表する3つの偉大な鎮魂曲（レクイエム）。',
    members: [
      {
        label: 'レクイエム ニ短調 K.626',
        composerJa: 'モーツァルト',
        trackIds: ['mozart-requiem-lacrimosa'],
        wikiTitle: 'レクイエム_(モーツァルト)',
      },
      {
        label: 'レクイエム（怒りの日など）',
        composerJa: 'ヴェルディ',
        trackIds: [],
        wikiTitle: 'レクイエム_(ヴェルディ)',
      },
      {
        label: 'レクイエム ニ短調 Op.48',
        composerJa: 'フォーレ',
        trackIds: [],
        wikiTitle: 'レクイエム_(フォーレ)',
      },
    ],
  },
  {
    id: 'three-oratorios',
    name: '三大オラトリオ',
    kind: 'work',
    description: '旧約・新約聖書を題材とした合唱と管弦楽のための壮大な3大宗教曲。',
    members: [
      {
        label: 'メサイア（ハレルヤ・コーラス）',
        composerJa: 'ヘンデル',
        trackIds: ['handel-hallelujah'],
        wikiTitle: 'メサイア_(ヘンデル)',
      },
      {
        label: '天地創造',
        composerJa: 'ハイドン',
        trackIds: [],
        wikiTitle: '天地創造_(ハイドン)',
      },
      {
        label: 'エリヤ',
        composerJa: 'メンデルスゾーン',
        trackIds: [],
        wikiTitle: 'エリヤ_(メンデルスゾーン)',
      },
    ],
  },
  {
    id: 'three-bs',
    name: 'ドイツ三大B（作曲家）',
    kind: 'composer',
    description: '指揮者ビューローが提唱した、ドイツ音楽史を象徴するイニシャル「B」の3大巨匠。',
    members: [
      {
        label: 'J.S.バッハ（バロック）',
        composerJa: 'J.S.バッハ',
        trackIds: ['bach-toccata', 'bach-air', 'bach-cello1', 'bach-jesu', 'bach-brandenburg3', 'bach-wtc1', 'bach-goldberg'],
        wikiTitle: 'ヨハン・ゼバスティアン・バッハ',
      },
      {
        label: 'ベートーヴェン（古典派）',
        composerJa: 'ベートーヴェン',
        trackIds: ['beethoven-sym5', 'beethoven-pastoral1', 'beethoven-elise', 'beethoven-pathetique2', 'beethoven-moonlight', 'beethoven-sym9'],
        wikiTitle: 'ルートヴィヒ・ヴァン・ベートーヴェン',
      },
      {
        label: 'ブラームス（ロマン派）',
        composerJa: 'ブラームス',
        trackIds: ['brahms-hungarian5', 'brahms-lullaby', 'brahms-sym3-3'],
        wikiTitle: 'ヨハネス・ブラームス',
      },
    ],
  },
];

export function getGroupsForTrack(trackId: string): BigThreeGroup[] {
  const workGroups = BIG_THREE_GROUPS.filter(
    (g) => g.kind === 'work' && g.members.some((m) => m.trackIds.includes(trackId))
  );
  const composerGroups = BIG_THREE_GROUPS.filter(
    (g) => g.kind === 'composer' && g.members.some((m) => m.trackIds.includes(trackId))
  );
  return [...workGroups, ...composerGroups];
}
