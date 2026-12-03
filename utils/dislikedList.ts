export type DislikedEntry = { id: number; genre_ids?: number[] };

export const MAX_DISLIKED_ENTRIES = 300;

export function appendDisliked(
  entries: DislikedEntry[],
  movie: { id: number; genre_ids?: number[] },
): DislikedEntry[] {
  const withoutDuplicate = entries.filter((entry) => entry.id !== movie.id);

  return [
    ...withoutDuplicate,
    { id: movie.id, genre_ids: movie.genre_ids },
  ].slice(-MAX_DISLIKED_ENTRIES);
}