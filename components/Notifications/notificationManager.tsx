import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import Notifications from '@/utils/notifications';
import { router, type Href } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '@/config/firebase';
import { useLikedMovies } from '@/contexts/LikedMoviesContext';
import {
  cancelAllNotifications,
  syncLocalReminders,
} from '@/services/notificationService';
import type { NotificationResponse } from 'expo-notifications';


export default function NotificationManager() {
  const { likedMovies } = useLikedMovies();
  const likedCount = likedMovies.length;

  const likedCountRef = useRef(likedCount);
  likedCountRef.current = likedCount;

  const [uid, setUid] = useState<string | null>(null);

  useEffect(
    () => onAuthStateChanged(auth, (user) => setUid(user?.uid ?? null)),
    [],
  );

  useEffect(() => {
    if (!uid) {
      cancelAllNotifications();
      return;
    }
    syncLocalReminders(likedCount);
  }, [uid, likedCount]);

  useEffect(() => {
    if (!uid) return;

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncLocalReminders(likedCountRef.current);
    });

    return () => subscription.remove();
  }, [uid]);

  useEffect(() => {
    let mounted = true;

    const open = (response: NotificationResponse | null) => {
      const route = response?.notification.request.content.data?.route;
      if (!mounted || typeof route !== 'string') return;

      try {
        router.push(route as Href);
      } catch (error) {
        console.warn('Could not open the screen from a notification', error);
      }
    };

    Notifications.getLastNotificationResponseAsync().then((response) =>
      setTimeout(() => open(response), 500),
    );

    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => open(response),
    );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return null;
}