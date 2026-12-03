import {
  Timestamp,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';

import {
  onValue,
  ref,
  type Unsubscribe,
  type DataSnapshot,
} from 'firebase/database';

import { generateCode } from '@/utils/generateCode';
import type { Movie } from '@/models/Movie';
import type { Participant, ServiceResult, Session } from '@/types/session';
import { db, rtdb } from '@/config/firebase';

export const SESSION_TTL_MS = 5 * 60 * 1000; 
const CLEANUP_AFTER_MS = 24 * 60 * 60 * 1000; 
const MAX_CODE_ATTEMPTS = 5;

const GENERIC_ERROR = 'Coś poszło nie tak. Spróbuj ponownie.';

const ok = <T>(data: T): ServiceResult<T> => ({ success: true, data });
const fail = (message: string): ServiceResult<never> => ({
  success: false,
  message,
});

async function getServerTimeMs(): Promise<number> {
  return new Promise((resolve, reject) => {
    const offsetRef = ref(rtdb, '.info/serverTimeOffset');
    let unsubscribe: Unsubscribe | undefined;
    const timeout = setTimeout(() => {
      unsubscribe?.();
      reject(new Error('Przekroczono czas synchronizacji z serwerem.'));
    }, 10000);

    unsubscribe = onValue(
      offsetRef,
      (snapshot) => {
        const offset = snapshot.val();
        if (typeof offset !== 'number' || !Number.isFinite(offset)) {
          clearTimeout(timeout);
          unsubscribe?.();
          reject(new Error('Nie udało się pobrać czasu serwera.'));
          return;
        }

        clearTimeout(timeout);
        unsubscribe?.();
        resolve(Date.now() + offset);
      },

      (error) => {
        clearTimeout(timeout);
        unsubscribe?.();
        reject(error);
      },

    );

  });

}


type CreateSessionInput = {
  adminId: string;
  adminName: string;
  maxParticipants: number;
  genre?: number | null;
};

export async function createSession(
  input: CreateSessionInput,
): Promise<ServiceResult<{ sessionId: string; code: string }>> {
  const {
    adminId,
    adminName,
    maxParticipants,
    genre = null,
  } = input;

  try {
    const serverNow = await getServerTimeMs();
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
      const code = generateCode();
      const codeRef = doc(db, 'sessionCodes', code);
      const sessionRef = doc(collection(db, 'sessions'));

      const expiresAt = Timestamp.fromMillis(
        serverNow + SESSION_TTL_MS,
      );

      const deleteAt = Timestamp.fromMillis(
        serverNow + SESSION_TTL_MS + CLEANUP_AFTER_MS,
      );

      const codeTaken = await runTransaction(db, async (tx) => {
        const existing = await tx.get(codeRef);

        if (
          existing.exists() &&
          existing.data().expiresAt.toMillis() > serverNow
        ) {
          return true;
        }

        tx.set(codeRef, { sessionId: sessionRef.id, expiresAt, deleteAt });

        tx.set(sessionRef, {
          code,
          adminId,
          maxParticipants,
          participantCount: null,
          genre,
          status: 'waiting',
          expiresAt,
          deleteAt,
          participantIds: [adminId],
          movies: [],
          matchedMovieId: null,
          matchedMovieIds: [],
          createdAt: serverTimestamp(),
        });

        tx.set(doc(sessionRef, 'participants', adminId), {
          name: adminName,
          isAdmin: true,
          joinedAt: serverTimestamp(),
        });

        return false;
      });

      if (!codeTaken) return ok({ sessionId: sessionRef.id, code });
    }

    return fail('Nie udało się wygenerować kodu. Spróbuj ponownie.');
  } catch (error) {
    console.error('createSession failed', error);
    return fail(GENERIC_ERROR);
  }
}


export async function joinSession(
  rawCode: string,
  uid: string,
  name: string,
): Promise<ServiceResult<{ sessionId: string }>> {
  const code = rawCode.trim().toUpperCase();

  try {
    const serverNow = await getServerTimeMs();
    return await runTransaction(db, async (tx) => {
      const codeSnap = await tx.get(doc(db, 'sessionCodes', code));
      if (!codeSnap.exists()) {
        return fail('Nie znaleziono pokoju o tym kodzie.');
      }

      const sessionId: string = codeSnap.data().sessionId;
      const sessionRef = doc(db, 'sessions', sessionId);
      const sessionSnap = await tx.get(sessionRef);
      if (!sessionSnap.exists()) {
        return fail('Nie znaleziono pokoju o tym kodzie.');
      }

      const session = sessionSnap.data() as Omit<Session, 'id'>;

      if (session.participantIds.includes(uid)) {
        return ok({ sessionId });
      }

      if (session.status !== 'waiting' || session.expiresAt.toMillis() < serverNow) {
        return fail('Ten kod wygasł.');
      }

      if (session.participantIds.length >= session.maxParticipants) {
        return fail('Ten pokój jest już pełny.');
      }

      tx.update(sessionRef, { participantIds: arrayUnion(uid) });
      tx.set(doc(sessionRef, 'participants', uid), {
        name,
        isAdmin: false,
        joinedAt: serverTimestamp(),
      });

      return ok({ sessionId });
    });
  } catch (error) {
    console.error('joinSession failed', error);
    return fail(GENERIC_ERROR);
  }
}


export async function startSession(
  sessionId: string,
  adminId: string,
  movies: Movie[],
): Promise<ServiceResult<null>> {
  try {
    const serverNow = await getServerTimeMs();
    const sessionRef = doc(db, 'sessions', sessionId);

    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(sessionRef);
      if (!snap.exists()) return fail('Nie znaleziono pokoju.');

      const session = snap.data() as Omit<Session, 'id'>;

      if (session.adminId !== adminId) {
        return fail('Tylko administrator może rozpocząć sesję.');
      }
      if (session.status !== 'waiting') {
        return fail('Ta sesja została już rozpoczęta lub zamknięta.');
      }
      if (session.expiresAt.toMillis() < serverNow) {
        return fail('Czas na rozpoczęcie sesji minął.');
      }
      if (session.participantIds.length < 2) {
        return fail('Do rozpoczęcia potrzebna jest co najmniej jedna osoba.');
      }

      tx.update(sessionRef, {
        status: 'active',
        movies,
        participantCount: session.participantIds.length,
      });

      return ok(null);
    });
  } catch (error) {
    console.error('startSession failed', error);
    return fail(GENERIC_ERROR);
  }
}

export async function closeSession(sessionId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'sessions', sessionId), { status: 'expired' });
  } catch (error) {
    console.warn('closeSession failed', error);
  }
}

export function subscribeSession(
  sessionId: string,
  onChange: (session: Session | null) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'sessions', sessionId),
    (snap) => {
      onChange(
        snap.exists()
          ? { id: snap.id, ...(snap.data() as Omit<Session, 'id'>) }
          : null,
      );
    },
    (error) => console.warn('subscribeSession error', error),
  );
}

export function subscribeParticipants(
  sessionId: string,
  onChange: (participants: Participant[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'sessions', sessionId, 'participants'),
    orderBy('joinedAt'),
  );

  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          name: d.data().name as string,
          isAdmin: Boolean(d.data().isAdmin),
        })),
      );
    },
    (error) => console.warn('subscribeParticipants error', error),
  );
}

export async function likeMovie(
  sessionId: string,
  uid: string,
  movieId: number,
): Promise<ServiceResult<{ matched: boolean }>> {
  try {
    const sessionRef = doc(db, 'sessions', sessionId);
    const likeRef = doc(sessionRef, 'likes', String(movieId));

    const matched = await runTransaction(db, async (tx) => {
      const sessionSnap = await tx.get(sessionRef);
      const likeSnap = await tx.get(likeRef);

      const session = sessionSnap.data() as Omit<Session, 'id'> | undefined;
      if (!session || session.status !== 'active') return false;

      const likedBy = new Set<string>(
        likeSnap.exists() ? (likeSnap.data().likedBy as string[]) : [],
      );
      likedBy.add(uid);

      tx.set(likeRef, { likedBy: [...likedBy] });

      const everyoneLiked =
        session.participantCount !== null &&
        likedBy.size >= session.participantCount;

      const alreadyMatched = session.matchedMovieIds ?? [];

      if (
        everyoneLiked &&
        session.matchedMovieId === null &&
        !alreadyMatched.includes(movieId)
      ) {
        tx.update(sessionRef, {
          matchedMovieId: movieId,
          matchedMovieIds: arrayUnion(movieId),
        });
        return true;
      }

      return false;
    });

    return ok({ matched });
  } catch (error) {
    console.error('likeMovie failed', error);
    return fail(GENERIC_ERROR);
  }
}

export async function resumeSwiping(
  sessionId: string,
): Promise<ServiceResult<null>> {
  try {
    await updateDoc(doc(db, 'sessions', sessionId), { matchedMovieId: null });
    return ok(null);
  } catch (error) {
    console.error('resumeSwiping failed', error);
    return fail(GENERIC_ERROR);
  }
}

export async function finishSession(
  sessionId: string,
): Promise<ServiceResult<null>> {
  try {
    await updateDoc(doc(db, 'sessions', sessionId), { status: 'finished' });
    return ok(null);
  } catch (error) {
    console.error('finishSession failed', error);
    return fail(GENERIC_ERROR);
  }
}