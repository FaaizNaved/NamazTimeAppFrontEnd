import { useAppTheme } from '@/contexts/theme-context';

/** The colours of the theme the user chose, light or dark. */
export function useAppColors() {
  return useAppTheme().colors;
}
