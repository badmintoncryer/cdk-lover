export type Lang = 'ja' | 'en';

export const CATEGORIES = ['good', 'bad', 'wish', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

const dict = {
  board: { ja: 'ボード', en: 'Board' },
  people: { ja: '参加者', en: 'People' },
  screen: { ja: 'スクリーン', en: 'Screen' },
  architecture: { ja: '構成', en: 'Architecture' },
  sessions: { ja: 'セッション', en: 'Sessions' },
  noSessions: { ja: 'まだセッションがありません', en: 'No sessions yet' },
  'cat.good': { ja: '好きなところ', en: 'Love' },
  'cat.bad': { ja: 'つらみ', en: 'Pain' },
  'cat.wish': { ja: 'こうしてほしい', en: 'Wish' },
  'cat.other': { ja: 'その他・CDK に言いたいこと', en: 'Anything else' },
  allCategories: { ja: 'すべて', en: 'All' },
  sortNew: { ja: '新しい順', en: 'Newest' },
  sortTop: { ja: '+1 が多い順', en: 'Most +1' },
  showOriginal: { ja: '原文', en: 'Original' },
  showTranslation: { ja: '訳文', en: 'Translation' },
  empty: { ja: 'まだ意見がありません', en: 'No feedback yet' },
  notes: { ja: '件', en: 'posts' },
  noProfiles: { ja: 'まだ誰も登録していません', en: 'No profiles yet' },
  summary: { ja: 'AI まとめ', en: 'AI summary' },
  autoTranslated: { ja: '自動翻訳', en: 'Translated' },
  category: { ja: 'カテゴリ', en: 'Category' },
  noMatch: { ja: 'この条件の意見はありません', en: 'Nothing matches this filter' },
  searchPeople: { ja: '名前やひとことで検索', en: 'Search by name or intro' },
  statNotes: { ja: '意見', en: 'Posts' },
  statVotes: { ja: '+1', en: 'Votes' },
  fullscreen: { ja: '全画面', en: 'Fullscreen' },
  rotateHint: {
    ja: 'スマホを横向きにすると全カテゴリを見やすくなります',
    en: 'Turn your phone sideways for a better view',
  },
  organizer: { ja: '主催者', en: 'Organizer' },
  readMore: { ja: '全文を表示', en: 'Show all' },
  readLess: { ja: '閉じる', en: 'Show less' },
  noSummary: { ja: 'まだ AI まとめはありません', en: 'No summary yet' },
  thanksTitle: { ja: 'ご参加ありがとうございました！', en: 'Thank you for joining!' },
  thanksBody: {
    ja: 'CDK Lovers は AWS re:Invent のコミュニティセッションとして開催され、無事に終了しました。CDK の好きなところ・つらみ・こうしてほしいことをたくさん寄せていただき、ありがとうございました。各セッションのボードはアーカイブとしてこのまま閲覧できます。',
    en: 'CDK Lovers ran as a community session at AWS re:Invent and has now wrapped up. Thank you for all the love, pain points and wishes you shared about CDK. Each session board stays here as a read-only archive.',
  },
  archived: { ja: 'アーカイブ', en: 'Archived' },
  archivedNotice: {
    ja: 'このイベントは終了しました。ご参加ありがとうございました！ボードは閲覧のみのアーカイブです。',
    en: 'This event has ended. Thank you for joining! The board is kept as a read-only archive.',
  },
} as const;

export type MessageKey = keyof typeof dict;

export function t(lang: Lang, key: MessageKey): string {
  return dict[key][lang];
}

export function categoryLabel(lang: Lang, c: string): string {
  return (CATEGORIES as readonly string[]).includes(c) ? t(lang, `cat.${c}` as MessageKey) : c;
}

export function isLang(v: unknown): v is Lang {
  return v === 'ja' || v === 'en';
}
