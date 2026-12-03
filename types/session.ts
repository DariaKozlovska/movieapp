import type { Timestamp } from 'firebase/firestore';

import type { Movie } from '@/models/Movie';

export type SessionStatus = 'waiting' | 'active' | 'finished' | 'expired';

export type Session = {
  id: string;
  code: string;
  adminId: string;
  maxParticipants: number;
  participantCount: number | null;
  genre: number | null;
  status: SessionStatus;
  expiresAt: Timestamp;
  participantIds: string[];
  movies: Movie[];
  matchedMovieId: number | null;
  matchedMovieIds: number[];
};

export type Participant = {
  id: string;
  name: string;
  isAdmin: boolean;
};

export type ServiceResult<T> =
  | { success: true; data: T }
  | { success: false; message: string };