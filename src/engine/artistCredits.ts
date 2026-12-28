const FEATURE = String.raw`(?:feat\.?|ft\.?|featuring)`;
const BRACKETED_FEATURE = new RegExp(String.raw`\(\s*${FEATURE}\s+([^()]*)\)|\[\s*${FEATURE}\s+([^\[\]]*)\]`, 'gi');
const BARE_FEATURE = new RegExp(String.raw`\s+${FEATURE}\s+`, 'gi');

export function artistCredits(artist: string, title: string): string[] {
  const features: string[] = [];
  function extract(text: string) {
    const unbracketed = text.replace(BRACKETED_FEATURE, (_match, parens: string | undefined, brackets: string | undefined) => {
      features.push(parens ?? brackets ?? '');
      return ' ';
    });
    const [main, ...featured] = unbracketed.split(BARE_FEATURE);
    features.push(...featured);
    return main;
  }
  const main = extract(artist);
  extract(title);
  return [main, ...features].flatMap((credit) => credit.split(';').map((name) => name.trim())).filter(Boolean);
}
