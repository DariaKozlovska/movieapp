import {
  buildTasteProfile,
  rankMovies,
  tokenize,
  watchedWeight,
  type RecMovie,
  type TasteInput,
} from '@/services/recommendation';
import { appendDisliked, MAX_DISLIKED_ENTRIES } from '@/utils/dislikedList';

const COMEDY = 35;
const DRAMA = 18;
const HORROR = 27;
const SCIFI = 878;
const ADVENTURE = 12;

const movie = (
  id: number,
  genres: number[],
  rating = 7,
  overview = '',
): RecMovie => ({ id, genre_ids: genres, vote_average: rating, overview });

const many = (count: number, genres: number[], startId = 1000): RecMovie[] =>
  Array.from({ length: count }, (_, i) => movie(startId + i, genres));

const emptyInput: TasteInput = { liked: [], watched: [], disliked: [] };

const PLAIN = { diversity: 0, explore: 0 };

describe('watchedWeight (waga ocenionego filmu)', () => {
  it.each([
    [5, 1],
    [4, 0.625],
    [3, 0.25],
    [1, -0.5],
    [undefined, 0.25],
  ])('ocena %s -> %s', (rating, expected) => {
    expect(watchedWeight(rating)).toBeCloseTo(expected);
  });

  it('ogranicza oceny spoza skali 1-5', () => {
    expect(watchedWeight(9)).toBeCloseTo(1);
    expect(watchedWeight(-3)).toBeCloseTo(-0.5);
  });
});

describe('tokenize', () => {
  it('pomija krótkie słowa i słowa pospolite', () => {
    expect(tokenize('A crew travels to deep space')).toEqual([
      'crew',
      'travels',
      'deep',
      'space',
    ]);
  });

  it('obsługuje polskie litery', () => {
    expect(tokenize('Załoga ratuje świat')).toEqual(['załoga', 'ratuje', 'świat']);
  });
});

describe('buildTasteProfile', () => {
  it('pusty profil nie ma sygnałów ani wag', () => {
    const profile = buildTasteProfile(emptyInput);

    expect(profile.signalCount).toBe(0);
    expect(profile.genreWeights).toEqual({});
  });

  it('polubienia zwiększają wagę gatunku, ale nigdy do 1', () => {
    const few = buildTasteProfile({ ...emptyInput, liked: many(1, [COMEDY]) });
    const lots = buildTasteProfile({ ...emptyInput, liked: many(20, [COMEDY]) });

    expect(few.genreWeights[COMEDY]).toBeGreaterThan(0);
    expect(lots.genreWeights[COMEDY]).toBeGreaterThan(few.genreWeights[COMEDY]);
    expect(lots.genreWeights[COMEDY]).toBeLessThan(1);
  });

  it('odrzucone filmy obniżają wagę gatunku', () => {
    const profile = buildTasteProfile({
      ...emptyInput,
      disliked: many(5, [HORROR]),
    });

    expect(profile.genreWeights[HORROR]).toBeLessThan(0);
  });

  it('wysoka ocena zwiększa, a niska zmniejsza wagę gatunku', () => {
    const loved = buildTasteProfile({
      ...emptyInput,
      watched: [{ ...movie(1, [DRAMA]), userRating: 5 }],
    });
    const hated = buildTasteProfile({
      ...emptyInput,
      watched: [{ ...movie(1, [DRAMA]), userRating: 1 }],
    });

    expect(loved.genreWeights[DRAMA]).toBeGreaterThan(0);
    expect(hated.genreWeights[DRAMA]).toBeLessThan(0);
  });

  it('wagi gatunków mieszczą się w przedziale od -1 do 1', () => {
    const profile = buildTasteProfile({
      liked: many(30, [COMEDY, DRAMA]),
      watched: [],
      disliked: many(30, [HORROR]),
    });

    for (const weight of Object.values(profile.genreWeights)) {
      expect(weight).toBeGreaterThan(-1);
      expect(weight).toBeLessThan(1);
    }
  });

  it('słowo z opisu trafia do profilu dopiero po 2 filmach', () => {
    const profile = buildTasteProfile({
      ...emptyInput,
      liked: [
        movie(1, [SCIFI], 7, 'A crew travels to space'),
        movie(2, [SCIFI], 7, 'Lost in space after a storm'),
      ],
    });

    expect(profile.termWeights.space).toBe(1);
    expect(profile.termWeights.crew).toBeUndefined(); 
  });
});

describe('rankMovies', () => {
  it('zwraca te same filmy, każdy raz (także z losowaniem)', () => {
    const candidates = many(15, [COMEDY, DRAMA]);
    let seed = 0.37;
    const random = () => (seed = (seed * 9301 + 49297) % 1);

    const ranked = rankMovies(candidates, buildTasteProfile(emptyInput), {
      explore: 0.5,
      random,
    });

    expect(ranked.map((r) => r.movie.id).sort()).toEqual(
      candidates.map((m) => m.id).sort(),
    );
  });

  it('dla pustej listy zwraca pustą listę', () => {
    expect(rankMovies([], buildTasteProfile(emptyInput))).toEqual([]);
  });

  it('zimny start: porządek według oceny filmu', () => {
    const candidates = [
      movie(1, [COMEDY], 5.5),
      movie(2, [DRAMA], 8.5),
      movie(3, [HORROR], 7),
    ];

    const ranked = rankMovies(candidates, buildTasteProfile(emptyInput), PLAIN);

    expect(ranked.map((r) => r.movie.id)).toEqual([2, 3, 1]);
    expect(ranked.every((r) => !r.personalized)).toBe(true);
  });

  it('wyżej ustawia gatunek, który użytkownik lubi', () => {
    const profile = buildTasteProfile({ ...emptyInput, liked: many(5, [COMEDY]) });

    const ranked = rankMovies(
      [movie(1, [DRAMA], 7), movie(2, [COMEDY], 7)],
      profile,
      PLAIN,
    );

    expect(ranked[0].movie.id).toBe(2);
  });

  it('niżej ustawia gatunek, który użytkownik odrzucał', () => {
    const profile = buildTasteProfile({
      ...emptyInput,
      disliked: many(5, [HORROR]),
    });

    const ranked = rankMovies(
      [movie(1, [HORROR], 7), movie(2, [COMEDY], 7)],
      profile,
      PLAIN,
    );

    expect(ranked[0].movie.id).toBe(2);
  });

  it('wyżej ustawia film z podobnym opisem przy tym samym gatunku', () => {
    const profile = buildTasteProfile({
      ...emptyInput,
      liked: [
        movie(1, [SCIFI], 7, 'A crew travels to space'),
        movie(2, [SCIFI], 7, 'Lost in space with a small crew'),
        movie(3, [SCIFI], 7, 'Deep space mission'),
      ],
    });

    const ranked = rankMovies(
      [
        movie(10, [ADVENTURE], 7, 'A chef opens a small restaurant'),
        movie(11, [ADVENTURE], 7, 'An old crew explores deep space'),
      ],
      profile,
      PLAIN,
    );

    expect(ranked[0].movie.id).toBe(11);
  });

  it('miesza gatunki: dwa kolejne filmy nie mają tego samego gatunku', () => {
    const profile = buildTasteProfile({
      ...emptyInput,
      liked: [...many(5, [COMEDY], 1), ...many(5, [DRAMA], 100)],
    });

    const candidates = [
      ...many(4, [COMEDY], 200),
      ...many(4, [DRAMA], 300),
    ];

    const ranked = rankMovies(candidates, profile, {
      diversity: 0.3,
      explore: 0,
    });
    const genres = ranked.map((r) => r.movie.genre_ids?.[0]);

    for (let i = 0; i < genres.length - 1; i++) {
      expect(genres[i]).not.toBe(genres[i + 1]);
    }
  });

  it('bez mieszania gatunków ten sam gatunek idzie seriami', () => {
    const profile = buildTasteProfile({
      ...emptyInput,
      liked: [...many(5, [COMEDY], 1), ...many(5, [DRAMA], 100)],
    });

    const candidates = [
      ...many(4, [COMEDY], 200),
      ...many(4, [DRAMA], 300),
    ];

    const ranked = rankMovies(candidates, profile, PLAIN);

    expect(ranked.slice(0, 4).map((r) => r.movie.genre_ids?.[0])).toEqual([
      COMEDY, COMEDY, COMEDY, COMEDY,
    ]);
  });

  it('przypięte karty zostają na początku w podanej kolejności', () => {
    const candidates = [
      movie(1, [COMEDY], 5),
      movie(2, [COMEDY], 6),
      movie(3, [COMEDY], 7),
      movie(4, [COMEDY], 8),
      movie(5, [COMEDY], 9),
    ];

    const ranked = rankMovies(candidates, buildTasteProfile(emptyInput), {
      ...PLAIN,
      pinned: [1, 2],
    });

    expect(ranked.slice(0, 2).map((r) => r.movie.id)).toEqual([1, 2]);
    expect(ranked.slice(2).map((r) => r.movie.id)).toEqual([5, 4, 3]);
  });

  it('pomija przypięte identyfikatory, których nie ma wśród kandydatów', () => {
    const ranked = rankMovies(
      [movie(1, [COMEDY], 7), movie(2, [COMEDY], 8)],
      buildTasteProfile(emptyInput),
      { ...PLAIN, pinned: [99, 1] },
    );

    expect(ranked[0].movie.id).toBe(1);
    expect(ranked).toHaveLength(2);
  });

  it('wskazuje lubiany gatunek jako powód i oznacza profil jako dopasowany', () => {
    const profile = buildTasteProfile({ ...emptyInput, liked: many(6, [COMEDY]) });

    const [first] = rankMovies([movie(1, [COMEDY, HORROR])], profile, PLAIN);

    expect(first.matchedGenreIds).toEqual([COMEDY]);
    expect(first.personalized).toBe(true);
  });

  it('nie zgłasza błędu dla filmów bez gatunków, opisu i oceny', () => {
    const profile = buildTasteProfile({ ...emptyInput, liked: many(4, [COMEDY]) });

    expect(() =>
      rankMovies([{ id: 1 }, { id: 2, genre_ids: [] }], profile, PLAIN),
    ).not.toThrow();
  });
});

describe('appendDisliked (lista odrzuconych filmów)', () => {
  it('dodaje film na koniec listy', () => {
    expect(appendDisliked([], { id: 1, genre_ids: [COMEDY] })).toEqual([
      { id: 1, genre_ids: [COMEDY] },
    ]);
  });

  it('nie tworzy duplikatów', () => {
    const list = appendDisliked(
      [{ id: 1 }, { id: 2 }],
      { id: 1, genre_ids: [COMEDY] },
    );

    expect(list.map((e) => e.id)).toEqual([2, 1]);
  });

  it('zachowuje tylko najnowsze wpisy', () => {
    let list: ReturnType<typeof appendDisliked> = [];
    for (let id = 1; id <= MAX_DISLIKED_ENTRIES + 25; id++) {
      list = appendDisliked(list, { id });
    }

    expect(list).toHaveLength(MAX_DISLIKED_ENTRIES);
    expect(list[list.length - 1].id).toBe(MAX_DISLIKED_ENTRIES + 25);
    expect(list[0].id).toBe(26);
  });
});