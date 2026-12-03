import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { onValue, ref } from 'firebase/database';

import { rtdb } from '@/config/firebase';

export function useCountdown(expiresAtMs: number | null) {
  const [serverTimeOffset, setServerTimeOffset] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const offsetRef = ref(rtdb, '.info/serverTimeOffset');

    const unsubscribe = onValue(
      offsetRef,
      (snapshot) => {
        const offset = Number(snapshot.val());

        if (Number.isFinite(offset)) {
          setServerTimeOffset(offset);
          setNow(Date.now() + offset);
        }
      },
      (error) => {
        console.warn('Server time synchronization failed:', error);
      },
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (expiresAtMs === null) return;

    const updateTime = () => {
      setNow(Date.now() + (serverTimeOffset ?? 0));
    };

    updateTime();

    const intervalId = setInterval(updateTime, 1000);

    const appStateSubscription = AppState.addEventListener(
      'change',
      (state) => {
        if (state === 'active') {
          updateTime();
        }
      },
    );

    return () => {
      clearInterval(intervalId);
      appStateSubscription.remove();
    };
  }, [expiresAtMs, serverTimeOffset]);

  const msLeft =
    expiresAtMs === null ? 0 : Math.max(0, expiresAtMs - now);

  return {
    secondsLeft: Math.ceil(msLeft / 1000),

    isExpired:
      expiresAtMs !== null &&
      serverTimeOffset !== null &&
      msLeft === 0,

    isSynced: serverTimeOffset !== null,
  };
}

export function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');

  return `${minutes}:${seconds}`;
}