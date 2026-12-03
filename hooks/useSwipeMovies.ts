import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Movie } from '../models/Movie';
import { getMovies } from '../api/tmdbApi';
import { useLikedMovies } from '../contexts/LikedMoviesContext';
import { useWatchedMovies } from '../contexts/WatchedMoviesContext';
import { GENRES } from '../constants/genres';

import { buildTasteProfile, rankMovies } from '@/services/recommendation';
import { loadDisliked, saveDisliked } from '@/services/dislikedMovies';
import { appendDisliked, type DislikedEntry } from '@/utils/dislikedList';

const PINNED_CARDS = 2;

const PREFETCH_THRESHOLD = 8;

export const useSwipeMovies = (
  selectedGenre: number | null
) => {
  const [allMovies, setAllMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);

  const [disliked, setDisliked] = useState<DislikedEntry[]>([]);
  const [dislikedLoaded, setDislikedLoaded] = useState(false);

  const { likedMovies, addLikedMovie } = useLikedMovies();
  const { watchedMovies } = useWatchedMovies();

  const orderRef = useRef<number[]>([]);

  useEffect(() => {
    loadDisliked().then((entries) => {
      setDisliked(entries);
      setDislikedLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (dislikedLoaded) saveDisliked(disliked);
  }, [disliked, dislikedLoaded]);

  const excludedIds = useMemo(
    () =>
      new Set<number>([
        ...likedMovies.map((m) => m.id),
        ...watchedMovies.map((m) => m.id),
        ...disliked.map((entry) => entry.id),
      ]),
    [likedMovies, watchedMovies, disliked]
  );

  const fetchMovies = useCallback(
    async (pageNumber = 1) => {
      try {
        setLoading(true);

        const data = await getMovies(
          selectedGenre,
          pageNumber
        );

        setAllMovies((prev) =>
          pageNumber === 1
            ? data
            : [...prev, ...data]
        );
      } catch (e) {
        console.log('Błąd pobierania filmów', e);
      } finally {
        setLoading(false);
      }
    },
    [selectedGenre]
  );

  const swipeMovies = useMemo(() => {
    return allMovies.filter(
      (movie) => !excludedIds.has(movie.id)
    );
  }, [allMovies, excludedIds]);

  const profile = useMemo(
    () =>
      buildTasteProfile({
        liked: likedMovies,
        watched: watchedMovies,
        disliked,
      }),
    [likedMovies, watchedMovies, disliked]
  );

  const ranked = useMemo(() => {
    const available = new Set(swipeMovies.map((m) => m.id));

    const pinned = orderRef.current
      .filter((id) => available.has(id))
      .slice(0, PINNED_CARDS);

    const result = rankMovies(swipeMovies, profile, { pinned });
    orderRef.current = result.map((item) => item.movie.id);

    return result;
  }, [swipeMovies, profile]);

  const movies = useMemo(
    () => ranked.map((item) => item.movie),
    [ranked]
  );

  const reasons = useMemo(() => {
    const labels: Record<number, string> = {};

    for (const item of ranked.slice(0, PINNED_CARDS)) {
      if (!item.personalized || item.matchedGenreIds.length === 0) continue;

      const names = item.matchedGenreIds
        .slice(0, 2)
        .map((id) => GENRES.find((g) => g.id === id)?.name)
        .filter(Boolean);

      if (names.length > 0) {
        labels[item.movie.id] = `Lubisz: ${names.join(', ')}`;
      }
    }

    return labels;
  }, [ranked]);

  const swipeRight = () => {
    const movie = movies[0];

    if (!movie) return;

    addLikedMovie(movie);

    setAllMovies((prev) =>
      prev.filter((m) => m.id !== movie.id)
    );
  };

  const swipeLeft = () => {
    const movie = movies[0];

    if (!movie) return;

    setDisliked((prev) => appendDisliked(prev, movie));

    setAllMovies((prev) =>
      prev.filter((m) => m.id !== movie.id)
    );
  };

  useEffect(() => {
    setPage(1);
    fetchMovies(1);
  }, [selectedGenre, fetchMovies]);

  useEffect(() => {
    if (swipeMovies.length <= PREFETCH_THRESHOLD && !loading) {
      const nextPage = page + 1;

      setPage(nextPage);
      fetchMovies(nextPage);
    }
  }, [swipeMovies, loading, page, fetchMovies]);

  return {
    movies,
    loading,
    swipeLeft,
    swipeRight,
    reasons,
  };
};