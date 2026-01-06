import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

type Listener = () => void;

let saved = new Set<string>();
const listeners = new Set<Listener>();
let currentUserId = "guest";
let hydrated = false;
const STORAGE_PREFIX = "favorites:";

function emit() {
  listeners.forEach((listener) => listener());
}

async function persist() {
  try {
    await AsyncStorage.setItem(
      `${STORAGE_PREFIX}${currentUserId}`,
      JSON.stringify(Array.from(saved))
    );
  } catch {
  }
}

async function load(userId: string) {
  try {
    const raw = await AsyncStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (raw) {
      saved = new Set(JSON.parse(raw));
    } else {
      saved = new Set();
    }
    hydrated = true;
    emit();
  } catch {
  }
}

export const favoritesStore = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot() {
    return saved;
  },
  setUser(userId: string) {
    const nextId = userId || "guest";
    if (nextId === currentUserId && hydrated) return;
    currentUserId = nextId;
    hydrated = false;
    saved = new Set();
    emit();
    load(nextId);
  },
  toggle(id: string) {
    const next = new Set(saved);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    saved = next;
    emit();
    persist();
  },
  save(id: string) {
    const next = new Set(saved);
    next.add(id);
    saved = next;
    emit();
    persist();
  },
  remove(id: string) {
    const next = new Set(saved);
    next.delete(id);
    saved = next;
    emit();
    persist();
  },
  isSaved(id: string) {
    return saved.has(id);
  },
  clear() {
    saved = new Set();
    emit();
    persist();
  },
};

export function useFavorites(userId?: string) {
  useEffect(() => {
    favoritesStore.setUser(userId ?? "guest");
  }, [userId]);

  const savedSet = useSyncExternalStore(
    favoritesStore.subscribe,
    favoritesStore.getSnapshot,
    favoritesStore.getSnapshot
  );

  const savedIds = useMemo(() => savedSet, [savedSet]);
  const toggle = useCallback((id: string) => favoritesStore.toggle(id), []);
  const isSaved = useCallback((id: string) => savedIds.has(id), [savedIds]);

  return { savedIds, toggle, isSaved };
}
