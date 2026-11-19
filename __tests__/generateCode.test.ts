import {
  CODE_LENGTH,
  generateCode,
  isValidCode,
  normalizeCode,
} from '@/utils/generateCode';

describe('generateCode', () => {
  it('generuje kod o długości 6 znaków', () => {
    expect(generateCode()).toHaveLength(CODE_LENGTH);
    expect(CODE_LENGTH).toBe(6);
  });

  it('używa wyłącznie dozwolonego alfabetu (bez 0, O, 1, I, L)', () => {
    for (let i = 0; i < 2000; i++) {
      expect(generateCode()).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
    }
  });

  it('prawie nigdy się nie powtarza (10 000 kodów)', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 10000; i++) codes.add(generateCode());

    // przy 31^6 kombinacjach kolizje są bardzo rzadkie
    expect(codes.size).toBeGreaterThan(9990);
  });
});

describe('normalizeCode', () => {
  it('usuwa spacje i zamienia litery na wielkie', () => {
    expect(normalizeCode('  k3u7h6 ')).toBe('K3U7H6');
  });
});

describe('isValidCode', () => {
  it.each(['K3U7H6', 'k3u7h6', '  K3U7H6  ', 'ABCDEF', '234567'])(
    'akceptuje poprawny kod: "%s"',
    (value) => {
      expect(isValidCode(value)).toBe(true);
    },
  );

  it.each([
    ['za krótki', 'K3U7H'],
    ['za długi', 'K3U7H67'],
    ['zawiera O', 'K3U7O6'],
    ['zawiera 0', 'K3U706'],
    ['zawiera 1', 'K3U716'],
    ['zawiera I', 'K3U7I6'],
    ['zawiera L', 'K3U7L6'],
    ['pusty', ''],
    ['odnośnik', 'https://example.com'],
    ['znaki specjalne', 'K3U-H6'],
  ])('odrzuca niepoprawny kod (%s)', (_name, value) => {
    expect(isValidCode(value)).toBe(false);
  });
});