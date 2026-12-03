import AsyncStorage from '@react-native-async-storage/async-storage';

import type { DislikedEntry } from '@/utils/dislikedList';

const STORAGE_KEY = 'disliked_movies';

export async function loadDisliked(): Promise<DislikedEntry[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    return json ? (JSON.parse(json) as DislikedEntry[]) : [];
  } catch (error) {
    console.log('Błąd wczytywania odrzuconych filmów', error);
    return [];
  }
}

export async function saveDisliked(entries: DislikedEntry[]) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch (error) {
    console.log('Błąd zapisu odrzuconych filmów', error);
  }
}

export async function clearDisliked() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}