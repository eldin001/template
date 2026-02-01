import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { fonts } from '@/constants/fonts';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useAuth, useTheme } from '@/contexts';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { login } = useAuth();

  const handleLogin = async () => {
    setError('');

    if (!email.trim()) {
      setError('Inserisci la tua email');
      return;
    }

    if (!password.trim()) {
      setError('Inserisci la password');
      return;
    }

    setIsLoading(true);

    await new Promise((resolve) => setTimeout(resolve, 800));

    const result = await login(email, password);

    if (!result.success) {
      setError(result.error);
    }

    setIsLoading(false);
  };

  return (
    <LinearGradient
      colors={['#0037FF', '#000000']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.content, { paddingTop: insets.top + 24 }]}>
          {/* Logo */}
          <Animated.View
            entering={FadeInDown.delay(100).duration(600)}
            style={styles.logoContainer}
          >
            <Image
              source={require('@/assets/images/logo-new-black.svg')}
              style={styles.logo}
              contentFit="contain"
            />
          </Animated.View>

          {/* Titolo */}
          <Animated.View
            entering={FadeInDown.delay(200).duration(600)}
            style={styles.titleContainer}
          >
            <ThemedText style={[styles.title, { color: colors.textPrimary }]}>
              Benvenuto
            </ThemedText>
            <ThemedText style={[styles.subtitle, { color: '#ffffff' }]}>
              Accedi al tuo account corriere
            </ThemedText>
          </Animated.View>

          {/* Form */}
          <Animated.View
            entering={FadeInUp.delay(300).duration(600)}
            style={styles.formContainer}
          >
            {/* Email */}
            <View style={styles.inputContainer}>
              <ThemedText style={[styles.label, { color: '#ffffff' }]}>
                Email
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  styles.glassInput,
                  error && !email && { borderColor: colors.error },
                ]}
                placeholder="corriere@mbe.it"
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {/* Password */}
            <View style={styles.inputContainer}>
              <ThemedText style={[styles.label, { color: '#ffffff' }]}>
                Password
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  styles.glassInput,
                  error && !password && { borderColor: colors.error },
                ]}
                placeholder="••••••••"
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>

            {/* Errore */}
            {error ? (
              <View style={[styles.errorContainer, { backgroundColor: colors.error + '15' }]}>
                <ThemedText style={[styles.errorText, { color: colors.error }]}>
                  {error}
                </ThemedText>
              </View>
            ) : null}

            {/* Bottone Login */}
            <Pressable
              style={[
                styles.loginButton,
                { backgroundColor: colors.primary },
                isLoading && styles.loginButtonDisabled,
              ]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <ThemedText style={styles.loginButtonText}>Accedi</ThemedText>
              )}
            </Pressable>

            {/* Link password dimenticata */}
            <Pressable style={styles.forgotPassword}>
              <ThemedText style={[styles.forgotPasswordText, { color: colors.primary }]}>
                Password dimenticata?
              </ThemedText>
            </Pressable>
          </Animated.View>

          {/* Footer */}
          <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
            <ThemedText style={[styles.footerText, { color: colors.textTertiary }]}>
              © 2024 Mail Boxes Etc. - Tutti i diritti riservati
            </ThemedText>
          </View>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 8,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logo: {
    width: 280,
    height: 70,
  },
  titleContainer: {
    marginTop: 8,
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 40,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
  },
  formContainer: {
    gap: 20,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    height: 56,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 1,
    fontFamily: fonts.regular,
  },
  glassInput: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.15)',
    color: '#fff',
  },
  errorContainer: {
    padding: 12,
    borderRadius: 12,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  loginButton: {
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '600',
  },
  forgotPassword: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  forgotPasswordText: {
    fontSize: 15,
    fontWeight: '500',
  },
  footer: {
    marginTop: 'auto',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
  },
});
