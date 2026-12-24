import { ReactNode } from 'react';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import type { Crown } from '../lib/ranks';
import { colors } from '../theme';

type Point = [x: number, y: number];

const THREE_POINTS = 'M5 14L15.5 22L24 7L32.5 22L43 14L38.5 40H9.5Z';
const THREE_TIPS: Point[] = [
  [5, 13],
  [24, 6.5],
  [43, 13],
];
const FIVE_POINTS =
  'M4 18L11.5 25L14 12L20 22L24 7L28 22L34 12L36.5 25L44 18L39 41H9Z';
const FIVE_TIPS: Point[] = [
  [4, 17],
  [14, 11],
  [24, 6],
  [34, 11],
  [44, 17],
];
const BAND = 'M12.5 32H35.5L34.8 36.5H13.2Z';
const BAND_JEWELS: Point[] = [
  [16.5, 34.2],
  [24, 34.2],
  [31.5, 34.2],
];
const BIG_JEWEL = 'M24 21L29 27L24 33L19 27Z';

// The two highest crowns are closed: a cap of velvet below golden arches.
const CAP = 'M9 34C-1 20 13 11 24 13C35 11 49 20 39 34Z';
const ARCHES =
  'M9 34C-1 20 13 11 24 13C35 11 49 20 39 34M24 13V34M16 34C12 25 17 16 24 13C31 16 36 25 32 34';
const CLOSED_BAND = 'M8 32H40V41H8Z';
const CLOSED_JEWELS: Point[] = [
  [14, 36.5],
  [24, 36.5],
  [34, 36.5],
];
const STAR =
  'M24 0.5L26.4 5.6L32 6.3L27.9 10.1L29 15.6L24 12.9L19 15.6L20.1 10.1L16 6.3L21.6 5.6Z';
const SPARKLES =
  'M5 3L6.3 6.7L10 8L6.3 9.3L5 13L3.7 9.3L0 8L3.7 6.7ZM43 3L44.3 6.7L48 8L44.3 9.3L43 13L41.7 9.3L38 8L41.7 6.7Z';

type RatingCrownProps = {
  crown: Crown;
  size: number;
  /** Gray, because the player has not earned it yet. */
  isLocked?: boolean;
};

/** Every crown has more details than the one before. */
export function RatingCrown(props: RatingCrownProps) {
  const { crown, size, isLocked = false } = props;
  const palette = isLocked ? colors.crownLocked : colors.crowns[crown];
  // On the web, all drawings on the page share their ids.
  const id = isLocked ? 'locked' : crown;
  const fillId = `crown-${id}`;
  const glowId = `crown-glow-${id}`;
  const metal = {
    fill: `url(#${fillId})`,
    stroke: palette.outline,
    strokeWidth: 2.5,
    strokeLinejoin: 'round',
  } as const;

  const open = (points: string, tips: Point[]) => (
    <>
      <Path d={points} {...metal} />
      <Dots at={tips} radius={3} color={palette.outline} />
      <Path d={BAND} fill={palette.core} />
    </>
  );
  const closed = (
    <>
      <Path d={CAP} fill={palette.core} />
      <Path
        d={ARCHES}
        fill="none"
        stroke={palette.top}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Path d={CLOSED_BAND} {...metal} strokeWidth={2} />
      <Dots at={CLOSED_JEWELS} radius={2.2} color={palette.core} />
    </>
  );

  const drawings: Record<Crown, ReactNode> = {
    bronze: (
      <>
        <Path d={THREE_POINTS} {...metal} />
        <Path d={BAND} fill={palette.core} />
      </>
    ),
    silver: open(THREE_POINTS, THREE_TIPS),
    gold: (
      <>
        {open(THREE_POINTS, THREE_TIPS)}
        <Dots at={BAND_JEWELS} radius={1.8} color={palette.bottom} />
      </>
    ),
    emerald: (
      <>
        {open(FIVE_POINTS, FIVE_TIPS)}
        <Dots at={BAND_JEWELS} radius={1.8} color={palette.bottom} />
      </>
    ),
    diamond: (
      <>
        {open(FIVE_POINTS, FIVE_TIPS)}
        <Path
          d={BIG_JEWEL}
          fill={palette.outline}
          stroke={palette.bottom}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      </>
    ),
    ruby: (
      <>
        {closed}
        <Dots at={[[24, 9]]} radius={4} color={palette.outline} />
      </>
    ),
    legend: (
      <>
        <Circle cx={24} cy={24} r={24} fill={`url(#${glowId})`} />
        {closed}
        <Path d={STAR} fill={palette.outline} />
        <Path d={SPARKLES} fill={palette.outline} />
      </>
    ),
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={palette.top} />
          <Stop offset="1" stopColor={palette.bottom} />
        </LinearGradient>
        <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={palette.top} stopOpacity={0.55} />
          <Stop offset="1" stopColor={palette.top} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {drawings[crown]}
    </Svg>
  );
}

type DotsProps = { at: Point[]; radius: number; color: string };

function Dots({ at, radius, color }: DotsProps) {
  return at.map(([x, y]) => (
    <Circle key={x} cx={x} cy={y} r={radius} fill={color} />
  ));
}
