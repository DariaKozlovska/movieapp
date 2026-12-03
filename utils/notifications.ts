import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type * as NotificationsModule from 'expo-notifications';


export const isExpoGoAndroid =
  Platform.OS === 'android' &&
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const makeNoop = (): any =>
  new Proxy(function () {}, {
    get: (_target, prop) =>
      typeof prop === 'symbol' || prop === 'then' ? undefined : makeNoop(),
    apply: () => Promise.resolve(undefined),
  });

const noSubscription = { remove() {} };

const deniedPermissions = {
  status: 'denied',
  granted: false,
  canAskAgain: false,
  expires: 'never',
};

const stub: Record<string, unknown> = {
  setNotificationHandler: () => {},
  addNotificationReceivedListener: () => noSubscription,
  addNotificationResponseReceivedListener: () => noSubscription,
  addNotificationsDroppedListener: () => noSubscription,
  removeNotificationSubscription: () => {},
  getPermissionsAsync: async () => deniedPermissions,
  requestPermissionsAsync: async () => deniedPermissions,
  getLastNotificationResponseAsync: async () => null,
  getAllScheduledNotificationsAsync: async () => [],
  scheduleNotificationAsync: async () => '',
  cancelScheduledNotificationAsync: async () => {},
  cancelAllScheduledNotificationsAsync: async () => {},
  setNotificationChannelAsync: async () => null,
};

const noopModule = new Proxy(stub, {
  get: (target, prop) =>
    typeof prop === 'string' && prop in target ? target[prop] : makeNoop(),
});

const Notifications: typeof NotificationsModule = isExpoGoAndroid
  ? (noopModule as unknown as typeof NotificationsModule)
  : // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('expo-notifications');

export default Notifications;
