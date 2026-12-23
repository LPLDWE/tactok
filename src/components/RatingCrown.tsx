import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors } from '../theme';

const CROWN = 'M5 14L15.5 22L24 7L32.5 22L43 14L38.5 40H9.5Z';
const BAND = 'M13 31H35L34.2 35.5H13.8Z';

export function RatingCrown({ size }: { size: number }) {
  const palette = colors.crown;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="crown" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={palette.top} />
          <Stop offset="1" stopColor={palette.bottom} />
        </LinearGradient>
      </Defs>
      <Path
        d={CROWN}
        fill="url(#crown)"
        stroke={palette.outline}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <Path d={BAND} fill={palette.core} />
    </Svg>
  );
}
