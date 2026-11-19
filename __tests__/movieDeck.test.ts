import { getMovies } from '@/api/tmdbApi';
import { buildMovieDeck } from '@/services/movieDeck';

jest.mock('@/api/tmdbApi', () => ({ getMovies: jest.fn() }));

const mockGetMovies = getMovies as jest.Mock;

const movie = (id: number, withPoster = true) => ({
  id,
  title: `Film ${id}`,
  overview: '',
  poster_path: withPoster ? `/p${id}.jpg` : '',
  release_date: '2020-01-01',
  vote_average: 7,
  trailer_url: undefined, // Firestore nie przyjmuje undefined
});

const range = (from: number, to: number, withPoster = true) =>
  Array.from({ length: to - from + 1 }, (_, i) => movie(from + i, withPoster));

describe('buildMovieDeck (wspólna talia filmów)', () => {
  beforeEach(() => mockGetMovies.mockReset());

  it('pobiera dwie strony wyników dla wybranego gatunku', async () => {
    mockGetMovies.mockResolvedValue(range(1, 20));

    await buildMovieDeck(35);

    expect(mockGetMovies).toHaveBeenCalledWith(35, 1);
    expect(mockGetMovies).toHaveBeenCalledWith(35, 2);
    expect(mockGetMovies).toHaveBeenCalledTimes(2);
  });

  it('zwraca co najwyżej 25 filmów', async () => {
    mockGetMovies
      .mockResolvedValueOnce(range(1, 20))
      .mockResolvedValueOnce(range(21, 40));

    const deck = await buildMovieDeck(null);

    expect(deck).toHaveLength(25);
  });

  it('usuwa duplikaty występujące na obu stronach', async () => {
    mockGetMovies
      .mockResolvedValueOnce(range(1, 15))
      .mockResolvedValueOnce(range(10, 20));

    const deck = await buildMovieDeck(null);
    const ids = deck.map((m) => m.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(20); // ID 1-20, bez powtórzeń
  });

  it('pomija filmy bez plakatu', async () => {
    mockGetMovies
      .mockResolvedValueOnce([...range(1, 5), ...range(6, 10, false)])
      .mockResolvedValueOnce([]);

    const deck = await buildMovieDeck(null);

    expect(deck).toHaveLength(5);
    expect(deck.every((m) => Boolean(m.poster_path))).toBe(true);
  });

  it('usuwa pola undefined (wymóg Firestore)', async () => {
    mockGetMovies
      .mockResolvedValueOnce(range(1, 3))
      .mockResolvedValueOnce([]);

    const deck = await buildMovieDeck(null);

    for (const m of deck) {
      expect('trailer_url' in m).toBe(false);
    }
  });

  it('miesza kolejność, ale nie gubi filmów', async () => {
    mockGetMovies
      .mockResolvedValueOnce(range(1, 20))
      .mockResolvedValueOnce([]);

    const deck = await buildMovieDeck(null);
    const ids = deck.map((m) => m.id).sort((a, b) => a - b);

    expect(ids).toEqual(range(1, 20).map((m) => m.id));
  });

  it('zwraca pustą talię, gdy nie ma żadnych filmów', async () => {
    mockGetMovies.mockResolvedValue([]);

    expect(await buildMovieDeck(null)).toEqual([]);
  });
});