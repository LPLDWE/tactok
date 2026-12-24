import { Ref, useImperativeHandle, useRef } from 'react';
import type { Side } from '../../lib/puzzle';
import { Suggestion, suggestMoves, Think } from '../../lib/suggest';
import { Evaluation, parseInfo } from '../../lib/uci';
import { EngineHandle, EngineView } from '../analysis/EngineView';

type Search = {
  fen: string;
  latest: Evaluation | null;
  resolve: (evaluation: Evaluation | null) => void;
};

export type SolverHandle = {
  /** Resolves to false if it was stopped. */
  suggest: (
    fen: string,
    options: { player: Side; length: number | null },
    onSuggestion: (suggestion: Suggestion) => void,
  ) => Promise<boolean>;
  stop: () => void;
};

type SolverProps = { ref: Ref<SolverHandle>; onError: () => void };

/** Lets Stockfish suggest a solution, see lib/suggest. */
export function Solver({ ref, onError }: SolverProps) {
  const engine = useRef<EngineHandle>(null);
  /** Commands wait here until the engine is ready. */
  const waiting = useRef<string[] | null>([]);
  const search = useRef<Search | null>(null);
  /** Every suggestion has a number, and only the latest one goes on. */
  const run = useRef(0);
  /** After a stop, the engine still answers with a "bestmove" for nobody. */
  const unanswered = useRef(0);

  /** So that another length does not start all over again. */
  const known = useRef(new Map<string, Evaluation>());

  function send(command: string) {
    if (waiting.current) waiting.current.push(command);
    else engine.current?.send(command);
  }

  function stop() {
    run.current++;
    if (!search.current) return;
    search.current.resolve(null);
    search.current = null;
    unanswered.current++;
    send('stop');
  }

  function thinkFor(id: number): Think {
    return (fen, { milliseconds, moves }) => {
      if (id !== run.current) return Promise.resolve(null);
      const only = moves ? ` searchmoves ${moves.join(' ')}` : '';
      const key = fen + only;
      const before = known.current.get(key);
      if (before) return Promise.resolve(before);
      return new Promise((resolve) => {
        const finish = (evaluation: Evaluation | null) => {
          if (evaluation) known.current.set(key, evaluation);
          resolve(evaluation);
        };
        search.current = { fen, latest: null, resolve: finish };
        send(`position fen ${fen}`);
        send(`go movetime ${milliseconds}${only}`);
      });
    };
  }

  useImperativeHandle(ref, () => ({
    async suggest(fen, options, onSuggestion) {
      stop();
      const id = run.current;
      await suggestMoves(fen, {
        ...options,
        think: thinkFor(id),
        onSuggestion: (suggestion) => {
          if (id === run.current) onSuggestion(suggestion);
        },
      });
      return id === run.current;
    },
    stop,
  }));

  function handleLine(line: string) {
    if (line === 'uciok') {
      const commands = waiting.current ?? [];
      waiting.current = null;
      commands.forEach(send);
    } else if (line.startsWith('info')) {
      if (!search.current || unanswered.current > 0) return;
      const evaluation = parseInfo(search.current.fen, line);
      if (evaluation) search.current.latest = evaluation;
    } else if (line.startsWith('bestmove')) {
      if (unanswered.current > 0) {
        unanswered.current--;
        return;
      }
      const done = search.current;
      search.current = null;
      done?.resolve(done.latest);
    }
  }

  function fail() {
    stop();
    onError();
  }

  return <EngineView ref={engine} onLine={handleLine} onError={fail} />;
}
