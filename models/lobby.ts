import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';

import { auth } from '@/config/firebase';
import { formatSeconds, useCountdown } from '@/hooks/useCountdown';
import {
  SESSION_TTL_MS,
  closeSession,
  startSession,
  subscribeSession,
} from '@/services/sessionService';
import { buildMovieDeck } from '@/services/movieDeck';
import {
  cancelExpiryWarning,
  scheduleExpiryWarning,
} from '@/services/notificationService';
import type { Session } from '@/types/session';

const GUEST_EXPIRY_GRACE_MS = 5000;

type Options = {
  onLeave: () => void;

  onExpired: () => void;
};

export default function useLobbyViewModel(
  sessionId: string,
  { onLeave, onExpired }: Options,
) {
  const [session, setSession] = useState<Session | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [graceOver, setGraceOver] = useState(false);
  const overHandled = useRef(false);

  const uid = auth.currentUser?.uid ?? null;

  useEffect(() => subscribeSession(sessionId, setSession), [sessionId]);

  const isWaiting = session?.status === 'waiting';
  const isAdmin = !!uid && session?.adminId === uid;
  const joinedCount = session?.participantIds.length ?? 0;

  const { secondsLeft, isExpired, isSynced } = useCountdown(
    isWaiting && session ? session.expiresAt.toMillis() : null,
  );

  useEffect(() => {
    if (!session || !isWaiting) return;

    console.log('TIMER DEBUG:', {
      deviceTime: new Date().toISOString(),
      expiresAt: session.expiresAt.toDate().toISOString(),
      secondsLeft,
      deviceTimestamp: Date.now(),
      expiresTimestamp: session.expiresAt.toMillis(),
      differenceSeconds: Math.round(
        (session.expiresAt.toMillis() - Date.now()) / 1000,
      ),
    });
  }, [session, isWaiting, secondsLeft]);

  useEffect(() => {
    if (!isExpired) {
      setGraceOver(false);
      return;
    }
    const id = setTimeout(() => setGraceOver(true), GUEST_EXPIRY_GRACE_MS);
    return () => clearTimeout(id);
  }, [isExpired]);

  const isOver =
    session?.status === 'expired' ||
    (isWaiting && isExpired && (isAdmin || graceOver));

  useEffect(() => {
    if (!isOver || overHandled.current) return;
    overHandled.current = true;

    if (isAdmin && isWaiting) closeSession(sessionId);
    onExpired();
  }, [isOver, isAdmin, isWaiting, sessionId, onExpired]);

  const expiresAtMs = session ? session.expiresAt.toMillis() : null;

  useEffect(() => {
    if (!isAdmin) return;

    if (isWaiting && expiresAtMs !== null) {
      scheduleExpiryWarning(sessionId, expiresAtMs, joinedCount >= 2);
    } else {
      cancelExpiryWarning(sessionId);
    }
  }, [isAdmin, isWaiting, expiresAtMs, joinedCount, sessionId]);

  useEffect(() => {
    if (session?.status === 'active') {
      router.push({ pathname: '/room-swipe', params: { sessionId } });
    }
  }, [session?.status, sessionId]);

  useEffect(() => {
    if (session?.status === 'finished') onLeave();
  }, [session?.status, onLeave]);

  const canStart =
      isAdmin &&
      isWaiting &&
      isSynced &&
      !isExpired &&
      joinedCount >= 2;
  const isFull = !!session && joinedCount >= session.maxParticipants;

  const handleStart = async () => {
    if (!uid || !session || isStarting) return;

    if (!canStart) {
      Alert.alert(
        'Poczekaj na uczestników',
        'Do rozpoczęcia potrzebna jest co najmniej jedna dodatkowa osoba.',
      );
      return;
    }

    setIsStarting(true);

    try {
      const movies = await buildMovieDeck(session.genre);

      if (movies.length === 0) {
        Alert.alert('Błąd', 'Nie udało się pobrać filmów. Spróbuj ponownie.');
        return;
      }

      const result = await startSession(sessionId, uid, movies);
      if (!result.success) Alert.alert('Błąd', result.message);
    } catch (error) {
      console.error('handleStart failed', error);
      Alert.alert('Błąd', 'Nie udało się rozpocząć sesji.');
    } finally {
      setIsStarting(false);
    }
  };

  const handleReturnToSwipe = () => {
    router.push({ pathname: '/room-swipe', params: { sessionId } });
  };

  const handleLeave = () => {
    if (isAdmin) cancelExpiryWarning(sessionId);
    if (isAdmin && isWaiting) closeSession(sessionId);
    onLeave();
  };

  return {
    session,
    isAdmin,
    isWaiting,
    isActive: session?.status === 'active',
    isFull,
    isStarting,
    canStart,
    secondsLeft,
    timeLabel: formatSeconds(secondsLeft),
    progress: Math.min(1, secondsLeft / (SESSION_TTL_MS / 1000)),
    handleStart,
    handleReturnToSwipe,
    handleLeave,
  };
}