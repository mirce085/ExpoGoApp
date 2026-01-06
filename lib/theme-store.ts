import AsyncStorage from "@react-native-async-storage/async-storage";
import { Appearance, ColorSchemeName } from "react-native";
import { useEffect, useSyncExternalStore } from "react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "theme:preference";

let preference: ThemePreference = "system";
let systemTheme: ColorSchemeName = Appearance.getColorScheme();
let hydrated = false;
const listeners = new Set<() => void>();

type ThemeSnapshot = { preference: ThemePreference; resolvedTheme: ResolvedTheme };
let snapshot: ThemeSnapshot = { preference, resolvedTheme: resolveTheme(preference, systemTheme) };

function resolveTheme(pref: ThemePreference, sys: ColorSchemeName): ResolvedTheme {
  const system = sys === "dark" ? "dark" : "light";
  return pref === "system" ? system : pref;
}

function updateSnapshot(nextPref: ThemePreference, nextSystem: ColorSchemeName) {
  preference = nextPref;
  systemTheme = nextSystem;
  snapshot = { preference, resolvedTheme: resolveTheme(preference, systemTheme) };
}

function emit() {
  listeners.forEach((listener) => listener());
}

async function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      updateSnapshot(stored, systemTheme);
    }
  } catch {
  } finally {
    emit();
  }
}

Appearance.addChangeListener(({ colorScheme }) => {
  updateSnapshot(preference, colorScheme);
  emit();
});

export function setThemePreference(next: ThemePreference) {
  updateSnapshot(next, systemTheme);
  emit();
  AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {
  });
}

export function useThemePreference() {
  useEffect(() => {
    hydrate();
  }, []);

  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => snapshot
  );
}
