import { useAuth, useUser } from "@clerk/clerk-expo";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { supportedLanguages } from "@/lib/i18n";
import { useLanguage } from "@/lib/language-store";
import { favoritesStore, useFavorites } from "@/lib/favorites-store";
import {
  cancelAllNotifications,
  ensureNotificationPermission,
  getNotificationPreference,
  notificationsSupported,
  setNotificationPreference,
  setupNotifications,
} from "@/lib/notifications";
import { loadProfile, saveProfile } from "@/lib/profile-store";
import {
  setThemePreference,
  useThemePreference,
  type ThemePreference,
} from "@/lib/theme-store";

function getInitials(name?: string | null) {
  if (!name) return "U";
  const parts = name.trim().split(" ").filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function ProfileScreen() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const userId = user?.id ?? "guest";
  const { savedIds } = useFavorites(userId);
  const { preference } = useThemePreference();
  const colorScheme = useColorScheme();
  const palette = palettes[colorScheme];
  const styles = useMemo(() => createStyles(colorScheme), [colorScheme]);
  const themeOptions = useMemo<Array<{ value: ThemePreference; label: string }>>(
    () => [
      { value: "system", label: t("profile.themeOptions.system") },
      { value: "light", label: t("profile.themeOptions.light") },
      { value: "dark", label: t("profile.themeOptions.dark") },
    ],
    [t]
  );

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const initials = useMemo(
    () => getInitials(user?.fullName ?? user?.firstName ?? t("profile.defaultName")),
    [t, user?.firstName, user?.fullName]
  );

  useEffect(() => {
    const defaultEmail = user?.primaryEmailAddress?.emailAddress ?? "";
    const applyDefaults = (pref: boolean | null) => {
      setFullName(user?.fullName ?? user?.firstName ?? t("profile.defaultName"));
      setEmail(defaultEmail);
      setLocation("");
      setBio(t("profile.heroBioFallback"));
      setNotificationsEnabled(pref ?? false);
    };

    let mounted = true;
    const hydrate = async () => {
      const [profile, pref] = await Promise.all([
        loadProfile(userId),
        getNotificationPreference(userId),
      ]);
      if (!mounted) return;

      if (profile) {
        const storedLocation = profile.location;
        const normalizedLocation =
          storedLocation && storedLocation !== profile.email && storedLocation !== defaultEmail
            ? storedLocation
            : "";
        const nextNotificationPref = (pref ?? profile.notificationsEnabled) ?? false;
        setFullName(profile.fullName);
        setEmail(profile.email ?? defaultEmail);
        setLocation(normalizedLocation);
        setBio(profile.bio ?? "");
        setNotificationsEnabled(nextNotificationPref);
        if (pref === null) {
          await setNotificationPreference(userId, nextNotificationPref);
        }
        setLastSaved(profile.lastSaved ? new Date(profile.lastSaved) : null);
      } else {
        applyDefaults(pref);
      }
    };

    hydrate();

    return () => {
      mounted = false;
    };
  }, [userId, user?.firstName, user?.fullName, user?.primaryEmailAddress, t]);

  const handleNotificationsToggle = async (value: boolean) => {
    if (!notificationsSupported()) {
      Alert.alert(t("profile.notificationsTitle"), t("profile.notificationsUnsupported"));
      setNotificationsEnabled(false);
      await setNotificationPreference(userId, false);
      return;
    }

    if (value) {
      const permitted = await ensureNotificationPermission();
      if (!permitted) {
        Alert.alert(t("profile.notificationsTitle"), t("profile.notificationsDenied"));
        setNotificationsEnabled(false);
        await setNotificationPreference(userId, false);
        return;
      }
      await setupNotifications();
      setNotificationsEnabled(true);
      await setNotificationPreference(userId, true);
      return;
    }

    setNotificationsEnabled(false);
    await setNotificationPreference(userId, false);
    await cancelAllNotifications();
  };

  const handleSave = () => {
    const nextSaved = new Date();
    setSaving(true);
    saveProfile(userId, {
      fullName,
      email,
      location,
      bio,
      notificationsEnabled,
      lastSaved: nextSaved.toISOString(),
    }).finally(() => {
      setSaving(false);
      setLastSaved(nextSaved);
    });
  };

  const handleClearSaves = () => {
    favoritesStore.clear();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <LinearGradient
          colors={["#4F8BCF", "#1D3E75"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.avatarWrap}>
            {user?.imageUrl ? (
              <Image source={{ uri: user.imageUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
          </View>
          <Text style={styles.nameText}>{fullName || t("profile.defaultName")}</Text>
          <Text style={styles.subtitleText}>
            {location || t("profile.heroSubtitleFallback")}
          </Text>
        </LinearGradient>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("profile.title")}</Text>
          <Text style={styles.label}>{t("profile.fullName")}</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder={t("profile.namePlaceholder")}
            placeholderTextColor={palette.placeholder}
            style={styles.input}
          />

          <Text style={styles.label}>{t("profile.email")}</Text>
          <TextInput
            value={email}
            placeholder={t("profile.emailPlaceholder")}
            placeholderTextColor={palette.placeholder}
            style={[styles.input, styles.readOnlyInput]}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={false}
          />

          <Text style={styles.label}>{t("profile.location")}</Text>
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder={t("profile.locationPlaceholder")}
            placeholderTextColor={palette.placeholder}
            style={styles.input}
          />

          <Text style={styles.label}>{t("profile.bio")}</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            placeholder={t("profile.bioPlaceholder")}
            placeholderTextColor={palette.placeholder}
            style={[styles.input, styles.inputMultiline]}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <Pressable style={[styles.button, styles.primaryButton]} onPress={handleSave}>
            <Text style={styles.buttonText}>{saving ? t("profile.saving") : t("profile.save")}</Text>
          </Pressable>
          {lastSaved && (
            <Text style={styles.helperText}>
              {t("profile.savedAt", {
                time: lastSaved.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }),
              })}
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("profile.preferences")}</Text>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t("profile.themeTitle")}</Text>
              <Text style={styles.rowSubtitle}>{t("profile.themeSubtitle")}</Text>
            </View>
            <View style={styles.segment}>
              {themeOptions.map((option) => (
                <Pressable
                  key={option.value}
                  style={[
                    styles.segmentOption,
                    preference === option.value && styles.segmentOptionActive,
                  ]}
                  onPress={() => setThemePreference(option.value)}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      preference === option.value && styles.segmentTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t("profile.languageTitle")}</Text>
              <Text style={styles.rowSubtitle}>{t("profile.languageSubtitle")}</Text>
            </View>
            <View style={styles.segment}>
              {supportedLanguages.map((option) => (
                <Pressable
                  key={option.code}
                  style={[
                    styles.segmentOption,
                    language === option.code && styles.segmentOptionActive,
                  ]}
                  onPress={() => setLanguage(option.code)}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      language === option.code && styles.segmentTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View>
              <Text style={styles.rowTitle}>{t("profile.notificationsTitle")}</Text>
              <Text style={styles.rowSubtitle}>{t("profile.notificationsSubtitle")}</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={handleNotificationsToggle}
              trackColor={{ false: palette.switchTrack, true: palette.accent }}
              thumbColor={palette.switchThumb}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View>
              <Text style={styles.rowTitle}>{t("profile.savedPlaces")}</Text>
              <Text style={styles.rowSubtitle}>
                {t("profile.savedPlacesCount", { count: savedIds.size })}
              </Text>
            </View>
            <Pressable style={[styles.button, styles.ghostButton]} onPress={handleClearSaves}>
              <Text style={styles.ghostButtonText}>{t("common.clear")}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("profile.account")}</Text>
          <Pressable style={[styles.button, styles.secondaryButton]} onPress={() => signOut()}>
            <Text style={styles.secondaryButtonText}>{t("profile.signOut")}</Text>
          </Pressable>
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
    hero: {
      margin: 20,
      borderRadius: 20,
      paddingVertical: 28,
      paddingHorizontal: 18,
      alignItems: "center",
      gap: 6,
    },
    avatarWrap: {
      width: 92,
      height: 92,
      borderRadius: 46,
      backgroundColor: "rgba(255,255,255,0.12)",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    avatar: { width: 82, height: 82, borderRadius: 41 },
    avatarFallback: {
      width: 82,
      height: 82,
      borderRadius: 41,
      backgroundColor: palette.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: { color: accentText, fontWeight: "700", fontSize: 28 },
    nameText: { color: "#fff", fontSize: 22, fontWeight: "800" },
    subtitleText: { color: "#E6ECF7", fontSize: 13 },
    card: {
      backgroundColor: palette.card,
      marginHorizontal: 20,
      marginTop: 14,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1,
      borderColor: palette.border,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: palette.text,
      marginBottom: 10,
    },
    label: { fontSize: 12, color: palette.subtext, marginTop: 10, marginBottom: 6 },
    input: {
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      color: palette.text,
      backgroundColor: palette.inputBg,
    },
    inputMultiline: { minHeight: 80 },
    button: {
      marginTop: 14,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryButton: { backgroundColor: palette.accent },
    buttonText: { color: accentText, fontWeight: "700" },
    helperText: { marginTop: 8, color: palette.subtext, fontSize: 12 },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      paddingVertical: 4,
    },
    rowTitle: { fontSize: 14, fontWeight: "700", color: palette.text },
    rowSubtitle: { fontSize: 12, color: palette.subtext, marginTop: 2 },
    divider: { height: 1, backgroundColor: palette.border, marginVertical: 12 },
    segment: {
      flexDirection: "row",
      backgroundColor: palette.segmentBg,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: palette.border,
      overflow: "hidden",
    },
    segmentOption: {
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    readOnlyInput: { opacity: 0.7 },
    segmentOptionActive: {
      backgroundColor: palette.accent,
    },
    segmentText: { color: palette.subtext, fontWeight: "700", fontSize: 12 },
    segmentTextActive: { color: accentText },
    ghostButton: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: palette.accent,
      backgroundColor: palette.card,
    },
    ghostButtonText: { color: palette.accent, fontWeight: "700" },
    secondaryButton: {
      backgroundColor: palette.dangerBg,
      borderWidth: 1,
      borderColor: palette.dangerBorder,
    },
    secondaryButtonText: { color: palette.dangerText, fontWeight: "700" },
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
    inputBg: string;
    placeholder: string;
    segmentBg: string;
    switchTrack: string;
    switchThumb: string;
    dangerBg: string;
    dangerBorder: string;
    dangerText: string;
  }
> = {
  light: {
    background: "#E8EEF9",
    card: "#FFFFFF",
    text: "#11181C",
    subtext: "#6B7280",
    accent: "#1D3E75",
    border: "#E5E7EB",
    inputBg: "#F9FAFB",
    placeholder: "#9CA3AF",
    segmentBg: "#F3F4F6",
    switchTrack: "#CBD5E1",
    switchThumb: "#fff",
    dangerBg: "#fff5f5",
    dangerBorder: "#fecaca",
    dangerText: "#b91c1c",
  },
  dark: {
    background: "#0B1220",
    card: "#0F172A",
    text: "#E5E7EB",
    subtext: "#94A3B8",
    accent: "#7BB6FF",
    border: "#1F2937",
    inputBg: "#111827",
    placeholder: "#94A3B8",
    segmentBg: "#0F172A",
    switchTrack: "#1F2937",
    switchThumb: "#e5e7eb",
    dangerBg: "#2B181A",
    dangerBorder: "#7F1D1D",
    dangerText: "#FCA5A5",
  },
};
