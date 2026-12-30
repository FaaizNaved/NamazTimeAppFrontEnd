import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { WebView } from 'react-native-webview';
import { LinkPage, parsePageMessage, READ_PAGE_SCRIPT, toReadableUrl } from '@/utils/link-reader';

export interface LinkContent extends LinkPage {
  /** The picture as a file on the phone, so it stays available offline. */
  imageFile: string | null;
}

interface LinkReaderProps {
  link: string;
  /** Called once, with null when the page could not be read. */
  onDone: (content: LinkContent | null) => void;
}

const TIMEOUT_MS = 20000;

async function downloadPicture(url: string): Promise<string | null> {
  try {
    const file = await File.downloadFileAsync(
      url,
      new File(Paths.cache, `link-picture-${Date.now()}.jpg`)
    );
    return file.uri;
  } catch {
    return null;
  }
}

/** Opens a link in a page the user does not see, and reads its caption and picture. */
export function LinkReader({ link, onDone }: LinkReaderProps) {
  const [uri, setUri] = useState(() => toReadableUrl(link));
  const finished = useRef(false);
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const finish = (content: LinkContent | null) => {
    if (finished.current) return;
    finished.current = true;
    done.current(content);
  };

  useEffect(() => {
    const timer = setTimeout(() => finish(null), TIMEOUT_MS);
    return () => {
      clearTimeout(timer);
      finished.current = true; // closed: ignore anything that still arrives
    };
  }, []);

  const handleMessage = async (message: string) => {
    const page = parsePageMessage(message);
    if (!page || (!page.text && !page.image && !page.title)) {
      finish(null);
      return;
    }
    const imageFile = page.image ? await downloadPicture(page.image) : null;
    finish({ ...page, imageFile });
  };

  return (
    <View
      style={styles.hidden}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <WebView
        source={{ uri }}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={(request) => /^(https?|about|blob):/i.test(request.url)}
        // Shared short links only show the real post address after redirecting.
        onNavigationStateChange={(state) => {
          const readable = toReadableUrl(state.url);
          if (readable !== state.url && !state.url.includes('/embed/')) setUri(readable);
        }}
        injectedJavaScript={READ_PAGE_SCRIPT}
        onMessage={(event) => void handleMessage(event.nativeEvent.data)}
        onError={() => finish(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Needs a real size: sites do not draw their content in a zero-size page.
  hidden: { position: 'absolute', top: 0, left: 0, width: 360, height: 640, opacity: 0, zIndex: -1 },
});
