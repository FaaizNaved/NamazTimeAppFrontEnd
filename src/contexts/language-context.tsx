import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { duaReminders } from '@/services/dua-reminders';
import { getLanguage, getTranslate, Language, saveLanguage, Translate } from '@/services/language';
import { performLocalAlarmScheduling } from '@/services/notification-service';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'both',
  setLanguage: async () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getLanguage);

  const setLanguage = useCallback(async (next: Language) => {
    setLanguageState(next);
    await saveLanguage(next);
    // Reminders already waiting on the phone still have their old words.
    await Promise.allSettled([duaReminders.syncAll(), performLocalAlarmScheduling()]);
  }, []);

  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

/** t('Save', 'محفوظ کریں') gives the words in the language the user chose. */
export function useTranslate(): Translate {
  return getTranslate(useLanguage().language);
}
