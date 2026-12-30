import { Stack } from 'expo-router';
import { DrawerProvider } from '@/components/common/drawer-context';
import { PlayerBar } from '@/components/quran/player-bar';
import { AppDrawer } from '@/components/common/app-drawer';

export default function MainLayout() {
  return (
    <DrawerProvider>
      <AppDrawer>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
          }}
        />
        <PlayerBar />
      </AppDrawer>
    </DrawerProvider>
  );
}
