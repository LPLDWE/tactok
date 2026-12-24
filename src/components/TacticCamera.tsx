import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { colors } from '../theme';

const BODY =
  'M16.5 9L19 5H29L31.5 9H39.5C42.5 9 45 11.5 45 14.5V37C45 40 42.5 42.5 39.5 42.5H8.5C5.5 42.5 3 40 3 37V14.5C3 11.5 5.5 9 8.5 9Z';
const KNIGHT =
  'M19.3 35.5H31.1C31.9 27.6 30.7 20.3 24.6 17.8L23.5 15.3L21.4 18.1C18.9 19.5 17.2 22.4 15.5 25.8L17.6 28.6L21.2 26.9C22.4 26.8 23.5 26.2 24.3 25.4C24.1 29 19.9 30.4 19.3 35.5Z';

/** A camera with a knight in its lens: takes tactics from pictures. */
export function TacticCamera({ size }: { size: number }) {
  const palette = colors.tacticCamera;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="tactic-camera" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={palette.top} />
          <Stop offset="1" stopColor={palette.bottom} />
        </LinearGradient>
      </Defs>
      <Path
        d={BODY}
        fill="url(#tactic-camera)"
        stroke={palette.outline}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Circle
        cx={24}
        cy={26}
        r={13}
        fill={palette.lens}
        stroke={palette.outline}
        strokeWidth={2}
      />
      <Path d={KNIGHT} fill={palette.outline} />
      <Circle cx={39.6} cy={14.6} r={2} fill={palette.flash} />
    </Svg>
  );
}
