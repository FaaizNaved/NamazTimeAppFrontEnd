import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { useEffect, useMemo } from 'react';
import { AppThemeProvider, useAppTheme } from '@/contexts/theme-context';
import { LanguageProvider } from '@/contexts/language-context';
import { registerAdhanNotificationHandlers } from '@/services/notification-handler';
import { notificationService } from '@/services/notification-service';
import { duaReminders } from '@/services/dua-reminders';
import {
  registerBackgroundScheduler,
  runLaunchScheduleRefresh,
} from '@/services/background-scheduler';

function RootLayoutNav() {
  const { colorScheme, colors } = useAppTheme();

  // The same colours for the navigation behind the screens.
  const navigationTheme = useMemo(() => {
    const base = colorScheme === 'dark' ? DarkTheme : DefaultTheme;
    const { background, card, text, border, primary } = colors;
    return { ...base, colors: { ...base.colors, background, card, text, border, primary } };
  }, [colorScheme, colors]);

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
    <NavigationThemeProvider value={navigationTheme}>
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
