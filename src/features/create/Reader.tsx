import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

const pages = {
  board: require('../../assets/reader/board.html') as number,
  text: require('../../assets/reader/text.html') as number,
};

const TIMEOUT_MS = 60_000;
/** A photo is too long for one message on some devices. */
const PART_LENGTH = 250_000;

type Message =
  | { type: 'ready' }
  | { type: 'result'; id: number; result: unknown }
  | { type: 'error'; id: number; message: string };

type Task = {
  resolve: (result: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

export type ReaderHandle = {
  /** Calls a function of the page, see scripts/reader. */
  run: (
    name: string,
    input: { base64?: string; argument?: number },
  ) => Promise<unknown>;
};

type ReaderProps = { page: keyof typeof pages; ref: Ref<ReaderHandle> };

/**
 * Reads pictures in an invisible WebView, like the engine of the analysis. It
 * needs a canvas and WebAssembly, and React Native has neither.
 */
export function Reader({ page, ref }: ReaderProps) {
  const [html, setHtml] = useState<string | null>(null);
  const webView = useRef<WebView<object>>(null);
  const isReady = useRef(false);
  const hasFailed = useRef(false);
  /** What was asked for while the page was still loading. */
  const waiting = useRef<string[]>([]);
  const tasks = useRef(new Map<number, Task>());
  const lastId = useRef(0);

  function failAll(reason: string) {
    hasFailed.current = true;
    for (const { reject, timer } of tasks.current.values()) {
      clearTimeout(timer);
      reject(new Error(reason));
    }
    tasks.current.clear();
  }

  useEffect(() => {
    let isClosed = false;
    const openTasks = tasks.current;
    async function load() {
      const asset = Asset.fromModule(pages[page]);
      await asset.downloadAsync();
      if (!asset.localUri) throw new Error('The reader file is missing');
      const text = await new File(asset.localUri).text();
      if (!isClosed) setHtml(text);
    }
    load().catch((error) => failAll(String(error)));
    return () => {
      isClosed = true;
      for (const { timer } of openTasks.values()) clearTimeout(timer);
    };
  }, [page]);

  function send(script: string) {
    if (isReady.current) webView.current?.injectJavaScript(`${script}; true;`);
    else waiting.current.push(script);
  }

  useImperativeHandle(ref, () => ({
    run(name, { base64 = '', argument = 0 }) {
      if (hasFailed.current) {
        return Promise.reject(new Error('The reader has stopped'));
      }
      const id = ++lastId.current;
      for (let start = 0; start < base64.length; start += PART_LENGTH) {
        const part = base64.slice(start, start + PART_LENGTH);
        send(`window.addPart(${JSON.stringify(part)})`);
      }
      send(`window.run(${id}, ${JSON.stringify(name)}, ${argument})`);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          tasks.current.delete(id);
          reject(new Error('Reading took too long'));
        }, TIMEOUT_MS);
        tasks.current.set(id, { resolve, reject, timer });
      });
    },
  }));

  function handleMessage(message: Message) {
    if (message.type === 'ready') {
      isReady.current = true;
      waiting.current.splice(0).forEach(send);
      return;
    }
    const task = tasks.current.get(message.id);
    if (!task) return;
    tasks.current.delete(message.id);
    clearTimeout(task.timer);
    if (message.type === 'result') task.resolve(message.result);
    else task.reject(new Error(message.message));
  }

  if (html === null) return null;
  return (
    <View
      style={styles.hidden}
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <WebView<object>
        ref={webView}
        // Nothing is loaded from this address, the pictures stay on the device.
        source={{ html, baseUrl: 'https://localhost' }}
        originWhitelist={['https://localhost']}
        onMessage={({ nativeEvent }) =>
          handleMessage(JSON.parse(nativeEvent.data) as Message)
        }
        onError={() => failAll('The page did not load')}
        onRenderProcessGone={() => failAll('The page has crashed')}
        onContentProcessDidTerminate={() => failAll('The page has crashed')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
