import React, { useEffect, useMemo, useSyncExternalStore } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthUser } from '../../domain/entities/AuthUser';
import { TaskUseCases } from '../../domain/usecases/TaskUseCases';
import { FirestoreTaskRepository } from '../../data/repositories/FirestoreTaskRepository';
import { TaskBloc } from '../blocs/TaskBloc';
import { AuthBloc, AuthState } from '../blocs/AuthBloc';
import { TaskListScreen } from '../screens/TaskListScreen';
import { TaskEditorScreen } from '../screens/TaskEditorScreen';
import { palette } from '../theme/theme';

type TaskStackParams = {
  TaskList: undefined;
  TaskEditor: { taskId?: string };
};
const Stack = createNativeStackNavigator<TaskStackParams>();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: palette.forest,
    background: palette.canvas,
    card: palette.surface,
    text: palette.ink,
    border: palette.line,
  },
};

interface Props { user: AuthUser; authBloc: AuthBloc; authState: AuthState; }

export function TaskWorkspace({ user, authBloc, authState }: Props) {
  const bloc = useMemo(() => new TaskBloc(new TaskUseCases(new FirestoreTaskRepository(user.id))), [user.id]);
  const state = useSyncExternalStore(bloc.subscribe, bloc.getSnapshot);
  useEffect(() => bloc.connect(), [bloc]);

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }}>
        <Stack.Screen name="TaskList">
          {({ navigation }) => (
            <TaskListScreen
              bloc={bloc}
              state={state}
              email={user.email}
              authBusy={authState.busy}
              authError={authState.error}
              onSignOut={() => authBloc.dispatch({ type: 'LOGOUT' })}
              onDismissAuthError={() => authBloc.dispatch({ type: 'CLEAR_ERROR' })}
              onCreate={() => {
                void bloc.dispatch({ type: 'CLEAR_ERROR' });
                navigation.navigate('TaskEditor', {});
              }}
              onEdit={taskId => navigation.navigate('TaskEditor', { taskId })}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="TaskEditor">
          {({ route, navigation }) => (
            <TaskEditorScreen
              key={route.params.taskId ?? 'new'}
              bloc={bloc}
              state={state}
              editing={!!route.params.taskId}
              task={state.tasks.find(task => task.id === route.params.taskId)}
              onDone={() => navigation.goBack()}
              onCancel={() => {
                void bloc.dispatch({ type: 'CLEAR_ERROR' });
                navigation.goBack();
              }}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
