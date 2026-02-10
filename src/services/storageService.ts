import { openDB } from 'idb';
import { encryptObject, decryptObject, generateId } from '../utils/encryption';
import type { ChatSession, EncryptionResult } from '../types';

const DB_NAME = 'MindStateAGI';
const DB_VERSION = 1;
const SESSIONS_STORE = 'sessions';

let db: IDBDatabase | null = null;

async function getDB() {
  if (db) return db;
  
  db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
        db.createObjectStore(SESSIONS_STORE, { keyPath: 'id' });
      }
    },
  });
  
  return db;
}

export async function saveSession(
  session: ChatSession,
  passphrase?: string
): Promise<void> {
  const database = await getDB();
  
  if (session.storageMode === 'zero-trace') {
    // Zero-trace mode: don't persist
    return;
  }
  
  if (!passphrase) {
    throw new Error('Passphrase required for encrypted storage');
  }
  
  const encrypted = encryptObject(session, passphrase);
  
  await database.put(SESSIONS_STORE, {
    id: session.id,
    data: encrypted,
    timestamp: Date.now(),
  });
}

export async function loadSession(
  sessionId: string,
  passphrase: string
): Promise<ChatSession | null> {
  const database = await getDB();
  const stored = await database.get(SESSIONS_STORE, sessionId);
  
  if (!stored) return null;
  
  const session = decryptObject<ChatSession>(stored.data, passphrase);
  return session;
}

export async function loadAllSessions(passphrase: string): Promise<ChatSession[]> {
  const database = await getDB();
  const all = await database.getAll(SESSIONS_STORE);
  
  const sessions: ChatSession[] = [];
  for (const stored of all) {
    const session = decryptObject<ChatSession>(stored.data, passphrase);
    if (session) {
      sessions.push(session);
    }
  }
  
  return sessions.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteSession(sessionId: string): Promise<void> {
  const database = await getDB();
  await database.delete(SESSIONS_STORE, sessionId);
}

export async function clearAllSessions(): Promise<void> {
  const database = await getDB();
  await database.clear(SESSIONS_STORE);
}

export async function createSession(
  providerId: string,
  model: string,
  storageMode: 'zero-trace' | 'encrypted'
): Promise<ChatSession> {
  const session: ChatSession = {
    id: generateId(),
    messages: [],
    providerId,
    model,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    storageMode,
  };
  
  return session;
}
