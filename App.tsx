import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorState, LoadingState } from './src/components';
import { useDatabaseInit } from './src/hooks';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SyncProvider } from './src/sync';

// App root.
// Bootstraps SQLite + migrations BEFORE rendering the navigator,
// so every screen can assume the DB is ready.
export default function App() {
  const { status, error, retry } = useDatabaseInit();

  let content: React.ReactNode;
  if (status === 'error') {
    content = (
      <ErrorState
        title="Could not start the database"
        message={error?.message ?? 'Unknown error during database setup.'}
        onRetry={retry}
      />
    );
  } else if (status === 'ready') {
    content = (
      <SyncProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </SyncProvider>
    );
  } else {
    content = <LoadingState label="Preparing local database…" />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {content}
    </SafeAreaProvider>
  );
}
