import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider } from '@/contexts/AuthContext';
import { LikedMoviesProvider } from '@/contexts/LikedMoviesContext';
import { SearchProvider } from '@/contexts/SearchContext';
import { WatchedMoviesProvider } from '@/contexts/WatchedMoviesContext';

import NotificationManager from '@/components/Notifications/notificationManager';
import { configureNotifications } from '@/services/notificationService';

import { Colors } from '@/constants/colors';

SplashScreen.preventAutoHideAsync();
configureNotifications();

export default function RootLayout() {
  const [loaded] = useFonts({
    IntroBlack: require('../assets/fonts/IntroBlack.otf'),
    IntroBold: require('../assets/fonts/IntroBold.otf'),
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={styles.container}>
      <AuthProvider>
        <LikedMoviesProvider>
          <WatchedMoviesProvider>
            <SearchProvider>
              <NotificationManager />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: {
                    backgroundColor: Colors.background,
                  },
                }}
              />
            </SearchProvider>
          </WatchedMoviesProvider>
        </LikedMoviesProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});