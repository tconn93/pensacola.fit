/**
 * Push notification registration and handling.
 * Uses expo-notifications for cross-platform push (FCM on Android, APNs on iOS).
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getApiUrl } from './api-client';

// Configure how notifications are presented when the app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Register the device for push notifications.
 * Requests permission, gets the Expo push token, and sends it to the backend.
 * Must be called after the user is authenticated (token available).
 */
export async function registerForPushNotifications(
  authToken: string | null,
): Promise<string | null> {
  if (!authToken) {
    return null;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Push notification permission not granted');
      return null;
    }

    const expoPushToken = await Notifications.getExpoPushTokenAsync({
      projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
    });

    const token = expoPushToken.data;
    const platform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';

    const response = await fetch(`${getApiUrl()}/api/notifications/subscribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ token, platform }),
    });

    if (!response.ok) {
      console.warn('Failed to register push token with backend:', response.status);
      return null;
    }

    console.log('Push token registered successfully');
    return token;
  } catch (error) {
    console.error('Error registering for push notifications:', error);
    return null;
  }
}

/**
 * Add a listener for incoming notifications when the app is in the foreground.
 * Returns an unsubscribe function.
 */
export function addNotificationListener(
  handler: (notification: Notifications.Notification) => void,
): () => void {
  const subscription = Notifications.addNotificationReceivedListener(handler);
  return () => subscription.remove();
}

/**
 * Add a listener for when the user taps on a notification.
 * Returns an unsubscribe function.
 */
export function addNotificationResponseListener(
  handler: (response: Notifications.NotificationResponse) => void,
): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener(handler);
  return () => subscription.remove();
}

/**
 * Hook that registers for push notifications when the component mounts.
 * Pass the Firebase auth token from the auth context.
 */
export function usePushNotifications(authToken: string | null): void {
  useEffect(() => {
    if (authToken) {
      registerForPushNotifications(authToken);
    }
  }, [authToken]);
}
