import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { ScreenHeader } from '@/components/common/screen-header';
import { isAudioFile, MediaPlayer } from '@/components/dua/media-player';
import { BorderRadius, Colors, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { LISTEN_LANGUAGES, ListenLanguage, useDuaListener } from '@/hooks/use-dua-listener';

interface ListenSheetProps {
  /** Saved clip to play while listening. Used before the link when both exist. */
  clipUri: string | null;
  link: string;
  onClose: () => void;
  onDone: (text: string, recording: string | null) => void;
}

/**
 * Plays the clip or link inside the app while the microphone writes the dua down.
 * Playing it here matters: phones block the microphone for apps in the background.
 */
export default function ListenSheet({ clipUri, link, onClose, onDone }: ListenSheetProps) {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const [language, setLanguage] = useState<ListenLanguage>('ar-SA');
  const listener = useDuaListener();
  const hasResult = !listener.listening && (listener.transcript || listener.recording);

  const hint = clipUri || link
    ? t(
        'Turn the volume up, tap Start, then play the video. The phone listens and writes the dua.',
        'آواز بڑھائیں، شروع کریں دبائیں، پھر ویڈیو چلائیں۔ فون سن کر دعا لکھے گا۔'
      )
    : t(
        'Tap Start, then recite the dua or play it near the phone.',
        'شروع کریں دبائیں، پھر دعا پڑھیں یا فون کے پاس چلائیں۔'
      );

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <ScreenHeader
          title={t('Listen & write', 'سنیں اور لکھیں')}
          left={{ icon: 'close', label: t('Close', 'بند کریں'), onPress: onClose }}
        />

        {clipUri ? (
          <View style={styles.clip}>
            <MediaPlayer uri={clipUri} audioOnly={isAudioFile(clipUri)} />
          </View>
        ) : link ? (
          <WebView
            source={{ uri: link }}
            style={styles.web}
            originWhitelist={['*']}
            // Stay on the web page: "open in app" links would send us to the
            // background, where the microphone stops working.
            onShouldStartLoadWithRequest={(request) => /^(https?|about|blob):/i.test(request.url)}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
          />
        ) : null}

        <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.languages}>
            {LISTEN_LANGUAGES.map((item) => {
              const selected = item.code === language;
              return (
                <TouchableOpacity
                  key={item.code}
                  disabled={listener.listening}
                  onPress={() => setLanguage(item.code)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[
                    styles.language,
                    {
                      backgroundColor: selected ? theme.primary : 'transparent',
                      borderColor: selected ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={{ color: selected ? '#FFFFFF' : theme.text, fontWeight: '600' }}>
                    {t(item.label[0], item.label[1])}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView style={styles.transcript}>
            <Text
              style={[
                listener.transcript ? styles.transcriptText : styles.hint,
                { color: listener.transcript ? theme.text : theme.textSecondary },
              ]}
            >
              {listener.transcript || (listener.listening ? t('Listening…', 'سن رہا ہے…') : hint)}
            </Text>
          </ScrollView>

          {listener.message ? (
            <Text style={[styles.message, { color: theme.error }]}>{listener.message}</Text>
          ) : null}

          <View style={styles.buttons}>
            <TouchableOpacity
              onPress={() => (listener.listening ? listener.stop() : listener.start(language))}
              accessibilityRole="button"
              style={[
                styles.button,
                { backgroundColor: listener.listening ? theme.error : theme.primary },
              ]}
            >
              <Ionicons name={listener.listening ? 'stop' : 'mic'} size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>
                {listener.listening
                  ? t('Stop', 'روکیں')
                  : hasResult
                    ? t('Try again', 'دوبارہ')
                    : t('Start', 'شروع کریں')}
              </Text>
            </TouchableOpacity>
            {hasResult ? (
              <TouchableOpacity
                onPress={() => onDone(listener.transcript, listener.recording)}
                accessibilityRole="button"
                style={[styles.button, { backgroundColor: theme.success }]}
              >
                <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                <Text style={styles.buttonText}>{t('Use this', 'استعمال کریں')}</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {listener.canDownloadOffline && !listener.listening ? (
            <TouchableOpacity
              onPress={() => listener.downloadOffline(language)}
              accessibilityRole="button"
              style={styles.offline}
            >
              <Text style={{ color: theme.primary, fontWeight: '600' }}>
                {t(
                  'Download this language for offline use',
                  'انٹرنیٹ کے بغیر استعمال کے لیے یہ زبان ڈاؤن لوڈ کریں'
                )}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  clip: { flex: 1, padding: Spacing.lg },
  web: { flex: 1, marginTop: Spacing.sm },
  panel: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    borderTopWidth: 1,
    marginTop: 'auto',
  },
  languages: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  language: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  transcript: { height: 110, marginVertical: Spacing.md },
  transcriptText: { fontSize: 20, lineHeight: 34 },
  hint: { fontSize: 14, lineHeight: 21 },
  message: { fontSize: 13, marginBottom: Spacing.md },
  buttons: { flexDirection: 'row', gap: Spacing.md },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  offline: { alignItems: 'center', paddingTop: Spacing.lg },
});
