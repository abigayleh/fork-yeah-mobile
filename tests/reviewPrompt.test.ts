import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const config = vi.hoisted(() => ({ version: '1.4.1' }));
const requestReview = vi.hoisted(() => vi.fn(async () => {}));
vi.mock('expo-constants', () => ({ default: { expoConfig: config } }));
vi.mock('expo-store-review', () => ({ isAvailableAsync: async () => true, requestReview }));

import { maybeRequestReview, recordAppOpen } from '../lib/reviewPrompt';

const day = (d: number) => new Date(2026, 0, d, 12);

beforeEach(async () => {
  await AsyncStorage.removeItem('reviewPrompt.openDays');
  await AsyncStorage.removeItem('reviewPrompt.askedVersion');
  config.version = '1.4.1';
  requestReview.mockClear();
});

describe('maybeRequestReview', () => {
  it('waits until the app has been opened on two different days', async () => {
    await recordAppOpen(day(1));
    await recordAppOpen(day(1));
    await maybeRequestReview();
    expect(requestReview).not.toHaveBeenCalled();

    await recordAppOpen(day(2));
    await maybeRequestReview();
    expect(requestReview).toHaveBeenCalledTimes(1);
  });

  it('asks at most once per app version', async () => {
    await recordAppOpen(day(1));
    await recordAppOpen(day(2));
    await maybeRequestReview();
    await maybeRequestReview();
    expect(requestReview).toHaveBeenCalledTimes(1);

    config.version = '1.5.0';
    await maybeRequestReview();
    expect(requestReview).toHaveBeenCalledTimes(2);
  });
});
