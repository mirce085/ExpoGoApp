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
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { useBookings } from "@/lib/booking-store";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=600&q=80";

export default function RecentsScreen() {
  const { user } = useUser();
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const colorScheme = useColorScheme();
  const palette = palettes[colorScheme];
  const styles = useMemo(() => createStyles(colorScheme), [colorScheme]);
  const { recentBookings, clearBookings } = useBookings(user?.id ?? "guest");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top || 16 }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{t("recents.title")}</Text>
            <Text style={styles.subtitle}>{t("recents.subtitle")}</Text>
          </View>
          {recentBookings.length > 0 && (
            <Pressable style={styles.clearBtn} onPress={clearBookings}>
              <Text style={styles.clearBtnText}>{t("recents.clear")}</Text>
            </Pressable>
          )}
        </View>

        {recentBookings.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{t("recents.emptyTitle")}</Text>
            <Text style={styles.emptySubtitle}>{t("recents.emptySubtitle")}</Text>
          </View>
        ) : (
          recentBookings.map((booking) => {
            const thumbUri =
              failedImages[booking.id] || !booking.image
                ? FALLBACK_IMAGE
                : booking.image;

            return (
              <View key={booking.id} style={styles.card}>
                <Image
                  source={{ uri: thumbUri }}
                  style={styles.thumbnail}
                  resizeMode="cover"
                  onError={() =>
                    setFailedImages((prev) => {
                      if (prev[booking.id]) return prev;
                      return { ...prev, [booking.id]: true };
                    })
                  }
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{booking.title}</Text>
                  <Text style={styles.cardLocation}>{booking.location}</Text>
                  <Text style={styles.cardMeta}>
                    {t("recents.bookedAt", {
                      date: formatDate(booking.bookedAt, i18n.language),
                    })}
                  </Text>
                </View>
                <Text style={styles.price}>${booking.price}</Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function formatDate(iso: string, locale?: string) {
  const dt = new Date(iso);
  return dt.toLocaleDateString(locale || undefined, {
    month: "short",
    day: "numeric",
  });
}

function createStyles(theme: "light" | "dark") {
  const palette = palettes[theme];

  return StyleSheet.create({
    container: { flex: 1, backgroundColor: palette.background },
    header: {
      paddingHorizontal: 20,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
    },
    title: { fontSize: 24, fontWeight: "800", color: palette.text },
    subtitle: { fontSize: 13, color: palette.subtext, marginTop: 4 },
    clearBtn: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.card,
    },
    clearBtnText: { color: palette.subtext, fontWeight: "700", fontSize: 12 },
    emptyCard: {
      marginTop: 20,
      marginHorizontal: 20,
      backgroundColor: palette.card,
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: palette.border,
      alignItems: "flex-start",
      gap: 6,
    },
    emptyTitle: { fontSize: 16, fontWeight: "800", color: palette.text },
    emptySubtitle: { color: palette.subtext, fontSize: 13 },
    card: {
      marginTop: 14,
      marginHorizontal: 20,
      backgroundColor: palette.card,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1,
      borderColor: palette.border,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      shadowColor: "#000",
      shadowOpacity: theme === "dark" ? 0.2 : 0.08,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
    thumbnail: { width: 72, height: 72, borderRadius: 12 },
    thumbnailFallback: {
      width: 72,
      height: 72,
      borderRadius: 12,
      backgroundColor: palette.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    thumbnailText: { fontSize: 22, color: palette.subtext },
    cardTitle: { fontSize: 16, fontWeight: "800", color: palette.text },
    cardLocation: { fontSize: 13, color: palette.subtext, marginTop: 2 },
    cardMeta: { fontSize: 12, color: palette.subtext, marginTop: 6 },
    price: { fontSize: 16, fontWeight: "800", color: palette.text },
  });
}

const palettes: Record<
  "light" | "dark",
  {
    background: string;
    card: string;
    text: string;
    subtext: string;
    border: string;
    surface: string;
  }
> = {
  light: {
    background: "#E8EEF9",
    card: "#FFFFFF",
    text: "#11181C",
    subtext: "#6B7280",
    border: "#E5E7EB",
    surface: "#F3F4F6",
  },
  dark: {
    background: "#0B1220",
    card: "#0F172A",
    text: "#E5E7EB",
    subtext: "#94A3B8",
    border: "#1F2937",
    surface: "#111827",
  },
};
