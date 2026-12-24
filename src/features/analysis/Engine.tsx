import { useEffect, useEffectEvent, useRef } from 'react';
import { Evaluation, parseInfo } from '../../lib/uci';
import { EngineHandle, EngineView } from './EngineView';

const SEARCH_MS = 3000;

type EngineProps = {
  /** The position to think about, or null to rest. */
  fen: string | null;
  /** Called again and again while the engine looks deeper. */
  onEvaluation: (evaluation: Evaluation) => void;
  onError: () => void;
};

/** Follows the position on the board and says how good it is. */
export function Engine({ fen, onEvaluation, onError }: EngineProps) {
  const engine = useRef<EngineHandle>(null);
  const isReady = useRef(false);
  /** What the engine thinks about right now. */
  const searchedFen = useRef<string | null>(null);
  const isOutdated = useRef(false);

  function search() {
    if (!isReady.current || fen === null) return;
    searchedFen.current = fen;
    isOutdated.current = false;
    engine.current?.send(`position fen ${fen}`);
    engine.current?.send(`go movetime ${SEARCH_MS}`);
  }

  const changePosition = useEffectEvent(() => {
    if (searchedFen.current === null) return search();
    // The engine answers with "bestmove", then the next search starts.
    isOutdated.current = true;
    engine.current?.send('stop');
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
    }
  }

  return <EngineView ref={engine} onLine={handleLine} onError={onError} />;
}
