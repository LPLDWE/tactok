import { parseBatch, parseBatchCount } from '../../lib/catalog';
import { Puzzle } from '../../lib/puzzle';

/** The puzzles folder of the repo, published by .github/workflows/pages.yml. */
const CATALOG_URL =
  process.env.EXPO_PUBLIC_PUZZLES_URL ?? 'https://lpldwe.github.io/tactok';

const TIMEOUT_MS = 15_000;

export async function fetchBatchCount(): Promise<number> {
  return parseBatchCount(await fetchJson('index.json'));
}

export async function fetchBatch(batch: number): Promise<Puzzle[]> {
  return parseBatch(await fetchJson(`${batch}.json`));
}

async function fetchJson(path: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${CATALOG_URL}/${path}`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
