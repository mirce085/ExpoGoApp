import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useUser } from "@clerk/clerk-expo";
import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import { findPlaceById } from "@/constants/places";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useFavorites } from "@/lib/favorites-store";

const HERO_FALLBACK =
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80";

export default function PlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const { isSaved, toggle } = useFavorites(user?.id ?? "guest");
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const palette = palettes[colorScheme];
  const styles = useMemo(() => createStyles(colorScheme), [colorScheme]);
  const categoryLabels = useMemo(
    () => ({
      "Most Viewed": t("home.categories.mostViewed"),
      Nearby: t("home.categories.nearby"),
      Latest: t("home.categories.latest"),
    }),
    [t]
  );
  const [heroFallback, setHeroFallback] = useState(false);

  const place = id ? findPlaceById(String(id)) : undefined;

  if (!place) {
    return (
      <SafeAreaView style={[styles.container, { paddingTop: insets.top || 16 }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.fallback}>
          <Text style={styles.fallbackTitle}>{t("place.notFoundTitle")}</Text>
          <Text style={styles.fallbackSubtitle}>
            {t("place.notFoundSubtitle")}
          </Text>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>{t("common.back")}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top || 16 }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.heroWrapper}>
          <Image
            source={{
              uri: heroFallback || !place.image ? HERO_FALLBACK : place.image,
            }}
            style={styles.heroImage}
            resizeMode="cover"
            onError={() => setHeroFallback(true)}
          />
          <View style={styles.heroOverlay} />
          <View style={styles.heroControls}>
            <Pressable style={styles.backCircle} onPress={() => router.back()}>
              <Text style={styles.backIcon}>{"\u2190"}</Text>
            </Pressable>
            <Pressable
              style={[
                styles.savePill,
                isSaved(place.id) && styles.savePillActive,
              ]}
              onPress={() => toggle(place.id)}
            >
              <Text
                style={[
                  styles.saveText,
                  isSaved(place.id) && styles.saveTextActive,
                ]}
              >
                {isSaved(place.id) ? t("common.saved") : t("common.save")}
              </Text>
            </Pressable>
          </View>
          <View style={styles.heroMeta}>
            <Text style={styles.placeCategory}>
              {categoryLabels[place.category]}
            </Text>
            <Text style={styles.placeRating}>
              {"\u2605"} {place.rating.toFixed(1)}
            </Text>
          </View>
          <Text style={styles.placeTitle}>{place.title}</Text>
          <Text style={styles.placeLocation}>{place.location}</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t("place.overview")}</Text>
          <Text style={styles.sectionBody}>{place.description}</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t("place.bookTrip")}</Text>
          <Text style={styles.priceLine}>
            <Text style={styles.priceValue}>${place.price.toFixed(0)}</Text>{" "}
            {t("place.priceSuffix")}
          </Text>
          <Pressable
            style={styles.bookButton}
            onPress={() =>
              router.push({ pathname: "/payment", params: { id: place.id } })
            }
          >
            <Text style={styles.bookButtonText}>{t("place.bookNow")}</Text>
          </Pressable>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t("place.highlights")}</Text>
          {place.highlights.map((item) => (
            <View key={item} style={styles.highlightRow}>
              <View style={styles.bullet} />
              <Text style={styles.highlightText}>{item}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme: "light" | "dark") {
  const palette = palettes[theme];
  const accentText = theme === "dark" ? "#0B1220" : "#fff";
  const controlText = "#0B1220";

  return StyleSheet.create({
    container: { flex: 1, backgroundColor: palette.background },
    heroWrapper: {
      position: "relative",
      overflow: "hidden",
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
      backgroundColor: palette.card,
    },
    heroImage: { width: "100%", height: 380 },
    heroOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(0,0,0,0.25)",
    },
    heroControls: {
      position: "absolute",
      top: 16,
      left: 16,
      right: 16,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    backCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(255,255,255,0.9)",
      alignItems: "center",
      justifyContent: "center",
    },
    backIcon: { fontSize: 18, color: controlText, fontWeight: "700" },
    savePill: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 20,
      backgroundColor: "rgba(255,255,255,0.9)",
    },
    savePillActive: { backgroundColor: palette.accent },
    saveText: { fontWeight: "700", color: controlText },
    saveTextActive: { color: accentText },
    heroMeta: {
      position: "absolute",
      bottom: 88,
      left: 20,
      right: 20,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    placeCategory: { color: "#fff", fontWeight: "700", fontSize: 14 },
    placeRating: { color: "#fff", fontWeight: "700", fontSize: 14 },
    placeTitle: {
      position: "absolute",
      bottom: 48,
      left: 20,
      right: 20,
      color: "#fff",
      fontSize: 26,
      fontWeight: "800",
    },
    placeLocation: {
      position: "absolute",
      bottom: 22,
      left: 20,
      right: 20,
      color: "#E5E7EB",
      fontSize: 14,
    },
    sectionCard: {
      backgroundColor: palette.card,
      marginHorizontal: 20,
      marginTop: 18,
      padding: 16,
      borderRadius: 18,
      gap: 10,
      borderWidth: 1,
      borderColor: palette.border,
    },
    sectionTitle: { fontSize: 18, fontWeight: "700", color: palette.text },
    sectionBody: { fontSize: 14, lineHeight: 20, color: palette.subtext },
    priceLine: { fontSize: 14, color: palette.subtext },
    priceValue: { fontSize: 22, fontWeight: "800", color: palette.text },
    bookButton: {
      marginTop: 6,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: "center",
      backgroundColor: palette.accent,
    },
    bookButtonText: { color: accentText, fontWeight: "800", fontSize: 15 },
    highlightRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    bullet: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: palette.accent,
    },
    highlightText: { fontSize: 14, color: palette.text },
    fallback: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      paddingHorizontal: 20,
    },
    fallbackTitle: { fontSize: 22, fontWeight: "800", color: palette.text },
    fallbackSubtitle: { fontSize: 14, color: palette.subtext, textAlign: "center" },
    backButton: {
      marginTop: 8,
      backgroundColor: palette.accent,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 12,
    },
    backButtonText: { color: accentText, fontWeight: "700" },
  });
}

const palettes: Record<
  "light" | "dark",
  {
    background: string;
    card: string;
    text: string;
    subtext: string;
    accent: string;
    border: string;
    success: string;
  }
> = {
  light: {
    background: "#E8EEF9",
    card: "#FFFFFF",
    text: "#11181C",
    subtext: "#4B5563",
    accent: "#1D3E75",
    border: "#E5E7EB",
    success: "#10B981",
  },
  dark: {
    background: "#0B1220",
    card: "#0F172A",
    text: "#E5E7EB",
    subtext: "#94A3B8",
    accent: "#7BB6FF",
    border: "#1F2937",
    success: "#34D399",
  },
};
