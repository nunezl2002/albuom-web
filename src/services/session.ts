import { ref as dbRef, set, onValue, off, serverTimestamp } from "firebase/database";
import { database } from "@/firebase";
import type { User } from "firebase/auth";

const SESSION_KEY = "albuom:sessionId";

let currentSessionId: string | null = null;
let sessionRef: ReturnType<typeof dbRef> | null = null;
let onSessionInvalidated: (() => void) | null = null;

function getOrCreateSessionId(forceNew: boolean): string {
  if (!forceNew) {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing) {
      currentSessionId = existing;
      return existing;
    }
  }
  const id = crypto.randomUUID();
  localStorage.setItem(SESSION_KEY, id);
  currentSessionId = id;
  return id;
}

function startListening(uid: string): void {
  stopListening();
  sessionRef = dbRef(database, `sessions/${uid}`);
  onValue(sessionRef, (snapshot) => {
    const data = snapshot.val();
    if (!data || !currentSessionId) return;
    if (data.sessionId !== currentSessionId) {
      onSessionInvalidated?.();
    }
  });
}

export function stopListening(): void {
  if (sessionRef) {
    off(sessionRef);
    sessionRef = null;
  }
}

export async function registerSession(user: User): Promise<void> {
  const sessionId = getOrCreateSessionId(true);
  await set(dbRef(database, `sessions/${user.uid}`), {
    sessionId,
    createdAt: serverTimestamp(),
  });
  startListening(user.uid);
}

export async function resumeSessionListener(user: User): Promise<void> {
  const existing = localStorage.getItem(SESSION_KEY);
  if (existing) {
    currentSessionId = existing;
    startListening(user.uid);
  } else {
    // First load after feature deploy or cleared storage — register this session
    await registerSession(user);
  }
}

export async function clearSession(uid: string): Promise<void> {
  stopListening();
  await set(dbRef(database, `sessions/${uid}`), null);
  localStorage.removeItem(SESSION_KEY);
  currentSessionId = null;
}

export function setOnSessionInvalidated(callback: () => void): void {
  onSessionInvalidated = callback;
}
