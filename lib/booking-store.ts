import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useSyncExternalStore } from "react";

import type { Place } from "@/constants/places";
import { scheduleBookingReminder } from "@/lib/notifications";

export type Booking = {
  id: string;
  placeId: string;
  title: string;
  location: string;
  price: number;
  image?: string;
  bookedAt: string;
};

type Listener = () => void;

const STORAGE_PREFIX = "bookings:";
const MAX_RECENTS = 30;

let currentUserId = "guest";
let bookings: Booking[] = [];
let hydrated = false;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

async function persist() {
  try {
    await AsyncStorage.setItem(
      `${STORAGE_PREFIX}${currentUserId}`,
      JSON.stringify(bookings)
    );
  } catch {
  }
}

async function load(userId: string) {
  try {
    const raw = await AsyncStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (raw) {
      bookings = JSON.parse(raw) as Booking[];
    } else {
      bookings = [];
    }
    hydrated = true;
    emit();
  } catch {
  }
}

export const bookingStore = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot() {
    return bookings;
  },
  setUser(userId?: string) {
    const nextId = userId || "guest";
    if (nextId === currentUserId && hydrated) return;
    currentUserId = nextId;
    hydrated = false;
    bookings = [];
    emit();
    load(nextId);
  },
  addBooking(place: Place) {
    const entry: Booking = {
      id: `${place.id}-${Date.now()}`,
      placeId: place.id,
      title: place.title,
      location: place.location,
      price: place.price,
      image: place.image,
      bookedAt: new Date().toISOString(),
    };
    bookings = [entry, ...bookings].slice(0, MAX_RECENTS);
    emit();
    persist();
    void maybeScheduleNotification(place);
  },
  clear() {
    bookings = [];
    emit();
    persist();
  },
};

async function maybeScheduleNotification(place: Place) {
  try {
    await scheduleBookingReminder(currentUserId, place);
  } catch {
  }
}

export function useBookings(userId?: string) {
  useEffect(() => {
    bookingStore.setUser(userId ?? "guest");
  }, [userId]);

  const snapshot = useSyncExternalStore(
    bookingStore.subscribe,
    bookingStore.getSnapshot,
    bookingStore.getSnapshot
  );

  const recentBookings = useMemo(() => snapshot, [snapshot]);
  const addBooking = (place: Place) => bookingStore.addBooking(place);
  const clearBookings = () => bookingStore.clear();

  return { recentBookings, addBooking, clearBookings };
}
