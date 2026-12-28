import { artistCredits } from './artistCredits';

/** British/American and other common spelling variants, mapped to one form. */
const SPELLING: Record<string, string> = {
  saviour: 'savior', colour: 'color', colours: 'colors', favourite: 'favorite', honour: 'honor',
  neighbour: 'neighbor', neighbours: 'neighbors', harbour: 'harbor', labour: 'labor', rumour: 'rumor',
  rumours: 'rumors', behaviour: 'behavior', armour: 'armor', parlour: 'parlor', splendour: 'splendor',
  valour: 'valor', vapour: 'vapor', glamour: 'glamor', humour: 'humor', flavour: 'flavor',
  endeavour: 'endeavor', fervour: 'fervor', ardour: 'ardor', candour: 'candor', clamour: 'clamor',
  odour: 'odor', vigour: 'vigor', centre: 'center', theatre: 'theater', metre: 'meter', grey: 'gray',
  realise: 'realize', apologise: 'apologize', jewellery: 'jewelry', travelling: 'traveling',
  traveller: 'traveler', cancelled: 'canceled', okay: 'ok', n: 'and',
  mister: 'mr', doctor: 'dr', pt: 'part',
};

const UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** "seven" -> "7", "twenty one" -> "21", so number words and digits match. */
function numbersToDigits(words: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const unit = UNITS.indexOf(words[i]);
    const ten = TENS.indexOf(words[i]);
    if (unit >= 0) out.push(String(unit));
    else if (ten >= 2) {
      const next = UNITS.indexOf(words[i + 1] ?? '');
      if (next >= 1 && next <= 9) {
        out.push(String(ten * 10 + next));
        i++;
      } else out.push(String(ten * 10));
    } else out.push(words[i]);
  }
  return out;
}

const ARTICLES = new Set(['the', 'a', 'an']);

/**
 * Lower-case, strip accents and punctuation, unify "&"/"+"/"and", spelling variants and
 * (unless `numbers` is false) number words.
 */
export function normalize(text: string, numbers = true): string {
  const s = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[&+]/g, ' and ')
    .replace(/['’‘`´]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  if (!s) return '';
  const words = s.split(' ').map((w) => SPELLING[w] ?? w);
  return (numbers ? numbersToDigits(words) : words).join(' ');
}

/** "and" is optional anywhere: "Earth Wind Fire" matches "Earth, Wind & Fire". */
const withoutAnd = (normalized: string) =>
  normalized
    .split(' ')
    .filter((w) => w !== 'and')
    .join(' ');

const SYMBOL_LETTERS: Record<string, string> = { '!': 'i', $: 's', '@': 'a' };

function stripLeadingArticle(normalized: string): string {
  const words = normalized.split(' ');
  return words.length > 1 && ARTICLES.has(words[0]) ? words.slice(1).join(' ') : normalized;
}

const compact = (s: string) => s.replace(/ /g, '');

/**
 * The full name, plus the name without bracketed parts, " - suffixes", featured artists or
 * "Pt. 2"-style endings, and with symbols used as letters spelled out (P!nk, Ke$ha).
 */
function nameVariants(name: string): string[] {
  const noBrackets = name.replace(/[([{][^)\]}]*[)\]}]/g, ' ');
  const noSuffix = noBrackets.replace(/\s[-–—]\s.*$/, '');
  const noFeat = noSuffix.replace(/\s(feat\.?|ft\.?|featuring)\s.*$/i, '');
  const noPart = noFeat.replace(/,?\s+(pt\.?|part)\s*[\w.]+\s*$/i, '');
  const variants = [name, noBrackets, noSuffix, noFeat, noPart];
  const spelled = name.replace(/(?<=\p{L})[!$@](?=\p{L})/gu, (c) => SYMBOL_LETTERS[c]);
  if (spelled !== name) variants.push(spelled);
  return variants.filter((v) => v.trim());
}


// QWERTY rows; neighbouring keys are on the same row (±1) or the rows above/below (staggered).
const KEY_ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const KEY_POS = new Map<string, [number, number]>();
KEY_ROWS.forEach((row, r) => [...row].forEach((ch, i) => KEY_POS.set(ch, [r, i])));

export function areNeighbourKeys(a: string, b: string): boolean {
  const pa = KEY_POS.get(a);
  const pb = KEY_POS.get(b);
  if (!pa || !pb) return false;
  const [ra, ia] = pa;
  const [rb, ib] = pb;
  if (ra === rb) return Math.abs(ia - ib) === 1;
  if (rb === ra + 1) return ib === ia || ib === ia - 1;
  if (rb === ra - 1) return ib === ia || ib === ia + 1;
  return false;
}

/** A single edit, attributed to a position in the official answer. */
interface Edit {
  kind: 'swap' | 'missing' | 'extra' | 'slip' | 'wrong';
  cost: number;
  keyIndex: number;
}

/**
 * Typing-error distance from `typed` to `key` (both without spaces), with the edits used.
 * Swapped neighbours, a missing letter, an extra letter, or a neighbouring-key slip cost 1;
 * any other wrong letter costs 2.
 */
export function typingDistance(typed: string, key: string): { cost: number; edits: Edit[] } {
  const n = typed.length;
  const m = key.length;
  const d: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;
  const subCost = (i: number, j: number) =>
    typed[i - 1] === key[j - 1] ? 0 : areNeighbourKeys(typed[i - 1], key[j - 1]) ? 1 : 2;
  const canSwap = (i: number, j: number) =>
    i > 1 && j > 1 && typed[i - 1] === key[j - 2] && typed[i - 2] === key[j - 1] && typed[i - 1] !== typed[i - 2];
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      let best = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + subCost(i, j));
      if (canSwap(i, j)) best = Math.min(best, d[i - 2][j - 2] + 1);
      d[i][j] = best;
    }
  }
  const edits: Edit[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + subCost(i, j)) {
      const cost = subCost(i, j);
      if (cost) edits.push({ kind: cost === 1 ? 'slip' : 'wrong', cost, keyIndex: j - 1 });
      i--;
      j--;
    } else if (canSwap(i, j) && d[i][j] === d[i - 2][j - 2] + 1) {
      edits.push({ kind: 'swap', cost: 1, keyIndex: j - 1 });
      i -= 2;
      j -= 2;
    } else if (j > 0 && d[i][j] === d[i][j - 1] + 1) {
      edits.push({ kind: 'missing', cost: 1, keyIndex: j - 1 });
      j--;
    } else {
      edits.push({ kind: 'extra', cost: 1, keyIndex: Math.max(0, j - 1) });
      i--;
    }
  }
  return { cost: d[n][m], edits };
}

/** Total typo cost forgiven on Enter, by answer length (letters and digits): 1 from 10, 2 from 16. */
export function typoAllowance(length: number): number {
  if (length >= 16) return 2;
  if (length >= 10) return 1;
  return 0;
}

/** Per-word cap: short words only forgive a swap; 5–7 letters allow 1; 8+ allow 2. */
function wordEditsOk(word: string, edits: Edit[]): boolean {
  const cost = edits.reduce((sum, e) => sum + e.cost, 0);
  if (word.length <= 4) return edits.length <= 1 && edits.every((e) => e.kind === 'swap');
  if (word.length <= 7) return cost <= 1;
  return cost <= 2;
}

/** Whether a typed answer is within the typo rules for one official spelling. */
function typoAccepted(typed: string, spaced: string): boolean {
  const key = compact(spaced);
  const allowance = typoAllowance(key.length);
  if (!allowance) return false;
  const { cost, edits } = typingDistance(typed, key);
  if (cost > allowance) return false;
  const words = spaced.split(' ');
  const wordOf: number[] = [];
  words.forEach((w, wi) => [...w].forEach(() => wordOf.push(wi)));
  return words.every((w, wi) =>
    wordEditsOk(
      w,
      edits.filter((e) => wordOf[Math.min(e.keyIndex, wordOf.length - 1)] === wi),
    ),
  );
}

const wordInitials = (spaced: string) =>
  spaced
    .split(' ')
    .map((w) => w[0])
    .join('');
/**
 * accept: correct (exact, or within the typo rules).
 * close:  a few typos, the right words in another order, or the answer plus extra words.
 */
export type Verdict = 'accept' | 'close' | 'miss';

export interface NameMatcher {
  /** Exact match (after normalization). Safe to run on every keystroke. */
  matches(input: string): boolean;
  /** Fuller check for a submitted answer (Enter), including initials, typos and near-misses. */
  check(input: string): Verdict;
}

export function createNameMatcher(name: string, aliases: string[] = []): NameMatcher {
  // Compact form (no spaces) -> spaced form, for every accepted way of writing the name.
  const keys = new Map<string, string>();
  const initials = new Set<string>();
  for (const raw of [name, ...aliases]) {
    for (const variant of nameVariants(raw)) {
      const n = normalize(variant);
      if (!n) continue;
      for (const form of [n, withoutAnd(n)]) {
        for (const f of [form, stripLeadingArticle(form)]) if (f) keys.set(compact(f), f);
      }
      // Initials need 3+ words and must include every word, articles too.
      // They use the words as written, so "One More Time" is OMT, not 1MT.
      const words = normalize(variant, false).split(' ');
      if (words.length >= 3) initials.add(wordInitials(words.join(' ')));
    }
  }

  const inputForms = (n: string) =>
    [...new Set([n, stripLeadingArticle(n), withoutAnd(n), stripLeadingArticle(withoutAnd(n))])].filter(Boolean);

  const matches = (input: string) => {
    const n = normalize(input);
    if (!n) return false;
    return inputForms(n).some((f) => keys.has(compact(f)));
  };

  const check = (input: string): Verdict => {
    if (matches(input)) return 'accept';
    const n = normalize(input);
    if (!n) return 'miss';
    if (initials.has(compact(n))) return 'accept';
    let close = false;
    for (const form of inputForms(n)) {
      const c = compact(form);
      const words = form.split(' ');
      for (const [key, spaced] of keys) {
        if (typoAccepted(c, spaced)) return 'accept';
        if (typingDistance(c, key).cost <= Math.max(2, Math.floor(key.length / 4))) close = true;
        const keyWords = spaced.split(' ');
        const reordered = words.length === keyWords.length && [...words].sort().join(' ') === [...keyWords].sort().join(' ');
        const extraWords = words.length > keyWords.length && keyWords.every((w) => words.includes(w));
        if (reordered || extraWords) close = true;
      }
    }
    return close ? 'close' : 'miss';
  };

  return { matches, check };
}

const NO_MATCH: NameMatcher = { matches: () => false, check: () => 'miss' };

export interface SongMatcher {
  title: NameMatcher;
  artist: NameMatcher;
}

export function createSongMatcher(song: {
  title: string;
  artist: string;
  titleAliases: string[];
  artistAliases: string[];
}): SongMatcher {
  const credits = artistCredits(song.artist, song.title).filter((credit) => credit !== song.artist.trim());
  return {
    title: createNameMatcher(song.title, song.titleAliases),
    artist: song.artist.trim() || credits.length
      ? createNameMatcher(song.artist, [...song.artistAliases, ...credits])
      : NO_MATCH,
  };
}
