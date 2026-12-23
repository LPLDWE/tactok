import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors } from '../theme';

const FLAME =
  'M26 3C27 12 40 17 40 29.5C40 39 33 45 24 45C15 45 8 39 8 29.5C8 23 12 19.5 13.5 13.5C16.5 15.5 18 18.5 18.5 21.5C22.5 17 26 10.5 26 3Z';
const CORE =
  'M25 24C25.6 28.5 30.5 30.5 30.5 35C30.5 38.5 27.8 40.5 24 40.5C20.2 40.5 17.5 38.5 17.5 35C17.5 31 23.5 29.5 25 24Z';

type StreakFlameProps = { size: number; isLit: boolean };

export function StreakFlame({ size, isLit }: StreakFlameProps) {
  const palette = isLit ? colors.flameLit : colors.flameOut;
  const gradientId = isLit ? 'flame-lit' : 'flame-out';
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={palette.top} />
          <Stop offset="1" stopColor={palette.bottom} />
        </LinearGradient>
      </Defs>
      <Path
        d={FLAME}
        fill={`url(#${gradientId})`}
        stroke={palette.outline}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path d={CORE} fill={palette.core} />
    </Svg>
  );
}
