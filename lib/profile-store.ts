import AsyncStorage from "@react-native-async-storage/async-storage";

export type ProfileData = {
  fullName: string;
  email?: string;
  location: string;
  bio: string;
  notificationsEnabled: boolean;
  lastSaved?: string;
};

const KEY_PREFIX = "profile:";

export async function loadProfile(userId: string): Promise<ProfileData | null> {
  try {
    const raw = await AsyncStorage.getItem(`${KEY_PREFIX}${userId}`);
    if (!raw) return null;
    return JSON.parse(raw) as ProfileData;
  } catch {
    return null;
  }
}

export async function saveProfile(userId: string, data: ProfileData) {
  try {
    await AsyncStorage.setItem(`${KEY_PREFIX}${userId}`, JSON.stringify(data));
  } catch {
  }
}
