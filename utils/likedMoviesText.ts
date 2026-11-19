/** "1 polubiony film", "3 polubione filmy", "5 polubionych filmów". */
export function likedMoviesText(count: number): string {
  if (count === 1) return '1 polubiony film';

  const lastTwo = count % 100;
  const last = count % 10;
  const isFew = last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14);

  return isFew ? `${count} polubione filmy` : `${count} polubionych filmów`;
}