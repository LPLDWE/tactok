import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import {
  Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

async function loadPage(): Promise<string> {
  const asset = Asset.fromModule(
    require('../../assets/stockfish/engine.html') as number,
  );
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('The engine file is missing');
  return new File(asset.localUri).text();
}

export type EngineHandle = { send: (command: string) => void };

type EngineViewProps = {
  ref: Ref<EngineHandle>;
  /** Called with everything the engine says. It is ready after "uciok". */
  onLine: (line: string) => void;
  onError: () => void;
};

/**
 * Stockfish in an invisible WebView, because React Native cannot run
 * WebAssembly itself. Both sides send text, in the UCI protocol.
 */
export function EngineView({ ref, onLine, onError }: EngineViewProps) {
  const [page, setPage] = useState<string | null>(null);
  const webView = useRef<WebView<object>>(null);

  const fail = useEffectEvent((error: unknown) => {
    console.error('Could not start the engine', error);
    onError();
  });

  useEffect(() => {
    let isClosed = false;
    loadPage().then(
      (html) => !isClosed && setPage(html),
      (error) => !isClosed && fail(error),
    );
    return () => {
      isClosed = true;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    send(command) {
      webView.current?.injectJavaScript(
        `window.engine.postMessage(${JSON.stringify(command)}); true;`,
      );
    },
  }));

  function handleLine(line: string) {
    if (line.startsWith('error')) {
      console.error('The engine stopped', line);
      onError();
    } else {
      onLine(line);
    }
  }

  if (page === null) return null;
  return (
    <View
      style={styles.hidden}
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* The default type of its props is broken, so it needs one here. */}
      <WebView<object>
        ref={webView}
        // Workers need a real origin. Nothing is loaded from this address.
        source={{ html: page, baseUrl: 'https://localhost' }}
        originWhitelist={['https://localhost']}
        onMessage={({ nativeEvent }) => handleLine(nativeEvent.data)}
        onError={onError}
        onRenderProcessGone={onError}
        onContentProcessDidTerminate={onError}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
