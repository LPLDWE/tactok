import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors } from '../theme';

const FRAME =
  'M6 16V11C6 8 8 6 11 6H16M32 6H37C40 6 42 8 42 11V16M42 32V37C42 40 40 42 37 42H32M16 42H11C8 42 6 40 6 37V32';
const KNIGHT =
  'M18.3 37.6H34.2C35.3 27 33.6 17.2 25.4 13.8L24 10.4L21.1 14.2C17.7 16 15.5 20 13.2 24.6L16 28.2L20.8 26C22.6 25.8 24 25.1 25.1 24C24.8 28.8 19.1 30.8 18.3 37.6Z';

/** A knight in the frame of a scanner: takes tactics from pictures. */
export function TacticScan({ size }: { size: number }) {
  const palette = colors.tacticScan;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="tactic-scan" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={palette.top} />
          <Stop offset="1" stopColor={palette.bottom} />
        </LinearGradient>
      </Defs>
      <Path
        d={FRAME}
        fill="none"
        stroke={palette.outline}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Path
        d={KNIGHT}
        fill="url(#tactic-scan)"
        stroke={palette.outline}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
