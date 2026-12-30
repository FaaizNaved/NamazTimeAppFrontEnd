import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { useEffect } from 'react';
import { AppThemeProvider, useAppTheme } from '@/contexts/theme-context';
import { LanguageProvider } from '@/contexts/language-context';
import { Colors } from '@/constants/theme';
import '@/services/background-scheduler';
import { registerAdhanNotificationHandlers } from '@/services/notification-handler';
import { notificationService } from '@/services/notification-service';
import { duaReminders } from '@/services/dua-reminders';
import {
  registerBackgroundScheduler,
  runLaunchScheduleRefresh,
} from '@/services/background-scheduler';

// Customize navigation themes to match our design system
const LightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: Colors.light.background,
    card: Colors.light.card,
    text: Colors.light.text,
    border: Colors.light.border,
    primary: Colors.light.primary,
  },
};

const NightTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.dark.background,
    card: Colors.dark.card,
    text: Colors.dark.text,
    border: Colors.dark.border,
    primary: Colors.dark.primary,
  },
};

function RootLayoutNav() {
  const { colorScheme } = useAppTheme();

  useEffect(() => {
    void (async () => {
      await notificationService.initialize();
      registerAdhanNotificationHandlers();
      await duaReminders.syncAll().catch(() => {});
      await registerBackgroundScheduler();
      await runLaunchScheduleRefresh();
    })();
  }, []);

  return (
    <NavigationThemeProvider value={colorScheme === 'dark' ? NightTheme : LightTheme}>
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppThemeProvider>
        <LanguageProvider>
          <RootLayoutNav />
        </LanguageProvider>
      </AppThemeProvider>
    </GestureHandlerRootView>
  );
}
