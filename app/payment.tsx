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
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { findPlaceById } from "@/constants/places";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useBookings } from "@/lib/booking-store";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80";

const paymentMethods = [
  { id: "card", label: "Visa •••• 4242", detail: "Default card" },
  { id: "apple", label: "Apple Pay", detail: "Fast checkout" },
  { id: "paypal", label: "PayPal", detail: "john.doe@email" },
];

export default function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const place = id ? findPlaceById(String(id)) : undefined;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const { addBooking } = useBookings(user?.id ?? "guest");
  const colorScheme = useColorScheme();
  const palette = palettes[colorScheme];
  const styles = useMemo(() => createStyles(colorScheme), [colorScheme]);

  const [selectedMethod, setSelectedMethod] = useState(paymentMethods[0].id);
  const [processing, setProcessing] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  if (!place) {
    return (
      <SafeAreaView style={[styles.container, { paddingTop: insets.top || 16 }]}>
        <Stack.Screen options={{ title: "Payment" }} />
        <View style={styles.fallback}>
          <Text style={styles.fallbackTitle}>Trip not found</Text>
          <Text style={styles.fallbackSubtitle}>
            The trip you tried to pay for is missing. Go back and try again.
          </Text>
          <Pressable style={styles.primaryButton} onPress={() => router.back()}>
            <Text style={styles.primaryButtonText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const serviceFee = Math.max(12, Math.round(place.price * 0.07));
  const total = place.price + serviceFee;

  const handleConfirm = () => {
    if (processing || confirmed) return;
    setProcessing(true);
    setTimeout(() => {
      addBooking(place);
      setProcessing(false);
      setConfirmed(true);
    }, 1100);
  };

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top || 16 }]}>
      <Stack.Screen
        options={{
          title: confirmed ? "Payment success" : "Confirm payment",
          headerShown: true,
        }}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.heroRow}>
            <Image
              source={{ uri: place.image || FALLBACK_IMAGE }}
              style={styles.heroImage}
              resizeMode="cover"
              onError={(event) => {
                const target = event?.nativeEvent?.target as any;
                if (target && target.setNativeProps) {
                  target.setNativeProps({ src: [{ uri: FALLBACK_IMAGE }] });
                }
              }}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.placeTitle}>{place.title}</Text>
              <Text style={styles.placeSubtitle}>{place.location}</Text>
              <Text style={styles.placePrice}>${place.price.toFixed(0)} base</Text>
            </View>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Service fee</Text>
            <Text style={styles.value}>${serviceFee.toFixed(0)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>${total.toFixed(0)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payment method</Text>
          {paymentMethods.map((method) => {
            const active = method.id === selectedMethod;
            return (
              <Pressable
                key={method.id}
                style={[styles.methodRow, active && styles.methodRowActive]}
                onPress={() => setSelectedMethod(method.id)}
              >
                <View>
                  <Text
                    style={[
                      styles.methodLabel,
                      active && styles.methodLabelActive,
                    ]}
                  >
                    {method.label}
                  </Text>
                  <Text style={styles.methodDetail}>{method.detail}</Text>
                </View>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <View style={styles.radioDot} />}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {confirmed ? "You're all set" : "Confirm payment"}
          </Text>
          <Text style={styles.helperText}>
            {confirmed
              ? "Your booking is saved. A reminder will be scheduled if you have notifications enabled."
              : "We’ll place a hold on your selected method and confirm your booking."}
          </Text>
          <Pressable
            style={[
              styles.primaryButton,
              processing && styles.primaryButtonDisabled,
              confirmed && styles.primaryButtonSuccess,
            ]}
            onPress={confirmed ? () => router.replace("/") : handleConfirm}
            disabled={processing}
          >
            <Text style={styles.primaryButtonText}>
              {processing
                ? "Processing..."
                : confirmed
                ? "Return home"
                : `Pay $${total.toFixed(0)}`}
            </Text>
          </Pressable>
          {!confirmed && (
            <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
          )}
          {confirmed && (
            <View style={styles.successBox}>
              <Text style={styles.successEmoji}>✅</Text>
              <Text style={styles.successText}>Payment confirmed</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme: "light" | "dark") {
  const palette = palettes[theme];
  const accentText = theme === "dark" ? "#0B1220" : "#fff";

  return StyleSheet.create({
    container: { flex: 1, backgroundColor: palette.background },
    scroll: { paddingHorizontal: 20 },
    card: {
      backgroundColor: palette.card,
      borderRadius: 18,
      padding: 16,
      marginTop: 14,
      borderWidth: 1,
      borderColor: palette.border,
    },
    heroRow: {
      flexDirection: "row",
      gap: 12,
      alignItems: "center",
      marginBottom: 10,
    },
    heroImage: { width: 92, height: 92, borderRadius: 16, backgroundColor: palette.surface },
    placeTitle: { fontSize: 16, fontWeight: "800", color: palette.text },
    placeSubtitle: { fontSize: 13, color: palette.subtext, marginTop: 2 },
    placePrice: { fontSize: 13, color: palette.muted, marginTop: 6 },
    rowBetween: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 6,
    },
    label: { color: palette.subtext, fontSize: 13 },
    value: { color: palette.text, fontSize: 14, fontWeight: "700" },
    totalLabel: { color: palette.text, fontSize: 15, fontWeight: "800" },
    totalValue: { color: palette.text, fontSize: 18, fontWeight: "800" },
    divider: { height: 1, backgroundColor: palette.border, marginVertical: 8 },
    sectionTitle: { fontSize: 15, fontWeight: "800", color: palette.text, marginBottom: 8 },
    methodRow: {
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 14,
      padding: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 8,
      backgroundColor: palette.surface,
    },
    methodRowActive: { borderColor: palette.accent, backgroundColor: palette.activeBg },
    methodLabel: { color: palette.text, fontWeight: "700" },
    methodLabelActive: { color: palette.accent },
    methodDetail: { color: palette.subtext, marginTop: 2, fontSize: 12 },
    radio: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: palette.border,
      alignItems: "center",
      justifyContent: "center",
    },
    radioActive: { borderColor: palette.accent },
    radioDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: palette.accent,
    },
    primaryButton: {
      marginTop: 8,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: "center",
      backgroundColor: palette.accent,
    },
    primaryButtonDisabled: { opacity: 0.8 },
    primaryButtonSuccess: { backgroundColor: palette.success },
    primaryButtonText: { color: accentText, fontWeight: "800", fontSize: 15 },
    secondaryButton: {
      marginTop: 8,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: "center",
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
    },
    secondaryButtonText: { color: palette.text, fontWeight: "700" },
    helperText: { color: palette.subtext, fontSize: 13, marginTop: 4 },
    successBox: {
      marginTop: 10,
      padding: 12,
      borderRadius: 12,
      backgroundColor: palette.successBg,
      borderWidth: 1,
      borderColor: palette.success,
      alignItems: "center",
      gap: 4,
    },
    successEmoji: { fontSize: 24 },
    successText: { color: palette.text, fontWeight: "700" },
    fallback: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      paddingHorizontal: 20,
    },
    fallbackTitle: { fontSize: 20, fontWeight: "800", color: palette.text },
    fallbackSubtitle: { textAlign: "center", color: palette.subtext, fontSize: 14 },
  });
}

const palettes: Record<
  "light" | "dark",
  {
    background: string;
    card: string;
    surface: string;
    text: string;
    subtext: string;
    muted: string;
    accent: string;
    border: string;
    activeBg: string;
    success: string;
    successBg: string;
  }
> = {
  light: {
    background: "#E8EEF9",
    card: "#FFFFFF",
    surface: "#F3F4F6",
    text: "#11181C",
    subtext: "#6B7280",
    muted: "#9CA3AF",
    accent: "#1D3E75",
    border: "#E5E7EB",
    activeBg: "#E5ECF7",
    success: "#22C55E",
    successBg: "#DCFCE7",
  },
  dark: {
    background: "#0B1220",
    card: "#0F172A",
    surface: "#111827",
    text: "#E5E7EB",
    subtext: "#94A3B8",
    muted: "#94A3B8",
    accent: "#7BB6FF",
    border: "#1F2937",
    activeBg: "#102341",
    success: "#34D399",
    successBg: "#0F2E1A",
  },
};
