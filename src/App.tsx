import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { useFonts } from 'expo-font';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { setUpDatabase } from './db/setUp';
import { TrainingScreen } from './features/training/TrainingScreen';
import { colors } from './theme';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_500Medium,
    Outfit_700Bold,
  });

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        {/* The puzzle screen handles the bottom inset itself. */}
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
          {(fontsLoaded || fontError) && (
            <SQLiteProvider databaseName="tactok.db" onInit={setUpDatabase}>
              <TrainingScreen />
            </SQLiteProvider>
          )}
          <StatusBar style="light" />
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
