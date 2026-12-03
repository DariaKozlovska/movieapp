import React from 'react';
import { useLocalSearchParams } from 'expo-router';

import SwipeView from '@/app/session/swipeView';

export default function RoomSwipeRoute() {
  const params = useLocalSearchParams<{ sessionId?: string | string[] }>();

  const sessionId = Array.isArray(params.sessionId)
    ? params.sessionId[0]
    : params.sessionId;

  if (!sessionId) return null;

  return <SwipeView sessionId={sessionId} />;
}