import { Track } from './types';

/**
 * Original-language / canonical titles for built-in tracks, used for display
 * and accurate YouTube search queries.
 */
export const TRACK_ORIGINAL_TITLE: Record<string, string> = {
  // Baroque
  'bach-toccata': 'Toccata und Fuge d-Moll BWV 565',
  'bach-air': 'Air aus der Orchestersuite Nr. 3 D-Dur BWV 1068',
  'bach-cello1': 'Suite für Violoncello solo Nr. 1 G-Dur BWV 1007 Prélude',
  'bach-jesu': 'Jesus bleibet meine Freude BWV 147',
  'bach-brandenburg3': 'Brandenburgisches Konzert Nr. 3 G-Dur BWV 1048',
  'bach-wtc1': 'Das Wohltemperierte Klavier I Präludium C-Dur BWV 846',
  'bach-goldberg': 'Goldberg-Variationen BWV 988 Aria',
  'vivaldi-spring': 'Le quattro stagioni: La primavera Op. 8 No. 1',
  'vivaldi-summer': "Le quattro stagioni: L'estate Op. 8 No. 2",
  'pachelbel-canon': 'Kanon und Gigue in D-Dur',
  'handel-hallelujah': 'Messiah HWV 56: Hallelujah',
  'handel-water': 'Water Music Suite No. 2 HWV 349: Alla Hornpipe',

  // Classical
  'haydn-surprise': 'Sinfonie Nr. 94 G-Dur Hob. I:94 "Mit dem Paukenschlag"',
  'mozart-eine-kleine': 'Eine kleine Nachtmusik KV 525',
  'mozart-turkish-march': 'Klaviersonate Nr. 11 A-Dur KV 331: Alla Turca',
  'mozart-sym40': 'Sinfonie Nr. 40 g-Moll KV 550',
  'mozart-jupiter': 'Sinfonie Nr. 41 C-Dur KV 551 "Jupiter"',
  'mozart-figaro': 'Le nozze di Figaro KV 492 Overture',
  'mozart-magic-flute': 'Die Zauberflöte KV 620 Ouvertüre',
  'mozart-requiem-lacrimosa': 'Requiem d-Moll KV 626: Lacrimosa',
  'mozart-twinkle': '12 Variationen über "Ah, vous dirai-je, Maman" KV 265',
  'beethoven-sym5': 'Sinfonie Nr. 5 c-Moll Op. 67',
  'beethoven-pastoral1': 'Sinfonie Nr. 6 F-Dur Op. 68 "Pastorale"',
  'beethoven-elise': 'Für Elise WoO 59',
  'beethoven-pathetique2': 'Klaviersonate Nr. 8 c-Moll Op. 13 "Pathétique" II. Adagio cantabile',
  'beethoven-moonlight': 'Klaviersonate Nr. 14 cis-Moll Op. 27 Nr. 2 "Mondscheinsonate"',
  'beethoven-sym9': 'Sinfonie Nr. 9 d-Moll Op. 125 IV. An die Freude',

  // Romantic
  'schubert-unfinished': 'Sinfonie Nr. 8 h-Moll D 759 "Unvollendete"',
  'schubert-erlkonig': 'Erlkönig Op. 1 D 328',
  'schubert-ave-maria': 'Ellens dritter Gesang (Ave Maria) D 839',
  'mendelssohn-wedding': 'Ein Sommernachtstraum Op. 61: Hochzeitsmarsch',
  'mendelssohn-violin': 'Violinkonzert e-Moll Op. 64',
  'chopin-nocturne-9-2': 'Nocturne Op. 9 No. 2',
  'chopin-etude-10-3': 'Étude Op. 10 No. 3 "Tristesse"',
  'chopin-revolutionary': 'Étude Op. 10 No. 12 "Révolutionnaire"',
  'chopin-minute-waltz': 'Valse Op. 64 No. 1 "Valse du petit chien"',
  'chopin-heroic': 'Polonaise Op. 53 "Héroïque"',
  'chopin-fantaisie': 'Fantaisie-Impromptu Op. 66',
  'chopin-raindrop': 'Prélude Op. 28 No. 15 "La goutte d\'eau"',
  'chopin-grande-valse': 'Grande Valse Brillante Op. 18',
  'liszt-liebestraum': 'Liebestraum Nr. 3 S. 541',
  'liszt-campanella': 'La Campanella S. 141 No. 3',
  'paganini-caprice24': 'Capriccio Op. 1 No. 24',
  'schumann-traumerei': 'Kinderszenen Op. 15 Nr. 7: Träumerei',
  'brahms-hungarian5': 'Ungarischer Tanz Nr. 5',
  'brahms-lullaby': 'Wiegenlied Op. 49 Nr. 4',
  'brahms-sym3-3': 'Sinfonie Nr. 3 F-Dur Op. 90 III. Poco allegretto',
  'tchaikovsky-sugar-plum': 'The Nutcracker Op. 71: Dance of the Sugar Plum Fairy',
  'tchaikovsky-waltz-flowers': 'The Nutcracker Op. 71: Waltz of the Flowers',
  'tchaikovsky-piano1': 'Piano Concerto No. 1 in B-flat minor Op. 23',
  'tchaikovsky-swan-lake': 'Swan Lake Op. 20: Waltz',
  'tchaikovsky-1812': '1812 Overture Op. 49',
  'dvorak-new-world-4': 'Symfonie č. 9 e moll Op. 95 "Z Nového světa" IV. Allegro con fuoco',
  'dvorak-new-world-2': 'Symfonie č. 9 e moll Op. 95 "Z Nového světa" II. Largo',
  'smetana-moldau': 'Má vlast: Vltava',
  'bizet-carmen-prelude': 'Carmen: Prélude',
  'grieg-morning': 'Peer Gynt Suite No. 1 Op. 46: Morgenstemning',
  'grieg-mountain-king': 'Peer Gynt Suite No. 1 Op. 46: I Dovregubbens hall',
  'strauss-radetzky': 'Radetzky-Marsch Op. 228',
  'strauss-blue-danube': 'An der schönen blauen Donau Op. 314',
  'wagner-valkyries': 'Die Walküre: Walkürenritt',
  'saint-saens-swan': 'Le Carnaval des animaux: Le Cygne',
  'offenbach-can-can': 'Orphée aux enfers: Galop infernal',
  'verdi-brindisi': "La traviata: Libiamo ne' lieti calici",
  'verdi-aida-march': 'Aida: Marcia trionfale',
  'mussorgsky-pictures': 'Pictures at an Exhibition: Promenade',
  'rimsky-bumblebee': 'Flight of the Bumblebee',
  'rachmaninoff-piano2': 'Piano Concerto No. 2 in C minor Op. 18',
  'sarasate-zigeunerweisen': 'Zigeunerweisen Op. 20',
  'mascagni-intermezzo': 'Cavalleria rusticana: Intermezzo',

  // Modern
  'debussy-clair-de-lune': 'Suite bergamasque: Clair de lune',
  'debussy-arabesque1': 'Deux Arabesques: Première Arabesque',
  'satie-gymnopedie1': 'Gymnopédie No. 1',
  'ravel-pavane': 'Pavane pour une infante défunte',
  'elgar-pomp': 'Pomp and Circumstance March No. 1 Op. 39',
  'holst-jupiter': 'The Planets Op. 32: Jupiter, the Bringer of Jollity',
  'gershwin-rhapsody': 'Rhapsody in Blue',
};

export const COMPOSER_ORIGINAL_NAME: Record<string, string> = {
  'J.S.バッハ': 'Johann Sebastian Bach',
  'ヴィヴァルディ': 'Antonio Vivaldi',
  'パッヘルベル': 'Johann Pachelbel',
  'ヘンデル': 'George Frideric Handel',
  'ハイドン': 'Joseph Haydn',
  'モーツァルト': 'Wolfgang Amadeus Mozart',
  'ベートーヴェン': 'Ludwig van Beethoven',
  'シューベルト': 'Franz Schubert',
  'メンデルスゾーン': 'Felix Mendelssohn',
  'ショパン': 'Frédéric Chopin',
  'リスト': 'Franz Liszt',
  'パガニーニ': 'Niccolò Paganini',
  'シューマン': 'Robert Schumann',
  'ブラームス': 'Johannes Brahms',
  'チャイコフスキー': 'Pyotr Ilyich Tchaikovsky',
  'ドヴォルザーク': 'Antonín Dvořák',
  'スメタナ': 'Bedřich Smetana',
  'ビゼー': 'Georges Bizet',
  'グリーグ': 'Edvard Grieg',
  'ヨハン・シュトラウス1世': 'Johann Strauss I',
  'ヨハン・シュトラウス2世': 'Johann Strauss II',
  'ワーグナー': 'Richard Wagner',
  'サン＝サーンス': 'Camille Saint-Saëns',
  'オッフェンバック': 'Jacques Offenbach',
  'ヴェルディ': 'Giuseppe Verdi',
  'ムソルグスキー': 'Modest Mussorgsky',
  'リムスキー＝コルサコフ': 'Nikolai Rimsky-Korsakov',
  'ラフマニノフ': 'Sergei Rachmaninoff',
  'サラサーテ': 'Pablo de Sarasate',
  'マスカーニ': 'Pietro Mascagni',
  'ドビュッシー': 'Claude Debussy',
  'サティ': 'Erik Satie',
  'ラヴェル': 'Maurice Ravel',
  'エルガー': 'Edward Elgar',
  'ホルスト': 'Gustav Holst',
  'ガーシュウィン': 'George Gershwin',
};

function findLatinAlias(aliases: string[]): string | null {
  const latin = aliases.filter((a) => /[A-Za-zÀ-ÖØ-öø-ÿ]{3,}/.test(a));
  if (latin.length === 0) return null;
  return latin.sort((a, b) => b.length - a.length)[0];
}

export function getTrackOriginalTitle(track: Pick<Track, 'id' | 'titleJa' | 'titleAliases'>): string {
  return TRACK_ORIGINAL_TITLE[track.id] ?? findLatinAlias(track.titleAliases) ?? track.titleJa;
}

export function getComposerOriginalName(
  composerJa: string,
  composerAliases: string[] = []
): string {
  return COMPOSER_ORIGINAL_NAME[composerJa] ?? findLatinAlias(composerAliases) ?? composerJa;
}

export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query.trim())}`;
}

export function getTrackYoutubeSearchUrl(
  track: Pick<Track, 'id' | 'titleJa' | 'titleAliases' | 'composerJa' | 'composerAliases'>
): string {
  const origTitle = getTrackOriginalTitle(track);
  const origComposer = getComposerOriginalName(track.composerJa, track.composerAliases);
  const query = origTitle.toLowerCase().includes(origComposer.toLowerCase())
    ? origTitle
    : `${origComposer} ${origTitle}`;
  return youtubeSearchUrl(query);
}

export function getComposerYoutubeSearchUrl(
  composerJa: string,
  composerAliases: string[] = []
): string {
  return youtubeSearchUrl(getComposerOriginalName(composerJa, composerAliases));
}
