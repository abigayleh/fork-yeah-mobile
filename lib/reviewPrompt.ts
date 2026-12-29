import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as StoreReview from 'expo-store-review';
import { toDateKey } from '../utils/dateKey';

const OPEN_DAYS_KEY = 'reviewPrompt.openDays';
const ASKED_VERSION_KEY = 'reviewPrompt.askedVersion';

const readDays = async (): Promise<string[]> => JSON.parse((await AsyncStorage.getItem(OPEN_DAYS_KEY)) ?? '[]');

// Only the first two distinct days matter, so the list never grows past that.
export async function recordAppOpen(now = new Date()) {
  try {
    const days = await readDays();
    const today = toDateKey(now);
    if (days.length < 2 && !days.includes(today)) await AsyncStorage.setItem(OPEN_DAYS_KEY, JSON.stringify([...days, today]));
  } catch {}
}

// Apple decides whether anything shows (max 3 a year), so there's no fallback UI.
export async function maybeRequestReview() {
  try {
    const version = Constants.expoConfig?.version;
    if (!version || (await readDays()).length < 2) return;
    if ((await AsyncStorage.getItem(ASKED_VERSION_KEY)) === version) return;
    if (!(await StoreReview.isAvailableAsync())) return;
    await AsyncStorage.setItem(ASKED_VERSION_KEY, version);
    await StoreReview.requestReview();
  } catch {}
}
