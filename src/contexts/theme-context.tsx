import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';
import { getPalette, isThemeName, Palette, ThemeName } from '@/constants/theme';
import { storageService, ThemeMode } from '@/services/storage-service';

type ResolvedScheme = 'light' | 'dark';
export type MenuSide = 'left' | 'right';

interface ThemeContextType {
  themeMode: ThemeMode;
  colorScheme: ResolvedScheme;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  themeName: ThemeName;
  setThemeName: (name: ThemeName) => void;
  colors: Palette;
  /** Where the menu and its button are. */
  menuSide: MenuSide;
  setMenuSide: (side: MenuSide) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  themeMode: 'system',
  colorScheme: 'light',
  setThemeMode: async () => {},
  themeName: 'teal',
  setThemeName: () => {},
  colors: getPalette('teal', 'light'),
  menuSide: 'left',
  setMenuSide: () => {},
});

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');
  const [themeName, setThemeNameState] = useState<ThemeName>(() => {
    const saved = storageService.getChoice('THEME_NAME');
    return isThemeName(saved) ? saved : 'teal';
  });
  const [menuSide, setMenuSideState] = useState<MenuSide>(() =>
    storageService.getChoice('MENU_SIDE') === 'right' ? 'right' : 'left'
  );

  useEffect(() => {
    storageService.getThemeMode().then(setThemeModeState);
  }, []);

  const colorScheme: ResolvedScheme = useMemo(() => {
    if (themeMode === 'dark') return 'dark';
    if (themeMode === 'light') return 'light';
    return systemScheme === 'dark' ? 'dark' : 'light';
  }, [themeMode, systemScheme]);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    await storageService.saveThemeMode(mode);
  }, []);

  const setThemeName = useCallback((name: ThemeName) => {
    setThemeNameState(name);
    void storageService.saveChoice('THEME_NAME', name);
  }, []);

  const setMenuSide = useCallback((side: MenuSide) => {
    setMenuSideState(side);
    void storageService.saveChoice('MENU_SIDE', side);
  }, []);

  const colors = useMemo(() => getPalette(themeName, colorScheme), [themeName, colorScheme]);

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        colorScheme,
        setThemeMode,
        themeName,
        setThemeName,
        colors,
        menuSide,
        setMenuSide,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
