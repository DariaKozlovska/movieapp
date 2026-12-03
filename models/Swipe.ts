import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { router, useNavigation } from 'expo-router';

import { auth } from '@/config/firebase';
import {
  finishSession,
  likeMovie,
  resumeSwiping,
  subscribeSession,
} from '@/services/sessionService';
import {
  getRoomProgress,
  setRoomDeck,
  setRoomProgress,
} from '@/services/roomMovieCache';
import { scheduleRatingReminder } from '@/services/notificationService';
import type { Movie } from '@/models/Movie';
import type { Session } from '@/types/session';


export default function useRoomSwipeViewModel(sessionId: string) {
  const navigation = useNavigation();

  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(() => getRoomProgress(sessionId));
  const finishedHandled = useRef(false);
  const allowLeave = useRef(false);

  const uid = auth.currentUser?.uid ?? null;

  useEffect(() => subscribeSession(sessionId, setSession), [sessionId]);

  const deck: Movie[] = useMemo(() => session?.movies ?? [], [session?.movies]);

  useEffect(() => setRoomDeck(deck), [deck]);

  useEffect(() => setRoomProgress(sessionId, index), [sessionId, index]);

  const isAdmin = !!uid && session?.adminId === uid;
  const movies = useMemo(() => deck.slice(index), [deck, index]);

  const adminMustConfirm = useRef(false);
  adminMustConfirm.current = isAdmin && session?.status === 'active';

  const swipeLeft = () => {
    if (movies.length === 0) return;
    setIndex((i) => i + 1);
  };

  const swipeRight = () => {
    const movie = movies[0];
    if (!movie || !uid) return;

    setIndex((i) => i + 1);
    likeMovie(sessionId, uid, movie.id);
  };

  const matchedMovie =
    session?.status === 'active' && session.matchedMovieId != null
      ? (deck.find((m) => m.id === session.matchedMovieId) ?? null)
      : null;

  useEffect(() => {
    if (matchedMovie) {
      scheduleRatingReminder(matchedMovie.id, matchedMovie.title);
    }
  }, [matchedMovie?.id]);

  useEffect(() => {
    if (session?.status !== 'finished' || finishedHandled.current) return;
    finishedHandled.current = true;
    allowLeave.current = true;

    if (!isAdmin) {
      Alert.alert(
        'Sesja zakończona',
        'Administrator zakończył wspólne wybieranie filmu.',
      );
    }
    router.replace('/(tabs)/room');
  }, [session?.status, isAdmin]);


  useEffect(() => {
    return navigation.addListener('beforeRemove', (e) => {
      if (allowLeave.current || !adminMustConfirm.current) return;

      e.preventDefault();

      Alert.alert(
        'Wyjść i zamknąć sesję?',
        'Jeśli wyjdziesz, sesja zostanie zamknięta dla wszystkich uczestników.',
        [
          { text: 'Zostań', style: 'cancel' },
          {
            text: 'Wyjdź',
            style: 'destructive',
            onPress: async () => {
              allowLeave.current = true;
              const result = await finishSession(sessionId);

              if (!result.success) {
                allowLeave.current = false;
                Alert.alert('Błąd', result.message);
              }
            },
          },
        ],
      );
    });
  }, [navigation, sessionId]);

  const continueSwiping = async () => {
    const result = await resumeSwiping(sessionId);
    if (!result.success) Alert.alert('Błąd', result.message);
  };

  const finishNow = async () => {
    allowLeave.current = true;
    const result = await finishSession(sessionId);

    if (!result.success) {
      allowLeave.current = false;
      Alert.alert('Błąd', result.message);
    }
  };

  const confirmFinish = () => {
    Alert.alert(
      'Zakończyć wybieranie?',
      'Sesja zostanie zamknięta dla wszystkich uczestników.',
      [
        { text: 'Anuluj', style: 'cancel' },
        { text: 'Zakończ', style: 'destructive', onPress: finishNow },
      ],
    );
  };

  return {
    loading: session === null,
    code: session?.code ?? null,
    isAdmin,
    movies,
    matchedMovie,
    swipeLeft,
    swipeRight,
    continueSwiping,
    finishNow,
    confirmFinish,
  };
}