import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Evaluation, parseInfo } from '../../lib/uci';

const SEARCH_MS = 3000;

async function loadPage(): Promise<string> {
  const asset = Asset.fromModule(
    require('../../assets/stockfish/engine.html') as number,
  );
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('The engine file is missing');
  return new File(asset.localUri).text();
}

type EngineProps = {
  /** The position to think about, or null to rest. */
  fen: string | null;
  /** Called again and again while the engine looks deeper. */
  onEvaluation: (evaluation: Evaluation) => void;
  onError: () => void;
};

/**
 * Stockfish in an invisible WebView, because React Native cannot run
 * WebAssembly itself. Both sides send text, in the UCI protocol.
 */
export function Engine({ fen, onEvaluation, onError }: EngineProps) {
  const [page, setPage] = useState<string | null>(null);
  const webView = useRef<WebView<object>>(null);
  const isReady = useRef(false);
  /** What the engine thinks about right now. */
  const searchedFen = useRef<string | null>(null);
  const isOutdated = useRef(false);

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

  function send(command: string) {
    webView.current?.injectJavaScript(
      `window.engine.postMessage(${JSON.stringify(command)}); true;`,
    );
  }

  function search() {
    if (!isReady.current || fen === null) return;
    searchedFen.current = fen;
    isOutdated.current = false;
    send(`position fen ${fen}`);
    send(`go movetime ${SEARCH_MS}`);
  }

  const changePosition = useEffectEvent(() => {
    if (searchedFen.current === null) return search();
    // The engine answers with "bestmove", then the next search starts.
    isOutdated.current = true;
    send('stop');
  });

  useEffect(() => {
    changePosition();
  }, [fen]);

  function handleLine(line: string) {
    if (line === 'uciok') {
      isReady.current = true;
      search();
    } else if (line.startsWith('info') && searchedFen.current) {
      const evaluation = parseInfo(searchedFen.current, line);
      if (evaluation && !isOutdated.current) onEvaluation(evaluation);
    } else if (line.startsWith('bestmove')) {
      searchedFen.current = null;
      if (isOutdated.current) search();
    } else if (line.startsWith('error')) {
      console.error('The engine stopped', line);
      onError();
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
