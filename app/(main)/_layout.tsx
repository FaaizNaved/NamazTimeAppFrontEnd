import { Stack } from 'expo-router';
import { DrawerProvider } from '@/components/common/drawer-context';
import { AppDrawer } from '@/components/common/app-drawer';
import { useDuaReminderNavigation } from '@/hooks/use-dua-reminder-navigation';
import { useSharedContent } from '@/hooks/use-shared-content';

export default function MainLayout() {
  useDuaReminderNavigation();
  useSharedContent();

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
