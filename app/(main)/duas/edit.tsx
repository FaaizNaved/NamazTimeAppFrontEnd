import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { LinkContent, LinkReader } from '@/components/dua/link-reader';
import { isAudioFile, MediaPlayer } from '@/components/dua/media-player';
import { PrayerChips } from '@/components/dua/prayer-chips';
import { ReminderTimes } from '@/components/dua/reminder-times';
import { isPrayerKey, PRAYER_KEYS, PrayerKey } from '@/constants/prayers';
import { BorderRadius, Colors, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { duaReminders } from '@/services/dua-reminders';
import { DuaDraft, duaStorage, mediaUri } from '@/services/dua-storage';
import { findLibraryItem, toDuaWords } from '@/services/library';
import { findShared } from '@/services/shared-content';
import { extractLink } from '@/utils/dua-format';
import { splitCaption } from '@/utils/link-reader';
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
  urdu: '',
  notes: '',
  link: '',
  images: [],
  clip: null,
  recording: null,
  prayers: [],
  target: 1,
  times: [],
};

function loadDraft(id?: string, prayer?: string, from?: string, shared?: string): DuaDraft {
  const dua = id ? duaStorage.get(id) : null;
  if (!dua) {
    const famous = findLibraryItem(from);
    return {
      ...EMPTY_DRAFT,
      ...(famous ? toDuaWords(famous) : {}),
      ...findShared(shared),
      // Added while looking at one namaz: start with that namaz chosen.
      prayers: isPrayerKey(prayer) ? [prayer] : [],
    };
  }
  const { title, text, urdu, notes, link, images, clip, recording, prayers, target, times } = dua;
  return { title, text, urdu, notes, link, images, clip, recording, prayers, target, times };
}

export default function EditDuaScreen() {
  const { id, prayer, from, shared } = useLocalSearchParams<{
    id?: string;
    prayer?: string;
    /** A famous surah or dua to start from. */
    from?: string;
    /** Something another app shared to this one. */
    shared?: string;
  }>();
  const router = useRouter();
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const [draft, setDraft] = useState(() => loadDraft(id, prayer, from, shared));
  const [countText, setCountText] = useState(String(draft.target));
  const [listening, setListening] = useState(false);
  const [saving, setSaving] = useState(false);
  // The link being read right now, and the last one already read.
  const [reading, setReading] = useState('');
  const [readLink, setReadLink] = useState(() => (shared ? '' : extractLink(draft.link)));
  const [linkMessage, setLinkMessage] = useState('');
  const link = extractLink(draft.link);

  // Read a newly pasted link by itself, once the user has stopped typing.
  useEffect(() => {
    if (!link || link === readLink) return;
    const timer = setTimeout(() => {
      setReadLink(link);
      setLinkMessage('');
      setReading(link);
    }, 800);
    return () => clearTimeout(timer);
  }, [link, readLink]);

  const update = (changes: Partial<DuaDraft>) => setDraft((prev) => ({ ...prev, ...changes }));

  const handleLinkContent = (content: LinkContent | null) => {
    setReading('');
    if (!content || (!content.text && !content.title && !content.imageFile)) {
      setLinkMessage(
        t(
          'Could not read this link. The post may be private or need a login. Use "Write it from voice", or add a screenshot with Pictures.',
          'یہ لنک نہیں پڑھا جا سکا۔ پوسٹ نجی ہو سکتی ہے یا لاگ ان مانگتی ہے۔ "آواز سے لکھیں" استعمال کریں، یا اسکرین شاٹ شامل کریں۔'
        )
      );
      return;
    }
    const caption = splitCaption(content.text, content.title);
    // Only fill what is still empty; never replace the user's own words or picture.
    setDraft((prev) => ({
      ...prev,
      title: prev.title || content.title.slice(0, 100),
      text: prev.text || caption.text,
      urdu: prev.urdu || caption.urdu,
      notes: prev.notes || caption.notes,
      images:
        prev.images.length === 0 && content.imageFile ? [content.imageFile] : prev.images,
    }));
    setLinkMessage(
      t(
        'Added from the link. Please check it. If the dua is only spoken in the video, use "Write it from voice" below.',
        'لنک سے شامل ہو گیا۔ براہ کرم جانچ لیں۔ اگر دعا صرف ویڈیو میں بولی گئی ہے تو نیچے "آواز سے لکھیں" استعمال کریں۔'
      )
    );
  };

  const togglePrayer = (key: PrayerKey) =>
    setDraft((prev) => ({
      ...prev,
      prayers: PRAYER_KEYS.filter((item) => prev.prayers.includes(item) !== (item === key)),
    }));

  const alertBadFile = () =>
    Alert.alert(
      t('Could not open that file', 'یہ فائل نہیں کھل سکی'),
      t('Please try another one.', 'کوئی دوسری فائل آزمائیں۔')
    );

  const pickPictures = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        orderedSelection: true,
      });
      if (result.canceled) return;
      const picked = result.assets.map((asset) => asset.uri);
      setDraft((prev) => ({ ...prev, images: [...prev.images, ...picked] }));
    } catch {
      alertBadFile();
    }
  };

  const pickVideo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'] });
      if (!result.canceled) update({ clip: result.assets[0].uri });
    } catch {
      alertBadFile();
    }
  };

  const pickAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*' });
      if (!result.canceled) update({ clip: result.assets[0].uri });
    } catch {
      alertBadFile();
    }
  };

  const openListener = () => {
    if (!ListenSheet) {
      Alert.alert(
        t('Not available in Expo Go', 'ایکسپو گو میں دستیاب نہیں'),
        t('Install the full app to write a dua from voice.', 'آواز سے لکھنے کے لیے مکمل ایپ انسٹال کریں۔')
      );
      return;
    }
    setListening(true);
  };

  const save = async () => {
    if (draft.link.trim() && !link) {
      Alert.alert(
        t('Check the link', 'لنک چیک کریں'),
        t('This does not look like a web link.', 'یہ ویب لنک نہیں لگتا۔')
      );
      return;
    }
    const next: DuaDraft = {
      ...draft,
      title: draft.title.trim(),
      text: draft.text.trim(),
      urdu: draft.urdu.trim(),
      notes: draft.notes.trim(),
      link,
      target: Math.min(MAX_COUNT, Math.max(1, parseInt(countText, 10) || 1)),
    };
    const hasWords = next.text || next.urdu || next.title;
    if (!hasWords && !next.link && !next.images.length && !next.clip && !next.recording) {
      Alert.alert(
        t('Nothing to save yet', 'ابھی محفوظ کرنے کو کچھ نہیں'),
        t('Add the words, a link, a picture or a clip first.', 'پہلے الفاظ، لنک، تصویر یا ویڈیو شامل کریں۔')
      );
      return;
    }

    setSaving(true);
    let saved;
    try {
      saved = duaStorage.save(next, id);
    } catch {
      setSaving(false);
      Alert.alert(
        t('Could not save', 'محفوظ نہیں ہو سکا'),
        t('Check that your phone has free space and try again.', 'فون میں خالی جگہ دیکھیں اور دوبارہ کوشش کریں۔')
      );
      return;
    }

    const remindersOn = await duaReminders.update(saved).catch(() => false);
    if (!remindersOn) {
      Alert.alert(
        t('Dua saved, reminder is off', 'دعا محفوظ ہو گئی، یاد دہانی بند ہے'),
        t(
          'Allow notifications for Namaz Time to be reminded.',
          'یاد دہانی کے لیے نماز ٹائم کو اطلاعات کی اجازت دیں۔'
        ),
        [
          { text: t('Later', 'بعد میں'), style: 'cancel' },
          { text: t('Open settings', 'ترتیبات کھولیں'), onPress: () => Linking.openSettings() },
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
        title={id ? t('Edit dua', 'دعا میں ترمیم') : t('Add dua', 'دعا شامل کریں')}
        left={{ icon: 'close', label: t('Close', 'بند کریں'), onPress: () => router.back() }}
      />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {label(t('LINK', 'لنک'))}
        <TextInput
          {...inputProps}
          style={inputStyle}
          value={draft.link}
          onChangeText={(link) => update({ link })}
          placeholder={t('Paste a link here', 'یہاں لنک پیسٹ کریں')}
          accessibilityLabel={t('Link', 'لنک')}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />

        {reading ? (
          <View style={styles.reading}>
            <ActivityIndicator color={theme.primary} />
            <Text style={[styles.readingText, { color: theme.textSecondary }]}>
              {t('Getting the text and picture…', 'متن اور تصویر لی جا رہی ہے…')}
            </Text>
            <TouchableOpacity
              onPress={() => setReading('')}
              accessibilityRole="button"
              style={styles.skip}
            >
              <Text style={{ color: theme.primary, fontWeight: '600' }}>
                {t('Skip', 'چھوڑیں')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : link && link === readLink ? (
          <TouchableOpacity
            onPress={() => {
              setLinkMessage('');
              setReading(link);
            }}
            accessibilityRole="button"
            style={styles.reading}
          >
            <Ionicons name="download-outline" size={20} color={theme.primary} />
            <Text style={{ color: theme.primary, fontWeight: '600' }}>
              {t('Get text and picture from link', 'لنک سے متن اور تصویر لیں')}
            </Text>
          </TouchableOpacity>
        ) : null}
        {linkMessage && !reading ? (
          <Text style={[styles.tip, { color: theme.textSecondary }]}>{linkMessage}</Text>
        ) : null}

        {label(t('PICTURES, VIDEO OR AUDIO', 'تصویر، ویڈیو یا آڈیو'))}
        <View style={styles.picks}>
          {pickButton('images-outline', t('Pictures', 'تصویر'), pickPictures)}
          {pickButton('videocam-outline', t('Video', 'ویڈیو'), pickVideo)}
          {pickButton('musical-notes-outline', t('Audio', 'آڈیو'), pickAudio)}
        </View>
        {draft.images.length > 0 ? (
          <ScrollView horizontal style={styles.previews}>
            {draft.images.map((image, index) => (
              <View key={image}>
                <Image source={{ uri: mediaUri(image) }} style={styles.preview} />
                <TouchableOpacity
                  onPress={() => update({ images: draft.images.filter((item) => item !== image) })}
                  accessibilityRole="button"
                  accessibilityLabel={t(`Remove picture ${index + 1}`, `تصویر ${index + 1} ہٹائیں`)}
                  hitSlop={8}
                  style={styles.previewRemove}
                >
                  <Ionicons name="close" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        ) : null}
        {draft.clip ? (
          <View>
            <MediaPlayer
              key={draft.clip}
              uri={mediaUri(draft.clip)}
              audioOnly={isAudioFile(draft.clip)}
            />
            {removeButton(t('Remove clip', 'کلپ ہٹائیں'), () => update({ clip: null }))}
          </View>
        ) : null}

        {label(t('DUA', 'دعا'))}
        <TouchableOpacity
          onPress={openListener}
          accessibilityRole="button"
          style={[styles.listen, { backgroundColor: theme.primary }]}
        >
          <Ionicons name="mic" size={20} color="#FFFFFF" />
          <Text style={styles.listenText}>
            {t('Write it from voice', 'آواز سے لکھیں')}
          </Text>
        </TouchableOpacity>
        <TextInput
          {...inputProps}
          style={[inputStyle, styles.duaInput]}
          value={draft.text}
          onChangeText={(text) => update({ text })}
          placeholder={t('Type or paste the dua here', 'دعا یہاں لکھیں یا پیسٹ کریں')}
          accessibilityLabel={t('Dua text', 'دعا کا متن')}
          multiline
        />
        {draft.recording ? (
          <View>
            <Text style={[styles.tip, { color: theme.textSecondary }]}>
              {t(
                'Voice writing can make mistakes. Please check the words against the original.',
                'آواز سے لکھنے میں غلطی ہو سکتی ہے۔ الفاظ اصل دعا سے ملا لیں۔'
              )}
            </Text>
            <MediaPlayer key={draft.recording} uri={mediaUri(draft.recording)} audioOnly />
            {removeButton(t('Remove recording', 'ریکارڈنگ ہٹائیں'), () => update({ recording: null }))}
          </View>
        ) : null}

        {label(t('DUA IN URDU (OPTIONAL)', 'دعا اردو میں (اختیاری)'))}
        <TextInput
          {...inputProps}
          style={[inputStyle, styles.urduInput]}
          value={draft.urdu}
          onChangeText={(urdu) => update({ urdu })}
          placeholder={t('Write in Urdu here', 'یہاں اردو میں لکھیں')}
          accessibilityLabel={t('Dua in Urdu', 'دعا اردو میں')}
          multiline
        />

        {label(t('TITLE (OPTIONAL)', 'عنوان (اختیاری)'))}
        <TextInput
          {...inputProps}
          style={inputStyle}
          value={draft.title}
          onChangeText={(title) => update({ title })}
          placeholder={t('Dua before sleeping', 'سونے سے پہلے کی دعا')}
          accessibilityLabel={t('Title', 'عنوان')}
        />

        {label(t('MEANING OR NOTES (OPTIONAL)', 'مطلب یا نوٹ (اختیاری)'))}
        <TextInput
          {...inputProps}
          style={[inputStyle, styles.notesInput]}
          value={draft.notes}
          onChangeText={(notes) => update({ notes })}
          accessibilityLabel={t('Meaning or notes', 'مطلب یا نوٹ')}
          multiline
        />

        {label(t('READ AFTER WHICH NAMAZ', 'کس نماز کے بعد'))}
        <PrayerChips selected={draft.prayers} onPress={togglePrayer} />
        <Text style={[styles.tip, { color: theme.textSecondary }]}>
          {draft.prayers.length > 0
            ? t(
                'It will show when you tap that namaz in My Duas.',
                'میری دعائیں میں وہ نماز دبانے پر یہ دعا نظر آئے گی۔'
              )
            : t('None chosen: read it any time.', 'کوئی نہیں چنی: کسی بھی وقت پڑھیں۔')}
        </Text>

        {label(
          draft.prayers.length > 0
            ? t('HOW MANY TIMES AFTER EACH NAMAZ', 'ہر نماز کے بعد کتنی بار')
            : t('HOW MANY TIMES A DAY', 'دن میں کتنی بار')
        )}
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
            accessibilityLabel={t('How many times', 'کتنی بار')}
            maxLength={6}
          />
        </View>

        {label(t('REMIND ME EVERY DAY AT', 'روزانہ یاد دہانی'))}
        <ReminderTimes times={draft.times} onChange={(times) => update({ times })} />

        <TouchableOpacity
          onPress={save}
          disabled={saving || reading !== ''}
          accessibilityRole="button"
          style={[styles.save, { backgroundColor: theme.primary, opacity: saving || reading ? 0.6 : 1 }]}
        >
          <Text style={styles.saveText}>
            {reading
              ? t('Reading the link…', 'لنک پڑھا جا رہا ہے…')
              : t('Save dua', 'دعا محفوظ کریں')}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {reading ? <LinkReader key={reading} link={reading} onDone={handleLinkContent} /> : null}

      {listening && ListenSheet ? (
        <ListenSheet
          clipUri={draft.clip ? mediaUri(draft.clip) : null}
          link={link}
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
  urduInput: {
    minHeight: 100,
    fontSize: 20,
    lineHeight: 36,
    textAlign: 'right',
    writingDirection: 'rtl',
    textAlignVertical: 'top',
  },
  notesInput: { minHeight: 80, textAlignVertical: 'top' },
  reading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48 },
  readingText: { flex: 1, fontSize: 14 },
  skip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.md },
  picks: { flexDirection: 'row', gap: Spacing.sm },
  pick: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  previews: { marginTop: Spacing.md },
  preview: { width: 120, height: 120, borderRadius: BorderRadius.md, marginRight: Spacing.sm },
  previewRemove: {
    position: 'absolute',
    top: 4,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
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
