import { useCallback, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import {
  registerForPushNotificationsAsync,
  setupNotificationChannels,
} from '@/services/notifications';

export function useNotificationSetup(userId?: string | null) {
  const router = useRouter();
  const handledIdsRef = useRef<Set<string>>(new Set());

  const handleResponse = useCallback(
    (response: Notifications.NotificationResponse | null) => {
      if (!response) return;

      const id = response.notification.request.identifier;
      if (handledIdsRef.current.has(id)) return;

      const data = response.notification.request.content.data as
        | { route?: string }
        | undefined;

      if (data?.route) {
        handledIdsRef.current.add(id);
        setTimeout(() => {
          router.push(data.route as never);
        }, 250);
      }
    },
    [router]
  );

  useEffect(() => {
    void setupNotificationChannels();
  }, []);

  useEffect(() => {
    if (!userId) return;
    void registerForPushNotificationsAsync(userId);
    void Notifications.getLastNotificationResponseAsync().then(handleResponse);
  }, [userId, handleResponse]);

  useEffect(() => {
    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse);

    return () => {
      subscription.remove();
    };
  }, [handleResponse]);
}