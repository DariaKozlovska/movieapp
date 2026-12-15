import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { onValue, ref } from 'firebase/database';

import { rtdb } from '@/config/firebase';
import { formatSeconds } from '@/utils/formatSeconds';

export { formatSeconds };

export function useCountdown(expiresAtMs: number | null) {
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const unsubscribe = onValue(
      ref(rtdb, '.info/serverTimeOffset'),
      (snapshot) => {
        const value = Number(snapshot.val());
        setOffset(Number.isFinite(value) ? value : 0);
      },
      () => setOffset(0), 
    );

    return unsubscribe;
  }, []);

 
  useEffect(() => {
    if (expiresAtMs === null) return;

    const tick = () => setNow(Date.now() + offset);
    tick();

    const id = setInterval(tick, 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });

    return () => {
      clearInterval(id);
      subscription.remove();
    };
  }, [expiresAtMs, offset]);

  const msLeft = expiresAtMs === null ? 0 : Math.max(0, expiresAtMs - now);

  return {
    secondsLeft: Math.ceil(msLeft / 1000),
    isExpired: expiresAtMs !== null && msLeft === 0,
  };
}