import { Stack } from 'expo-router';
import { DrawerProvider } from '@/components/common/drawer-context';
import { AppDrawer } from '@/components/common/app-drawer';
import { useDuaReminderNavigation } from '@/hooks/use-dua-reminder-navigation';

export default function MainLayout() {
  useDuaReminderNavigation();

  return (
    <DrawerProvider>
      <AppDrawer>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
          }}
        />
      </AppDrawer>
    </DrawerProvider>
  );
}
