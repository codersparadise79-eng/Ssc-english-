import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL = 'daily';

async function schedule(hour: number) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Time for reasoning practice', body: 'Your 20 daily questions are ready.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: CHANNEL },
  });
}

/** Turns the daily reminder on (hour 0-23) or off (null). Returns false when Android does not allow notifications. */
export async function setReminder(hour: number | null): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  if (hour === null) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return true;
  }
  // The channel has to exist before Android 13 and later will show the permission question
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Daily reminder',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;
  await schedule(hour);
  return true;
}

/** After restoring a backup or reinstalling, the saved reminder may not be scheduled on this phone. */
export async function syncReminder(hour: number | null) {
  if (Platform.OS === 'web') return;
  const list = await Notifications.getAllScheduledNotificationsAsync();
  if (hour === null) {
    if (list.length) await Notifications.cancelAllScheduledNotificationsAsync();
    return;
  }
  if (!list.length && (await Notifications.getPermissionsAsync()).granted) await schedule(hour);
}
