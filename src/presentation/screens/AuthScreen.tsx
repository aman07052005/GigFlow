import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { Button, TextInput, Text, HelperText } from 'react-native-paper';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { AuthBloc, AuthState } from '../blocs/AuthBloc';
import { BrandMark } from '../components/BrandMark';
import { palette } from '../theme/theme';

interface Props { bloc: AuthBloc; state: AuthState; }

export function AuthScreen({ bloc, state }: Props) {
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visiblePassword, setVisiblePassword] = useState(false);
  const [localError, setLocalError] = useState('');

  const submit = () => {
    setLocalError('');
    bloc.dispatch({ type: 'CLEAR_ERROR' });
    if (registering && password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }
    bloc.dispatch({ type: registering ? 'REGISTER' : 'LOGIN', email, password });
  };

  const switchMode = () => {
    setRegistering(current => !current);
    setPassword('');
    setConfirmPassword('');
    setVisiblePassword(false);
    setLocalError('');
    bloc.dispatch({ type: 'CLEAR_ERROR' });
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <BrandMark light />
          <Text style={styles.heroTitle}>{registering ? 'Create your account.' : 'Welcome back.'}</Text>
          <Text style={styles.heroSubtitle}>{registering ? 'Set up your workspace to manage your tasks.' : 'Sign in to organize your tasks and deadlines.'}</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.formTitle}>{registering ? 'Register' : 'Sign in'}</Text>
          <TextInput
            label="Email address"
            mode="outlined"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            disabled={state.busy}
            style={styles.input}
          />
          <TextInput
            label="Password"
            mode="outlined"
            secureTextEntry={!visiblePassword}
            value={password}
            onChangeText={setPassword}
            disabled={state.busy}
            style={styles.input}
            right={<TextInput.Icon
              accessibilityLabel={visiblePassword ? 'Hide password' : 'Show password'}
              icon={({ color, size }) => (
                <Ionicons color={color} size={size} name={visiblePassword ? 'eye-off-outline' : 'eye-outline'} />
              )}
              onPress={() => setVisiblePassword(current => !current)}
            />}
          />
          {registering && <TextInput
            label="Confirm password"
            mode="outlined"
            secureTextEntry={!visiblePassword}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            disabled={state.busy}
            style={styles.input}
          />}
          {!!(localError || state.error) && (
            <View style={styles.errorBox}>
              <HelperText visible type="error">{localError || state.error}</HelperText>
            </View>
          )}
          <Button mode="contained" onPress={submit} loading={state.busy} disabled={state.busy} contentStyle={styles.button} labelStyle={styles.buttonLabel}>
            {registering ? 'Create account' : 'Sign in'}
          </Button>

          <View style={styles.switchRow}>
            <Text style={styles.switchCopy}>{registering ? 'Already have an account?' : 'New to GigFlow?'}</Text>
            <Pressable
              accessibilityRole="button"
              disabled={state.busy}
              onPress={switchMode}
              style={styles.switchButton}
            >
              <Text style={styles.switchText}>{registering ? 'Sign in' : 'Create account'}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.secure}>
          <Ionicons name="lock-closed-outline" size={16} color="#A9C1B2" />
          <Text style={styles.secureText}>Your tasks stay in your account.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.deep },
  content: { flexGrow: 1, padding: 24, justifyContent: 'center', width: '100%', maxWidth: 510, alignSelf: 'center' },
  hero: { paddingHorizontal: 5, paddingTop: 18, paddingBottom: 28, gap: 15 },
  heroTitle: { color: '#FFFFFF', fontSize: 39, lineHeight: 44, fontWeight: '800', letterSpacing: -1.8, marginTop: 10 },
  heroSubtitle: { color: '#C7D9CD', fontSize: 15, lineHeight: 23 },
  form: { backgroundColor: palette.surface, borderRadius: 28, padding: 22, gap: 13 },
  formTitle: { color: palette.ink, fontSize: 24, fontWeight: '800', letterSpacing: -0.5, marginBottom: 3 },
  input: { backgroundColor: palette.surface },
  errorBox: { backgroundColor: palette.dangerSoft, borderRadius: 12 },
  button: { minHeight: 53 },
  buttonLabel: { fontWeight: '700', fontSize: 15 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 6 },
  switchCopy: { color: palette.muted, fontSize: 13 },
  switchButton: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 3 },
  switchText: { fontSize: 13, color: palette.forest, fontWeight: '800' },
  secure: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, marginTop: 22 },
  secureText: { color: '#C7D9CD', fontSize: 12, textAlign: 'center' },
});
