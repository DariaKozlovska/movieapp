import { formatSeconds } from '@/utils/formatSeconds';

describe('formatSeconds', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [59, '0:59'],
    [60, '1:00'],
    [65, '1:05'],
    [266, '4:26'], 
    [300, '5:00'], 
  ])('%i s -> %s', (seconds, expected) => {
    expect(formatSeconds(seconds)).toBe(expected);
  });
});