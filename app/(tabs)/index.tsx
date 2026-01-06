import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import { PlaceCategory, places } from "@/constants/places";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useFavorites } from "@/lib/favorites-store";

const categories: Array<"All" | PlaceCategory> = [
  "All",
  "Most Viewed",
  "Nearby",
  "Latest",
];

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=800&q=80";

function getInitials(name: string) {
  const parts = name.trim().split(" ").filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function HomeScreen() {
  const { user } = useUser();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const userId = user?.id ?? "guest";
  const { savedIds, toggle, isSaved } = useFavorites(userId);
  const colorScheme = useColorScheme();
  const palette = palettes[colorScheme];
  const styles = useMemo(() => createStyles(colorScheme), [colorScheme]);
  const categoryLabels = useMemo(
    () => ({
      All: t("home.categories.all"),
      "Most Viewed": t("home.categories.mostViewed"),
      Nearby: t("home.categories.nearby"),
      Latest: t("home.categories.latest"),
    }),
    [t]
  );
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] =
    useState<"All" | PlaceCategory>("All");
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const displayName = user?.firstName ?? user?.fullName ?? t("profile.defaultName");
  const initials = useMemo(
    () => getInitials(user?.fullName ?? user?.firstName ?? t("profile.defaultName")),
    [t, user?.firstName, user?.fullName]
  );

  const filteredPlaces = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return places.filter((place) => {
      const matchesCategory =
        activeCategory === "All" || place.category === activeCategory;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        place.title.toLowerCase().includes(normalizedQuery) ||
        place.location.toLowerCase().includes(normalizedQuery);
      const matchesSaved = !showSavedOnly || savedIds.has(place.id);
      return matchesCategory && matchesQuery && matchesSaved;
    });
  }, [activeCategory, query, savedIds, showSavedOnly]);

  const handleCardPress = (id: string) => {
    router.push({ pathname: "/place/[id]", params: { id } });
  };

  const handleSaveToggle = (id: string) => {
    toggle(id);
  };

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top || 16 }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{t("home.greeting", { name: displayName })}</Text>
            <Text style={styles.subtitle}>{t("home.subtitle")}</Text>
          </View>
          {user?.imageUrl ? (
            <Image source={{ uri: user.imageUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>
          )}
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <TextInput
              placeholder={t("home.searchPlaceholder")}
              placeholderTextColor={palette.placeholder}
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
            />
          </View>
          <Pressable
            style={[
              styles.filterButton,
              showSavedOnly && styles.filterButtonActive,
            ]}
            onPress={() => setShowSavedOnly((prev) => !prev)}
          >
            <Text
              style={[
              styles.filterText,
              showSavedOnly && styles.filterTextActive,
            ]}
          >
            {showSavedOnly ? t("home.filterSaved") : t("home.filterAll")}
          </Text>
        </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t("home.sectionTitle")}</Text>
          <Pressable
            onPress={() => {
              setActiveCategory("All");
              setShowSavedOnly(false);
              setQuery("");
            }}
          >
            <Text style={styles.sectionAction}>{t("home.reset")}</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsWrapper}
          contentContainerStyle={styles.chipsScroll}
        >
          {categories.map((item) => (
            <Pressable
              key={item}
              onPress={() => setActiveCategory(item)}
              style={[
                styles.chip,
                activeCategory === item ? styles.chipActive : styles.chipInactive,
              ]}
            >
              <Text
                style={
                  activeCategory === item
                    ? styles.chipTextActive
                    : styles.chipTextInactive
                }
              >
                {categoryLabels[item]}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {filteredPlaces.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{t("home.emptyTitle")}</Text>
            <Text style={styles.emptySubtitle}>
              {t("home.emptySubtitle")}
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.cardsRow}
          >
            {filteredPlaces.map((place) => {
              const cardImage =
                failedImages[place.id] || !place.image
                  ? FALLBACK_IMAGE
                  : place.image;

              return (
                <Pressable
                  key={place.id}
                  style={styles.card}
                  onPress={() => handleCardPress(place.id)}
                >
                  <Image
                    source={{ uri: cardImage }}
                    style={styles.cardImage}
                    resizeMode="cover"
                    onError={() =>
                      setFailedImages((prev) => {
                        if (prev[place.id]) return prev;
                        return { ...prev, [place.id]: true };
                      })
                    }
                  />
                  <Pressable
                    style={[
                      styles.cardBadge,
                      isSaved(place.id) && styles.cardBadgeSaved,
                    ]}
                    onPress={(event) => {
                      event.stopPropagation();
                      handleSaveToggle(place.id);
                    }}
                  >
                    <Text style={styles.cardBadgeText}>
                      {isSaved(place.id) ? t("common.saved") : t("common.save")}
                    </Text>
                  </Pressable>
                  <View style={styles.cardInfo}>
                    <View style={styles.cardMetaRow}>
                      <Text style={styles.cardCategory}>
                        {categoryLabels[place.category]}
                      </Text>
                      <Text style={styles.cardRating}>
                        {"\u2605"} {place.rating.toFixed(1)}
                      </Text>
                    </View>
                    <Text style={styles.cardTitle}>{place.title}</Text>
                    <Text style={styles.cardSubtitle}>{place.location}</Text>
                    <View style={styles.cardActionRow}>
                      <Text style={styles.priceTag}>${place.price}</Text>
                      <Pressable
                        style={({ pressed }) => [
                          styles.bookPill,
                          pressed && styles.bookPillPressed,
                        ]}
                        onPress={(event) => {
                          event.stopPropagation();
                          router.push({ pathname: "/payment", params: { id: place.id } });
                        }}
                      >
                        <Text style={styles.bookPillText}>{t("home.book")}</Text>
                      </Pressable>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme: "light" | "dark") {
  const palette = palettes[theme];
  const accentText = theme === "dark" ? "#0B1220" : "#fff";

  return StyleSheet.create({
    container: { flex: 1, backgroundColor: palette.background },
    content: { padding: 20, paddingBottom: 40 },
    header: {
      backgroundColor: palette.card,
      borderRadius: 22,
      padding: 20,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 18,
      borderWidth: 1,
      borderColor: palette.border,
    },
    greeting: { fontSize: 26, fontWeight: "700", color: palette.text },
    subtitle: { fontSize: 14, color: palette.subtext, marginTop: 4 },
    avatar: { width: 48, height: 48, borderRadius: 24 },
    avatarFallback: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: palette.text,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarInitials: { color: accentText, fontWeight: "700" },
    searchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    searchBox: {
      flex: 1,
      backgroundColor: palette.inputBg,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: palette.border,
    },
    searchInput: { fontSize: 14, color: palette.text },
    filterButton: {
      backgroundColor: palette.card,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: palette.border,
    },
    filterButtonActive: {
      backgroundColor: palette.accent,
      borderColor: palette.accent,
    },
    filterText: { fontSize: 13, color: palette.text, fontWeight: "600" },
    filterTextActive: { color: accentText },
    sectionHeader: {
      marginTop: 24,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    sectionTitle: { fontSize: 18, fontWeight: "700", color: palette.text },
    sectionAction: { fontSize: 13, color: palette.subtext },
    chipsWrapper: { marginTop: 14 },
    chipsScroll: {
      flexDirection: "row",
      gap: 12,
      paddingHorizontal: 2,
    },
    chip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 16,
    },
    chipActive: { backgroundColor: palette.accent },
    chipInactive: { backgroundColor: palette.surface },
    chipTextActive: { color: accentText, fontWeight: "600" },
    chipTextInactive: { color: palette.mutedText, fontWeight: "600" },
    cardsRow: { marginTop: 18 },
    card: {
      width: 220,
      height: 360,
      borderRadius: 26,
      overflow: "hidden",
      marginRight: 16,
      backgroundColor: palette.card,
      borderWidth: 1,
      borderColor: palette.border,
    },
    cardImage: { width: "100%", height: "100%" },
    cardBadge: {
      position: "absolute",
      top: 14,
      right: 14,
      backgroundColor: palette.badge,
      borderRadius: 16,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    cardBadgeSaved: {
      backgroundColor: palette.accent,
    },
    cardBadgeText: { color: accentText, fontSize: 12, fontWeight: "600" },
    cardInfo: {
      position: "absolute",
      left: 14,
      right: 14,
      bottom: 14,
      backgroundColor: palette.overlay,
      borderRadius: 18,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    cardMetaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cardCategory: { color: "#E5E7EB", fontSize: 12, fontWeight: "600" },
    cardTitle: { color: "#fff", fontWeight: "700", fontSize: 16 },
    cardSubtitle: { color: "#E5E7EB", marginTop: 4, fontSize: 12 },
    cardRating: {
      color: "#fff",
      marginTop: 0,
      fontWeight: "600",
      fontSize: 12,
    },
    cardActionRow: {
      marginTop: 8,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    priceTag: { color: "#fff", fontWeight: "800", fontSize: 14 },
    bookPill: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: palette.accent,
      borderRadius: 12,
    },
    bookPillPressed: {
      opacity: 0.82,
      transform: [{ scale: 0.98 }],
    },
    bookPillText: {
      color: accentText,
      fontWeight: "800",
      fontSize: 12,
    },
    emptyState: {
      backgroundColor: palette.card,
      borderRadius: 18,
      padding: 20,
      marginTop: 20,
      borderWidth: 1,
      borderColor: palette.border,
    },
    emptyTitle: { fontSize: 16, fontWeight: "700", color: palette.text },
    emptySubtitle: { fontSize: 13, color: palette.subtext, marginTop: 6 },
  });
}

const palettes: Record<"light" | "dark", {
  background: string;
  card: string;
  text: string;
  subtext: string;
  accent: string;
  border: string;
  surface: string;
  mutedText: string;
  inputBg: string;
  placeholder: string;
  overlay: string;
  badge: string;
}> = {
  light: {
    background: "#E8EEF9",
    card: "#FFFFFF",
    text: "#11181C",
    subtext: "#7C8698",
    accent: "#1D3E75",
    border: "#E5E7EB",
    surface: "#F3F4F6",
    mutedText: "#9CA3AF",
    inputBg: "#FFFFFF",
    placeholder: "#9CA3AF",
    overlay: "rgba(0,0,0,0.45)",
    badge: "rgba(0,0,0,0.4)",
  },
  dark: {
    background: "#0B1220",
    card: "#0F172A",
    text: "#E5E7EB",
    subtext: "#94A3B8",
    accent: "#7BB6FF",
    border: "#1F2937",
    surface: "#111827",
    mutedText: "#94A3B8",
    inputBg: "#111827",
    placeholder: "#94A3B8",
    overlay: "rgba(0,0,0,0.55)",
    badge: "rgba(255,255,255,0.08)",
  },
};
