import { describe, expect, it } from 'vitest';
import { createNameMatcher } from './matching';

const exact = (name: string, aliases?: string[]) => createNameMatcher(name, aliases).matches;
const check = (name: string, typed: string) => createNameMatcher(name).check(typed);

describe('createNameMatcher', () => {
  it('ignores case, punctuation and accents', () => {
    const m = exact("Don't Stop Me Now!");
    expect(m('dont stop me now')).toBe(true);
    expect(exact('Beyoncé')('BEYONCE')).toBe(true);
    expect(exact('AC/DC')('acdc')).toBe(true);
  });

  it('treats and, & and + as equivalent', () => {
    const m = exact('Florence + the Machine');
    expect(m('florence and the machine')).toBe(true);
    expect(m('Florence & the Machine')).toBe(true);
    expect(exact("Rock 'n' Roll")('rock and roll')).toBe(true);
  });

  it('accepts spelling variants and a missing leading article', () => {
    expect(exact('Saviour')('savior')).toBe(true);
    expect(exact('The Beatles')('beatles')).toBe(true);
    expect(exact('Beatles')('the beatles')).toBe(true);
  });

  it('accepts the title without bracketed parts, suffixes or featured artists', () => {
    expect(exact('Bohemian Rhapsody (Remastered 2011)')('bohemian rhapsody')).toBe(true);
    expect(exact('Yesterday - Remastered 2009')('yesterday')).toBe(true);
    expect(exact('Stay feat. Justin Bieber')('stay')).toBe(true);
  });

  it('drops version extras in brackets or after a spaced hyphen', () => {
    for (const [name, typed] of [
      ['Hold On (Studio Version)', 'hold on'],
      ['Hey Jude - 2015 Remaster', 'hey jude'],
      ['Creep (Acoustic)', 'creep'],
      ['Shape of You [Official Video]', 'shape of you'],
      ['Old Town Road (Remix) [feat. Billy Ray Cyrus]', 'old town road'],
      ["(I Can't Get No) Satisfaction", 'satisfaction'],
      ['Another Brick in the Wall, Pt. 2', 'another brick in the wall'],
    ]) {
      expect(exact(name)(typed), `${typed} for ${name}`).toBe(true);
    }
  });

  it('matches number words, abbreviations, symbol letters and an omitted "and"', () => {
    expect(exact('7 Rings')('seven rings')).toBe(true);
    expect(exact('twenty one pilots')('21 pilots')).toBe(true);
    expect(exact('Mr. Brightside')('mister brightside')).toBe(true);
    expect(exact('P!nk')('pink')).toBe(true);
    expect(exact('Ke$ha')('kesha')).toBe(true);
    expect(exact('Earth, Wind & Fire')('earth wind fire')).toBe(true);
    expect(check('One More Time', 'OMT')).toBe('accept');
    expect(exact('Simon & Garfunkel')('simon')).toBe(false);
  });

  it('requires Enter for initials of 3+ word names, including articles', () => {
    const m = createNameMatcher('The Wonderful Blood');
    expect(m.matches('TWB')).toBe(false);
    expect(m.matches('t.w.b.')).toBe(false);
    expect(m.check('TWB')).toBe('accept');
    expect(m.check('t.w.b.')).toBe('accept');
    expect(m.check('WB')).toBe('miss');
    expect(check('Blue Monday', 'BM')).toBe('miss');
    expect(exact('The Wonderful Blood', ['TWB'])('TWB')).toBe(true);
  });

  it('never accepts typos or unfinished answers while typing', () => {
    expect(exact('Bohemian Rhapsody')('bohemian rapsody')).toBe(false);
    const typeOut = (answer: string, matcher: (s: string) => boolean) =>
      [...answer].findIndex((_, i) => matcher(answer.slice(0, i + 1))) + 1;
    for (const answer of ['Bohemian Rhapsody', 'Wonderwall', 'Midnight Train to Nowhere', 'Slow Dancing in the Kitchen']) {
      expect(typeOut(answer, exact(answer))).toBe(answer.length);
    }
  });

  it('on Enter, forgives typing errors within the allowance (1 from 10 letters, 2 from 16)', () => {
    const blood = 'The Wonderful Blood';
    expect(check(blood, 'hte wonderful blood')).toBe('accept'); // swap
    expect(check(blood, 'hte wonderfuk blood')).toBe('accept'); // swap + neighbouring key
    expect(check(blood, 'the wonderfull blood')).toBe('accept'); // extra letter
    expect(check(blood, 'the wonderful blod')).toBe('accept'); // missing letter
    expect(check('Wonderwall', 'wonderwal')).toBe('accept');
    expect(check('Bohemian Rhapsody', 'bohemain rhapsdoy')).toBe('accept');
    expect(check('Bohemian Rhapsody', 'xohemian rhapsody')).toBe('accept'); // first letter may be wrong
    expect(check('Midnight Train to Nowhere', 'midnigth trian to nowhree')).toBe('close'); // 3 errors
    expect(check('Hello', 'hallo')).toBe('close'); // too short for typos
  });

  it('on Enter, caps errors per word so short words stay protected', () => {
    const blood = 'The Wonderful Blood';
    expect(check(blood, 'the wonderful flood')).toBe('close'); // b→f isn't a neighbouring key
    expect(check(blood, 'thw wonderful blood')).toBe('close'); // short words only forgive a swap
    expect(check(blood, 'tha wonderful blood')).toBe('close');
    expect(check(blood, 'the wonderfulblood')).toBe('accept'); // spaces don't matter
  });

  it('on Enter, reports reordered words or extra words as close', () => {
    expect(check('Bohemian Rhapsody', 'rhapsody bohemian')).toBe('close');
    expect(check('Bohemian Rhapsody', 'bohemian rhapsody queen')).toBe('close');
    expect(check('Bohemian Rhapsody', 'we will rock you')).toBe('miss');
    expect(check('Hello', 'goodbye')).toBe('miss');
  });

  it('accepts aliases and rejects empty input', () => {
    const m = exact('Symphony No. 9', ['Ode to Joy']);
    expect(m('ode to joy')).toBe(true);
    expect(m('   ')).toBe(false);
    expect(m('?!')).toBe(false);
  });
});
