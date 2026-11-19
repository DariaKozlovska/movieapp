import { likedMoviesText } from '@/utils/likedMoviesText';

describe('likedMoviesText (odmiana liczebnika)', () => {
  it.each([
    [1, '1 polubiony film'],
    [2, '2 polubione filmy'],
    [3, '3 polubione filmy'],
    [4, '4 polubione filmy'],
    [5, '5 polubionych filmów'],
    [11, '11 polubionych filmów'],
    [12, '12 polubionych filmów'],
    [14, '14 polubionych filmów'],
    [21, '21 polubionych filmów'],
    [22, '22 polubione filmy'],
    [25, '25 polubionych filmów'],
    [102, '102 polubione filmy'],
    [112, '112 polubionych filmów'],
  ])('%i -> "%s"', (count, expected) => {
    expect(likedMoviesText(count)).toBe(expected);
  });
});