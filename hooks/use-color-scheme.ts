import { useThemePreference } from "@/lib/theme-store";

export function useColorScheme() {
  const { resolvedTheme } = useThemePreference();
  return resolvedTheme;
}
