import { useSignIn, useSSO } from "@clerk/clerk-expo";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { useWarmUpBrowser } from "@/hooks/use-warm-up-browser";

export default function LoginScreen() {
  useWarmUpBrowser();
  const { startSSOFlow } = useSSO();
  const { signIn, isLoaded, setActive } = useSignIn();
  const scheme = useColorScheme() ?? "light";
  const styles = useMemo(() => createStyles(scheme), [scheme]);
  const { t } = useTranslation();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGooglePress = useCallback(async () => {
    try {
      const { createdSessionId, setActive: setActiveSession } =
        await startSSOFlow({
          strategy: "oauth_google",
        });
      if (createdSessionId) {
        await setActiveSession?.({ session: createdSessionId });
        router.replace("/(tabs)");
      }
    } catch (err) {
      console.warn("Google SSO failed", err);
    }
  }, [startSSOFlow]);

  const onCredentialsPress = useCallback(async () => {
    if (!signIn || !isLoaded) return;
    setLoading(true);
    setError(null);
    try {
      const result = await signIn.create({
        identifier: identifier.trim(),
        password,
        strategy: "password",
      });

      if (result.status === "complete") {
        await setActive?.({ session: result.createdSessionId });
        router.replace("/(tabs)");
        return;
      }

      if (result.status === "needs_first_factor") {
        const pwAttempt = await signIn.attemptFirstFactor({
          strategy: "password",
          password,
        });
        if (pwAttempt.status === "complete") {
          await setActive?.({ session: pwAttempt.createdSessionId });
          router.replace("/(tabs)");
          return;
        }
      }

      setError(t("auth.login.errors.additionalVerification"));
    } catch (err: any) {
      const message =
        err?.errors?.[0]?.message ?? t("auth.login.errors.invalidCredentials");
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [identifier, password, isLoaded, setActive, signIn, t]);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>{t("auth.login.title")}</Text>
      <Text style={styles.subtitle}>{t("auth.login.subtitle")}</Text>

      <Pressable onPress={onGooglePress} style={styles.googleButton}>
        <Text style={styles.googleButtonText}>
          {t("auth.login.googleButton")}
        </Text>
      </Pressable>

      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>{t("common.or")}</Text>
        <View style={styles.divider} />
      </View>

      <Text style={styles.label}>{t("auth.login.identifierLabel")}</Text>
      <TextInput
        value={identifier}
        onChangeText={setIdentifier}
        autoCapitalize="none"
        placeholder={t("auth.login.identifierPlaceholder")}
        placeholderTextColor={styles.placeholder.color}
        style={styles.input}
      />
      <Text style={styles.label}>{t("auth.login.passwordLabel")}</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder={t("auth.login.passwordPlaceholder")}
        placeholderTextColor={styles.placeholder.color}
        style={styles.input}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable
        onPress={onCredentialsPress}
        style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
        disabled={loading}
      >
        <Text style={styles.primaryButtonText}>
          {loading
            ? t("auth.login.primaryWorking")
            : t("auth.login.primaryAction")}
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}

function createStyles(theme: "light" | "dark") {
  const palette =
    theme === "dark"
      ? {
          bg: "#0B1220",
          card: "#0F172A",
          text: "#E5E7EB",
          sub: "#94A3B8",
          accent: "#7BB6FF",
          border: "#1F2937",
          placeholder: "#64748B",
        }
      : {
          bg: "#E8EEF9",
          card: "#FFFFFF",
          text: "#11181C",
          sub: "#5B6270",
          accent: "#1D3E75",
          border: "#E5E7EB",
          placeholder: "#9CA3AF",
        };

  return StyleSheet.create({
    container: {
      flex: 1,
      padding: 20,
      gap: 12,
      backgroundColor: palette.bg,
    },
    title: { fontSize: 28, fontWeight: "700", color: palette.text },
    subtitle: { fontSize: 14, color: palette.sub },
    googleButton: {
      marginTop: 8,
      borderRadius: 12,
      paddingVertical: 12,
      backgroundColor: palette.text,
      alignItems: "center",
    },
    googleButtonText: { color: palette.bg, fontWeight: "700" },
    dividerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginVertical: 10,
    },
    divider: { flex: 1, height: 1, backgroundColor: palette.border },
    dividerText: { color: palette.sub, fontWeight: "700", fontSize: 12 },
    label: { fontSize: 12, color: palette.sub, marginTop: 4, marginBottom: 6 },
    input: {
      backgroundColor: palette.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: palette.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: palette.text,
    },
    placeholder: { color: palette.placeholder },
    primaryButton: {
      marginTop: 8,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: "center",
      backgroundColor: palette.accent,
    },
    primaryButtonDisabled: {
      opacity: 0.7,
    },
    primaryButtonText: { color: "#fff", fontWeight: "700" },
    error: { color: "#FCA5A5", fontWeight: "600", marginTop: 6 },
  });
}
