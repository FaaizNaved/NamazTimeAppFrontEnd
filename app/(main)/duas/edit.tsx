import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { ScreenHeader } from '@/components/common/screen-header';
import { isAudioFile, MediaPlayer } from '@/components/dua/media-player';
import { ReminderTimes } from '@/components/dua/reminder-times';
import { BorderRadius, Colors, Spacing } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { duaReminders } from '@/services/dua-reminders';
import { DuaDraft, duaStorage, mediaUri } from '@/services/dua-storage';
import { extractLink } from '@/utils/dua-format';
import { isExpoGo } from '@/utils/runtime';

// Speech recognition is a native module that Expo Go does not contain,
// and just importing it there would crash the screen.
const ListenSheet: typeof import('@/components/dua/listen-sheet').default | null = isExpoGo
  ? null
  : // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@/components/dua/listen-sheet').default;

const COUNT_PRESETS = [1, 3, 7, 33, 100];
const MAX_COUNT = 100000;

const EMPTY_DRAFT: DuaDraft = {
  title: '',
  text: '',
  notes: '',
  link: '',
  image: null,
  clip: null,
  recording: null,
  target: 1,
  times: [],
};

function loadDraft(id?: string): DuaDraft {
  const dua = id ? duaStorage.get(id) : null;
  if (!dua) return EMPTY_DRAFT;
  const { title, text, notes, link, image, clip, recording, target, times } = dua;
  return { title, text, notes, link, image, clip, recording, target, times };
}

export default function EditDuaScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const theme = Colors[useAppColorScheme()];
  const [draft, setDraft] = useState(() => loadDraft(id));
  const [countText, setCountText] = useState(String(draft.target));
  const [listening, setListening] = useState(false);
  const [saving, setSaving] = useState(false);

  const update = (changes: Partial<DuaDraft>) => setDraft((prev) => ({ ...prev, ...changes }));

  const pickFromGallery = async (type: 'images' | 'videos') => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: [type] });
      if (result.canceled) return;
      update(type === 'images' ? { image: result.assets[0].uri } : { clip: result.assets[0].uri });
    } catch {
      Alert.alert('Could not open that file', 'Please try another one.');
    }
  };

  const pickAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*' });
      if (!result.canceled) update({ clip: result.assets[0].uri });
    } catch {
      Alert.alert('Could not open that file', 'Please try another one.');
    }
  };

  const openListener = () => {
    if (!ListenSheet) {
      Alert.alert('Not available in Expo Go', 'Install the full app to write a dua from voice.');
      return;
    }
    setListening(true);
  };

  const save = async () => {
    const link = extractLink(draft.link);
    if (draft.link.trim() && !link) {
      Alert.alert('Check the link', 'This does not look like a web link.');
      return;
    }
    const next: DuaDraft = {
      ...draft,
      title: draft.title.trim(),
      text: draft.text.trim(),
      notes: draft.notes.trim(),
      link,
      target: Math.min(MAX_COUNT, Math.max(1, parseInt(countText, 10) || 1)),
    };
    if (!next.text && !next.title && !next.link && !next.image && !next.clip && !next.recording) {
      Alert.alert('Nothing to save yet', 'Add the words, a link, a picture or a clip first.');
      return;
    }

    setSaving(true);
    let saved;
    try {
      saved = duaStorage.save(next, id);
    } catch {
      setSaving(false);
      Alert.alert('Could not save', 'Check that your phone has free space and try again.');
      return;
    }

    const remindersOn = await duaReminders.update(saved).catch(() => false);
    if (!remindersOn) {
      Alert.alert(
        'Dua saved, reminder is off',
        'Allow notifications for Namaz Time to be reminded.',
        [
          { text: 'Later', style: 'cancel' },
          { text: 'Open settings', onPress: () => Linking.openSettings() },
        ]
      );
    }
    router.back();
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.card, borderColor: theme.border, color: theme.text },
  ];
  const inputProps: TextInputProps = { placeholderTextColor: theme.textMuted };

  const label = (text: string) => (
    <Text style={[styles.label, { color: theme.textSecondary }]}>{text}</Text>
  );

  const pickButton = (
    icon: keyof typeof Ionicons.glyphMap,
    text: string,
    onPress: () => void
  ) => (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.pick, { backgroundColor: theme.card, borderColor: theme.border }]}
    >
      <Ionicons name={icon} size={22} color={theme.primary} />
      <Text style={{ color: theme.text, fontWeight: '600' }}>{text}</Text>
    </TouchableOpacity>
  );

  const removeButton = (text: string, onPress: () => void) => (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" style={styles.remove}>
      <Ionicons name="trash-outline" size={18} color={theme.error} />
      <Text style={{ color: theme.error, fontWeight: '600' }}>{text}</Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenHeader
        title={id ? 'Edit dua' : 'Add dua'}
        left={{ icon: 'close', label: 'Close', onPress: () => router.back() }}
      />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {label('LINK')}
        <TextInput
          {...inputProps}
          style={inputStyle}
          value={draft.link}
          onChangeText={(link) => update({ link })}
          placeholder="Paste from Instagram, YouTube, Facebook…"
          accessibilityLabel="Link"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />

        {label('PICTURE, VIDEO OR AUDIO (SAVED ON YOUR PHONE)')}
        <View style={styles.picks}>
          {pickButton('image-outline', 'Picture', () => pickFromGallery('images'))}
          {pickButton('videocam-outline', 'Video', () => pickFromGallery('videos'))}
          {pickButton('musical-notes-outline', 'Audio', pickAudio)}
        </View>
        {draft.image ? (
          <View>
            <Image
              source={{ uri: mediaUri(draft.image) }}
              style={styles.preview}
              resizeMode="contain"
            />
            {removeButton('Remove picture', () => update({ image: null }))}
          </View>
        ) : null}
        {draft.clip ? (
          <View>
            <MediaPlayer
              key={draft.clip}
              uri={mediaUri(draft.clip)}
              audioOnly={isAudioFile(draft.clip)}
            />
            {removeButton('Remove clip', () => update({ clip: null }))}
          </View>
        ) : null}

        {label('DUA')}
        <TouchableOpacity
          onPress={openListener}
          accessibilityRole="button"
          style={[styles.listen, { backgroundColor: theme.primary }]}
        >
          <Ionicons name="mic" size={20} color="#FFFFFF" />
          <Text style={styles.listenText}>Write it from voice</Text>
        </TouchableOpacity>
        <TextInput
          {...inputProps}
          style={[inputStyle, styles.duaInput]}
          value={draft.text}
          onChangeText={(text) => update({ text })}
          placeholder="Type or paste the dua, or use voice above"
          accessibilityLabel="Dua text"
          multiline
        />
        {draft.recording ? (
          <View>
            <Text style={[styles.tip, { color: theme.textSecondary }]}>
              Voice writing can make mistakes. Please check the words against the original.
            </Text>
            <MediaPlayer key={draft.recording} uri={mediaUri(draft.recording)} audioOnly />
            {removeButton('Remove recording', () => update({ recording: null }))}
          </View>
        ) : null}

        {label('TITLE (OPTIONAL)')}
        <TextInput
          {...inputProps}
          style={inputStyle}
          value={draft.title}
          onChangeText={(title) => update({ title })}
          placeholder="e.g. Dua before sleeping"
          accessibilityLabel="Title"
        />

        {label('MEANING OR NOTES (OPTIONAL)')}
        <TextInput
          {...inputProps}
          style={[inputStyle, styles.notesInput]}
          value={draft.notes}
          onChangeText={(notes) => update({ notes })}
          accessibilityLabel="Meaning or notes"
          multiline
        />

        {label('HOW MANY TIMES A DAY')}
        <View style={styles.counts}>
          {COUNT_PRESETS.map((preset) => {
            const selected = countText === String(preset);
            return (
              <TouchableOpacity
                key={preset}
                onPress={() => setCountText(String(preset))}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.count,
                  {
                    backgroundColor: selected ? theme.primary : theme.card,
                    borderColor: selected ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ color: selected ? '#FFFFFF' : theme.text, fontWeight: '700' }}>
                  {preset}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TextInput
            {...inputProps}
            style={[inputStyle, styles.countInput]}
            value={countText}
            onChangeText={(value) => setCountText(value.replace(/\D/g, ''))}
            keyboardType="number-pad"
            accessibilityLabel="How many times a day"
            maxLength={6}
          />
        </View>

        {label('REMIND ME EVERY DAY AT')}
        <ReminderTimes times={draft.times} onChange={(times) => update({ times })} />

        <TouchableOpacity
          onPress={save}
          disabled={saving}
          accessibilityRole="button"
          style={[styles.save, { backgroundColor: theme.primary, opacity: saving ? 0.6 : 1 }]}
        >
          <Text style={styles.saveText}>Save dua</Text>
        </TouchableOpacity>
      </ScrollView>

      {listening && ListenSheet ? (
        <ListenSheet
          clipUri={draft.clip ? mediaUri(draft.clip) : null}
          link={extractLink(draft.link)}
          onClose={() => setListening(false)}
          onDone={(text, recording) => {
            setListening(false);
            setDraft((prev) => ({
              ...prev,
              // Never throw away words the user already typed.
              text: [prev.text.trim(), text].filter(Boolean).join('\n'),
              recording: recording ?? prev.recording,
            }));
          }}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: 16,
    minHeight: 48,
  },
  duaInput: { minHeight: 130, fontSize: 22, lineHeight: 36, textAlignVertical: 'top' },
  notesInput: { minHeight: 80, textAlignVertical: 'top' },
  picks: { flexDirection: 'row', gap: Spacing.sm },
  pick: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  preview: { width: '100%', height: 220, marginTop: Spacing.sm },
  remove: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, minHeight: 44 },
  listen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  listenText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  tip: { fontSize: 13, lineHeight: 19, marginTop: Spacing.sm },
  counts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  count: {
    minWidth: 48,
    height: 48,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  countInput: { width: 90, textAlign: 'center' },
  save: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xxl,
  },
  saveText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
});
