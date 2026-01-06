import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";

import type { Place } from "@/constants/places";

const PREF_KEY_PREFIX = "notifications:enabled:";
const REMINDER_DELAY_SECONDS = 10;

type NotificationsModule = typeof import("expo-notifications");
let cachedNotifications: NotificationsModule | null | undefined;
let handlerSet = false;
let warnedExpoGo = false;

function isSupportedEnvironment() {
  return Platform.OS !== "web" && Constants.appOwnership !== "expo";
}

async function getNotificationsModule(): Promise<NotificationsModule | null> {
  if (!isSupportedEnvironment()) {
    if (!warnedExpoGo && Constants.appOwnership === "expo") {
      warnedExpoGo = true;
      console.warn(
        "Push notifications are unavailable in Expo Go. Use a development or standalone build."
      );
    }
    return null;
  }

  if (cachedNotifications !== undefined) {
    return cachedNotifications;
  }

  const mod = await import("expo-notifications");
  cachedNotifications = mod;

  if (!handlerSet) {
    mod.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
    handlerSet = true;
  }

  return cachedNotifications;
}

export function notificationsSupported() {
  return isSupportedEnvironment();
}

export async function setupNotifications() {
  const Notifications = await getNotificationsModule();
  if (!Notifications) return;

  if (Platform.OS !== "android") return;

  try {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Default",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  } catch {
  }
}

export async function getNotificationPreference(
  userId: string
): Promise<boolean | null> {
  try {
    const raw = await AsyncStorage.getItem(`${PREF_KEY_PREFIX}${userId}`);
    if (raw === "true") return true;
    if (raw === "false") return false;
    return null;
  } catch {
    return null;
  }
}

export async function setNotificationPreference(
  userId: string,
  enabled: boolean
) {
  try {
    await AsyncStorage.setItem(
      `${PREF_KEY_PREFIX}${userId}`,
      enabled ? "true" : "false"
    );
  } catch {
  }
}

export async function ensureNotificationPermission() {
  const Notifications = await getNotificationsModule();
  if (!Notifications) return false;

  const { status, granted, canAskAgain } =
    await Notifications.getPermissionsAsync();
  if (granted || status === "granted") {
    return true;
  }
  if (!canAskAgain) return false;

  const request = await Notifications.requestPermissionsAsync();
  return request.granted || request.status === "granted";
}

export async function scheduleBookingReminder(userId: string, place: Place) {
  const Notifications = await getNotificationsModule();
  if (!Notifications) return null;

  const enabled = await getNotificationPreference(userId || "guest");
  if (enabled !== true) return null;

  const permitted = await ensureNotificationPermission();
  if (!permitted) return null;

  await setupNotifications();

  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Trip reminder: ${place.title}`,
      body: `Pack up for ${place.location}.`,
      data: { placeId: place.id },
    },
    trigger: { seconds: REMINDER_DELAY_SECONDS },
  });
}

export async function cancelAllNotifications() {
  const Notifications = await getNotificationsModule();
  if (!Notifications) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
