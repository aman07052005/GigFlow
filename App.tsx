import React, { useEffect, useSyncExternalStore } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider, ActivityIndicator } from 'react-native-paper';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { FirebaseAuthRepository } from './src/data/repositories/FirebaseAuthRepository';
import { AuthUseCases } from './src/domain/usecases/AuthUseCases';
import { AuthBloc } from './src/presentation/blocs/AuthBloc';
import { AuthScreen } from './src/presentation/screens/AuthScreen';
import { TaskWorkspace } from './src/presentation/navigation/TaskWorkspace';
import { palette, theme } from './src/presentation/theme/theme';

const authBloc = new AuthBloc(new AuthUseCases(new FirebaseAuthRepository()));

function AppContent() {
  const state = useSyncExternalStore(authBloc.subscribe, authBloc.getSnapshot);
  useEffect(() => authBloc.connect(), []);

  if (state.initializing) {
    return (
      <View style={styles.center}>
        <StatusBar style="dark" />
        <ActivityIndicator color={palette.forest} size="large" />
      </View>
    );
  }

  if (!state.user) {
    return (
      <SafeAreaView style={styles.auth}>
        <StatusBar style="light" />
        <AuthScreen bloc={authBloc} state={state} />
      </SafeAreaView>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <TaskWorkspace key={state.user.id} user={state.user} authBloc={authBloc} authState={state} />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AppContent />
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  auth: { flex: 1, backgroundColor: palette.deep },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: palette.canvas },
});
