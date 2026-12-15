import { readFileSync } from 'fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, setLogLevel, updateDoc } from 'firebase/firestore';

jest.mock('@/config/firebase', () => ({ db: {}, rtdb: {}, auth: {} }));
jest.mock('firebase/database', () => ({ onValue: jest.fn(), ref: jest.fn() }));

import {
  createSession,
  joinSession,
  likeMovie,
  startSession,
} from '@/services/sessionService';

setLogLevel('silent');

let env: RulesTestEnvironment;
let warnSpy: jest.SpyInstance;
let errorSpy: jest.SpyInstance;

const now = async () => Date.now();
const as = (uid: string) => env.authenticatedContext(uid).firestore() as any;

const movies = [101, 102, 103].map((id) => ({
  id,
  title: `Film ${id}`,
  overview: '',
  poster_path: `/p${id}.jpg`,
  release_date: '2020-01-01',
  vote_average: 7,
})) as any;

beforeAll(async () => {
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

  env = await initializeTestEnvironment({
    projectId: 'demo-matched',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await env.cleanup();
  warnSpy.mockRestore();
  errorSpy.mockRestore();
});

beforeEach(() => env.clearFirestore());

const newRoom = async (max: number) => {
  const res = await createSession(
    { adminId: 'admin', adminName: 'Ada', maxParticipants: max },
    { db: as('admin'), getNow: now },
  );
  if (!res.success) throw new Error('Nie udało się utworzyć pokoju testowego');
  return res.data;
};

/** Pokój z administratorem i podanymi uczestnikami, już uruchomiony (status active). */
const activeRoom = async (guests: string[]) => {
  const room = await newRoom(guests.length + 1);
  for (const uid of guests) {
    const joined = await joinSession(room.code, uid, uid, {
      db: as(uid),
      getNow: now,
    });
    if (!joined.success) throw new Error(`Nie udało się dołączyć: ${uid}`);
  }
  const started = await startSession(room.sessionId, 'admin', movies, {
    db: as('admin'),
    getNow: now,
  });
  if (!started.success) throw new Error('Nie udało się uruchomić sesji');
  return room;
};

const readSession = async (sessionId: string) => {
  let data: any;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDoc(doc(ctx.firestore() as any, 'sessions', sessionId));
    data = snap.data();
  });
  return data;
};

describe('dołączanie do pokoju (transakcje i reguły)', () => {
  it('uczestnik dołącza do pokoju z wolnym miejscem', async () => {
    const { code } = await newRoom(3);
    const r = await joinSession(code, 'u1', 'Ola', { db: as('u1'), getNow: now });
    expect(r.success).toBe(true);
  });

  it('nie pozwala dołączyć do pełnego pokoju', async () => {
    const { code } = await newRoom(2);
    await joinSession(code, 'u1', 'Ola', { db: as('u1'), getNow: now });
    const r = await joinSession(code, 'u2', 'Ewa', { db: as('u2'), getNow: now });
    expect(r).toEqual({ success: false, message: 'Ten pokój jest już pełny.' });
  });

  it('dwie osoby na ostatnie miejsce: jedna wchodzi, druga nie', async () => {
    const { code, sessionId } = await newRoom(2);
    const results = await Promise.all([
      joinSession(code, 'u1', 'Ola', { db: as('u1'), getNow: now }),
      joinSession(code, 'u2', 'Ewa', { db: as('u2'), getNow: now }),
    ]);

    expect(results.filter((r) => r.success)).toHaveLength(1);

    const session = await readSession(sessionId);
    expect(session.participantIds).toHaveLength(2);
  });

  it('po wygaśnięciu kodu dołączenie jest odrzucone', async () => {
    const { code } = await newRoom(3);
    const later = async () => Date.now() + 6 * 60 * 1000;
    const r = await joinSession(code, 'u1', 'Ola', { db: as('u1'), getNow: later });
    expect(r).toEqual({ success: false, message: 'Ten kod wygasł.' });
  });

  it('reguły: uczestnik nie zmieni statusu sesji', async () => {
    const { sessionId, code } = await newRoom(3);
    await joinSession(code, 'u1', 'Ola', { db: as('u1'), getNow: now });
    await assertFails(
      updateDoc(doc(as('u1'), 'sessions', sessionId), { status: 'finished' }),
    );
  });
});

describe('polubienia i dopasowanie filmu (likeMovie)', () => {
  it('gdy wszyscy polubią ten sam film, zapisuje dopasowanie', async () => {
    const { sessionId } = await activeRoom(['u1']);

    const first = await likeMovie(sessionId, 'admin', 101, { db: as('admin') });
    expect(first).toEqual({ success: true, data: { matched: false } });

    const second = await likeMovie(sessionId, 'u1', 101, { db: as('u1') });
    expect(second).toEqual({ success: true, data: { matched: true } });

    const session = await readSession(sessionId);
    expect(session.matchedMovieId).toBe(101);
    expect(session.matchedMovieIds).toEqual([101]);
  });

  it('gdy film polubi tylko część uczestników, nie ma dopasowania', async () => {
    const { sessionId } = await activeRoom(['u1', 'u2']);

    await likeMovie(sessionId, 'admin', 101, { db: as('admin') });
    const r = await likeMovie(sessionId, 'u1', 101, { db: as('u1') });

    expect(r).toEqual({ success: true, data: { matched: false } });
    const session = await readSession(sessionId);
    expect(session.matchedMovieId).toBeNull();
    expect(session.matchedMovieIds).toEqual([]);
  });

  it('dwóch ostatnich uczestników lubi film jednocześnie: dopasowanie zapisane raz', async () => {
    const { sessionId } = await activeRoom(['u1', 'u2']);
    await likeMovie(sessionId, 'admin', 101, { db: as('admin') });

    const results = await Promise.all([
      likeMovie(sessionId, 'u1', 101, { db: as('u1') }),
      likeMovie(sessionId, 'u2', 101, { db: as('u2') }),
    ]);

    expect(results.every((r) => r.success)).toBe(true);
    const matchedFlags = results.map((r) => r.success && r.data.matched);
    expect(matchedFlags.filter(Boolean)).toHaveLength(1);

    const session = await readSession(sessionId);
    expect(session.matchedMovieId).toBe(101);
    expect(session.matchedMovieIds).toEqual([101]);
  });

  it('reguły: osoba spoza pokoju nie może polubić filmu', async () => {
    const { sessionId } = await activeRoom(['u1']);

    const r = await likeMovie(sessionId, 'obcy', 101, { db: as('obcy') });

    expect(r.success).toBe(false);
    const session = await readSession(sessionId);
    expect(session.matchedMovieId).toBeNull();
  });
});

describe('reguły dostępu do profilu użytkownika (users)', () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore() as any, 'users', 'u1'), {
        name: 'Ola',
        email: 'ola@example.com',
      });
    });
  });

  it('użytkownik czyta własny profil', async () => {
    await assertSucceeds(getDoc(doc(as('u1'), 'users', 'u1')));
  });

  it('użytkownik nie czyta cudzego profilu', async () => {
    await assertFails(getDoc(doc(as('u2'), 'users', 'u1')));
  });

  it('użytkownik nie zapisuje cudzego profilu', async () => {
    await assertFails(setDoc(doc(as('u2'), 'users', 'u1'), { name: 'Włamywacz' }));
  });

  it('niezalogowany nie czyta żadnego profilu', async () => {
    const anon = env.unauthenticatedContext().firestore() as any;
    await assertFails(getDoc(doc(anon, 'users', 'u1')));
  });
});