export type RecMovie = {
  id: number;
  genre_ids?: number[];
  overview?: string;
  vote_average?: number;
};

export type RatedMovie = RecMovie & { userRating?: number };

export type TasteInput = {
  liked: RecMovie[];
  watched: RatedMovie[];
  disliked: { genre_ids?: number[] }[];
};

export type TasteProfile = {
  genreWeights: Record<number, number>;
  termWeights: Record<string, number>;

  signalCount: number;
};

export type RankedMovie<T extends RecMovie> = {
  movie: T;
  score: number;
  matchedGenreIds: number[];
  personalized: boolean;
};

export type RankOptions = {
  pinned?: number[];
  diversity?: number;
  explore?: number;
  random?: () => number;
};


export const SIGNAL_WEIGHTS = {
  like: 1,
  dislike: -0.4,
};

export const SCORE_WEIGHTS = { genre: 0.55, quality: 0.25, text: 0.2 };

const SMOOTHING = 2; 
const FULL_CONFIDENCE_AT = 10; 
const MIN_CONFIDENCE_FOR_REASON = 0.3;
const MIN_TERM_SIGNALS = 2;
const MAX_TERMS = 40;
const MIN_MATCHED_WEIGHT = 0.25;

const DEFAULT_DIVERSITY = 0.3;
const DEFAULT_EXPLORE = 0.15;
const RECENCY_WEIGHTS = [1, 0.6, 0.3]; 


const STOPWORDS = new Set([
  'który', 'która', 'które', 'której', 'którego', 'którzy', 'oraz', 'tego',
  'tych', 'przez', 'kiedy', 'jego', 'tylko', 'także', 'żeby', 'swoje',
  'swojej', 'swojego', 'został', 'została', 'zostało', 'będzie', 'mają',
  'może', 'muszą', 'razem', 'jako', 'jest', 'przed', 'nich', 'tutaj',
  'that', 'with', 'from', 'this', 'their', 'they', 'have', 'been', 'were',
  'when', 'what', 'which', 'will', 'into', 'after', 'about', 'while',
  'there', 'where', 'them', 'than', 'then', 'also', 'must', 'only',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z\u0105\u0107\u0119\u0142\u0144\u00f3\u015b\u017a\u017c]+/)
    .filter((word) => word.length >= 4 && !STOPWORDS.has(word));
}

export function watchedWeight(rating?: number): number {
  const stars = Math.min(5, Math.max(1, rating ?? 3));
  return 0.25 + 0.75 * ((stars - 3) / 2);
}

export function buildTasteProfile(input: TasteInput): TasteProfile {
  const genreSum: Record<number, number> = {};
  const genreMass: Record<number, number> = {};
  const termSum: Record<string, number> = {};
  const termCount: Record<string, number> = {};

  const add = (
    genreIds: number[] | undefined,
    weight: number,
    overview?: string,
  ) => {
    const ids = genreIds ?? [];
    const share = ids.length > 0 ? weight / Math.sqrt(ids.length) : 0;

    for (const id of ids) {
      genreSum[id] = (genreSum[id] ?? 0) + share;
      genreMass[id] = (genreMass[id] ?? 0) + Math.abs(share);
    }

    if (weight > 0 && overview) {
      for (const term of new Set(tokenize(overview))) {
        termSum[term] = (termSum[term] ?? 0) + weight;
        termCount[term] = (termCount[term] ?? 0) + 1;
      }
    }
  };

  input.liked.forEach((m) => add(m.genre_ids, SIGNAL_WEIGHTS.like, m.overview));
  input.watched.forEach((m) =>
    add(m.genre_ids, watchedWeight(m.userRating), m.overview),
  );
  input.disliked.forEach((m) => add(m.genre_ids, SIGNAL_WEIGHTS.dislike));

  const genreWeights: Record<number, number> = {};
  for (const key of Object.keys(genreSum)) {
    const id = Number(key);
    genreWeights[id] = genreSum[id] / (genreMass[id] + SMOOTHING);
  }

  const terms = Object.keys(termSum)
    .filter((term) => termCount[term] >= MIN_TERM_SIGNALS)
    .sort((a, b) => termSum[b] - termSum[a])
    .slice(0, MAX_TERMS);

  const maxSum = terms.length > 0 ? termSum[terms[0]] : 0;
  const termWeights: Record<string, number> = {};
  for (const term of terms) termWeights[term] = termSum[term] / maxSum;

  return {
    genreWeights,
    termWeights,
    signalCount:
      input.liked.length + input.watched.length + input.disliked.length,
  };
}


function genreAffinity(
  genreIds: number[] | undefined,
  weights: Record<number, number>,
): number {
  if (!genreIds || genreIds.length === 0) return 0;
  const total = genreIds.reduce((sum, id) => sum + (weights[id] ?? 0), 0);
  return total / genreIds.length; 
}

function quality01(voteAverage?: number): number {
  const value = ((voteAverage ?? 0) - 4) / 5;
  return Math.min(1, Math.max(0, value));
}

function textSimilarity(
  overview: string | undefined,
  termWeights: Record<string, number>,
): number {
  if (!overview) return 0;

  const terms = new Set(tokenize(overview));
  if (terms.size === 0) return 0;

  let dot = 0;
  for (const term of terms) dot += termWeights[term] ?? 0;

  return dot / Math.sqrt(terms.size);
}

export function scoreMovies<T extends RecMovie>(
  candidates: T[],
  profile: TasteProfile,
): RankedMovie<T>[] {
  const confidence = Math.min(1, profile.signalCount / FULL_CONFIDENCE_AT);

  const rawText = candidates.map((m) =>
    textSimilarity(m.overview, profile.termWeights),
  );
  const maxText = Math.max(0, ...rawText);

  return candidates.map((movie, index) => {
    const affinity01 =
      (genreAffinity(movie.genre_ids, profile.genreWeights) + 1) / 2;
    const quality = quality01(movie.vote_average);
    const text = maxText > 0 ? rawText[index] / maxText : 0;

    const personal =
      SCORE_WEIGHTS.genre * affinity01 +
      SCORE_WEIGHTS.quality * quality +
      SCORE_WEIGHTS.text * text;

    const score = confidence * personal + (1 - confidence) * quality;

    const matchedGenreIds = (movie.genre_ids ?? [])
      .filter((id) => (profile.genreWeights[id] ?? 0) >= MIN_MATCHED_WEIGHT)
      .sort((a, b) => profile.genreWeights[b] - profile.genreWeights[a]);

    return {
      movie,
      score,
      matchedGenreIds,
      personalized: confidence >= MIN_CONFIDENCE_FOR_REASON,
    };
  });
}


function genreSimilarity(a: RecMovie, b: RecMovie): number {
  const first = new Set(a.genre_ids ?? []);
  const second = new Set(b.genre_ids ?? []);
  if (first.size === 0 || second.size === 0) return 0;

  let common = 0;
  for (const id of first) if (second.has(id)) common++;

  return common / (first.size + second.size - common); 
}

export function rankMovies<T extends RecMovie>(
  candidates: T[],
  profile: TasteProfile,
  options: RankOptions = {},
): RankedMovie<T>[] {
  const {
    pinned = [],
    diversity = DEFAULT_DIVERSITY,
    explore = DEFAULT_EXPLORE,
    random = Math.random,
  } = options;

  const scored = scoreMovies(candidates, profile);
  const byId = new Map(scored.map((item) => [item.movie.id, item]));

  const result: RankedMovie<T>[] = [];
  for (const id of pinned) {
    const item = byId.get(id);
    if (item) {
      result.push(item);
      byId.delete(id);
    }
  }

  const remaining = [...byId.values()].sort((a, b) => b.score - a.score);

  while (remaining.length > 0) {
    const recent = result.slice(-RECENCY_WEIGHTS.length).reverse();

    let pick = 0;

    if (remaining.length > 3 && random() < explore) {
      pick = Math.floor(random() * Math.ceil(remaining.length / 2));
    } else {
      let bestValue = -Infinity;

      remaining.forEach((item, index) => {
        const redundancy = recent.reduce(
          (max, shown, position) =>
            Math.max(
              max,
              RECENCY_WEIGHTS[position] *
                genreSimilarity(item.movie, shown.movie),
            ),
          0,
        );

        const value = (1 - diversity) * item.score - diversity * redundancy;

        if (value > bestValue) {
          bestValue = value;
          pick = index;
        }
      });
    }

    result.push(remaining.splice(pick, 1)[0]);
  }

  return result;
}