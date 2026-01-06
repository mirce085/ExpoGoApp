import { ClerkProvider, SignedIn, SignedOut } from "@clerk/clerk-expo";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import "react-native-reanimated";

import "@/lib/i18n";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useLanguage } from "@/lib/language-store";
import { inMemoryTokenCache } from "@/lib/clerk";
import { setupNotifications } from "@/lib/notifications";

export const unstable_settings = {
  anchor: "(auth)",
};

WebBrowser.maybeCompleteAuthSession();

const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

if (!CLERK_PUBLISHABLE_KEY) {
  throw new Error("Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY");
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  useLanguage();
  const { t } = useTranslation();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setupNotifications();
  }, []);

  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      tokenCache={inMemoryTokenCache}
    >
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <View style={{ flex: 1 }}>
          <SignedIn>
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="payment" options={{ headerShown: false }} />
            </Stack>
          </SignedIn>
          <SignedOut>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(auth)" />
            </Stack>
          </SignedOut>
          <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
          {showSplash && <SplashOverlay />}
        </View>
      </ThemeProvider>
    </ClerkProvider>
  );
}

function SplashOverlay() {
  const { t } = useTranslation();

  return (
    <View style={styles.splashContainer}>
      <LinearGradient
        colors={["#4F8BCF", "#1D3E75"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.splashBackground}
      >
        <View style={styles.cardOuter}>
          <LinearGradient
            colors={["#3F73C5", "#0D1E57"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.cardInner}
          >
            <Text style={styles.brand}>{t("common.brand")}</Text>
            <View style={styles.taglineBlock}>
              <Text style={styles.tagline}>{t("splash.line1")}</Text>
              <Text style={styles.tagline}>{t("splash.line2")}</Text>
            </View>
          </LinearGradient>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  splashBackground: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardOuter: {
    width: "86%",
    aspectRatio: 9 / 16,
    borderRadius: 34,
    borderWidth: 10,
    borderColor: "#fff",
    overflow: "hidden",
  },
  cardInner: {
    flex: 1,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  brand: {
    fontSize: 36,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.5,
  },
  taglineBlock: {
    marginTop: 18,
    alignItems: "center",
    gap: 4,
  },
  tagline: {
    fontSize: 16,
    fontWeight: "600",
    color: "#DDE6F5",
  },
});
