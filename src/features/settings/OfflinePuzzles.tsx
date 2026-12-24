import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TextButton } from '../../components/TextButton';
import { getStock } from '../../db/stock';
import { BATCH_SIZE, STOCK_SIZE } from '../../lib/catalog';
import { colors, fonts } from '../../theme';
import { downloadBatch, fillStock } from '../offline/stock';

type Download = 'idle' | 'loading' | 'saved' | 'complete' | 'failed';

const messages: Record<Download, string | null> = {
  idle: null,
  loading: null,
  saved: `${BATCH_SIZE} more puzzles saved.`,
  complete: 'You already have every puzzle there is.',
  failed: 'Download failed. Check your connection and try again.',
};

/** How many puzzles work without a connection, and a button to get more. */
export function OfflinePuzzles() {
  const db = useSQLiteContext();
  const [unused, setUnused] = useState<number | null>(null);
  const [download, setDownload] = useState<Download>('idle');

  const readStock = useCallback(async () => {
    setUnused((await getStock(db)).unused);
  }, [db]);

  useEffect(() => {
    async function refresh() {
      await readStock();
      await fillStock(db);
      await readStock();
    }
    refresh().catch((error) =>
      console.warn('Could not refill the puzzles', error),
    );
  }, [db, readStock]);

  async function handleDownload() {
    setDownload('loading');
    try {
      const isSaved = await downloadBatch(db);
      await readStock();
      setDownload(isSaved ? 'saved' : 'complete');
    } catch (error) {
      console.warn('Could not download puzzles', error);
      setDownload('failed');
    }
  }

  const isLoading = download === 'loading';
  const message = messages[download];
  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">
        Offline puzzles
      </Text>
      <View style={styles.card}>
        <View>
          {/* Keeps its height while the number loads, so nothing jumps. */}
          <Text style={styles.count}>{unused ?? ' '}</Text>
          <Text style={styles.text}>new puzzles ready without internet</Text>
        </View>
        <TextButton
          label={isLoading ? 'Downloading' : `Download ${BATCH_SIZE} more`}
          onPress={isLoading ? undefined : handleDownload}
        />
        {message && (
          <Text
            style={[styles.text, download === 'failed' && styles.error]}
            accessibilityLiveRegion="polite"
          >
            {message}
          </Text>
        )}
      </View>
      <Text style={styles.text}>
        When you are online, Tactok refills to at least {STOCK_SIZE} by itself.
        Download more before a longer time without internet.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  heading: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  card: {
    gap: 16,
    padding: 18,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  count: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 40,
    lineHeight: 48,
    fontVariant: ['tabular-nums'],
  },
  text: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
  error: { color: colors.error },
});
