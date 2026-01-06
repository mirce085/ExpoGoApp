import { useSignUp, useSSO } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useWarmUpBrowser } from '@/hooks/use-warm-up-browser';

export default function RegisterScreen() {
  useWarmUpBrowser();
  const { startSSOFlow } = useSSO();
  const { signUp, isLoaded, setActive } = useSignUp();
  const scheme = useColorScheme() ?? 'light';
  const styles = useMemo(() => createStyles(scheme), [scheme]);
  const { t } = useTranslation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsEmailCode, setNeedsEmailCode] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');

  const onGooglePress = useCallback(async () => {
    try {
      const { createdSessionId, setActive: setActiveSession } = await startSSOFlow({
        strategy: 'oauth_google',
      });
      if (createdSessionId) {
        await setActiveSession?.({ session: createdSessionId });
        router.replace('/(tabs)');
      }
    } catch (err) {
      console.warn('Google SSO failed', err);
    }
  }, [startSSOFlow]);

  const onCredentialsPress = useCallback(async () => {
    if (!signUp || !isLoaded) return;
    if (!email.trim() || !password) {
      setError(t('auth.register.errors.missingFields'));
      return;
    }
    setNeedsEmailCode(false);
    setVerificationCode('');
    setLoading(true);
    setError(null);

    const payload: Record<string, string> = {
      emailAddress: email.trim(),
      password,
    };

    try {
      const result = await signUp.create(payload);
      if (result.status === 'complete') {
        await setActive?.({ session: result.createdSessionId });
        router.replace('/(tabs)');
        return;
      }

      if (payload.emailAddress) {
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setNeedsEmailCode(true);
        return;
      }

      setError(t('auth.register.errors.additionalVerification'));
    } catch (err: any) {
      const message = err?.errors?.[0]?.message ?? t('auth.register.errors.unableSignUp');
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [email, password, isLoaded, setActive, signUp, t]);

  const onVerifyCodePress = useCallback(async () => {
    if (!signUp || !isLoaded) return;
    setLoading(true);
    setError(null);
    try {
      const result = await signUp.attemptEmailAddressVerification({
        code: verificationCode.trim(),
      });
      if (result.status === 'complete') {
        await setActive?.({ session: result.createdSessionId });
        router.replace('/(tabs)');
      } else {
        setError(t('auth.register.errors.invalidCode'));
      }
    } catch (err: any) {
      const message = err?.errors?.[0]?.message ?? t('auth.register.errors.unableVerify');
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [verificationCode, isLoaded, setActive, signUp, t]);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>{t('auth.register.title')}</Text>
      <Text style={styles.subtitle}>{t('auth.register.subtitle')}</Text>

      <Pressable onPress={onGooglePress} style={styles.googleButton}>
        <Text style={styles.googleButtonText}>{t('auth.register.googleButton')}</Text>
      </Pressable>

      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>{t('common.or')}</Text>
        <View style={styles.divider} />
      </View>

      {!needsEmailCode ? (
        <>
          <Text style={styles.label}>{t('auth.register.emailLabel')}</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder={t('auth.register.emailPlaceholder')}
            placeholderTextColor={styles.placeholder.color}
            style={styles.input}
          />
          <Text style={styles.label}>{t('auth.register.passwordLabel')}</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder={t('auth.register.passwordPlaceholder')}
            placeholderTextColor={styles.placeholder.color}
            style={styles.input}
          />
        </>
      ) : (
        <>
          <Text style={styles.subtitle}>{t('auth.register.codeSubtitle')}</Text>
          <Text style={styles.label}>{t('auth.register.codeLabel')}</Text>
          <TextInput
            value={verificationCode}
            onChangeText={setVerificationCode}
            keyboardType="number-pad"
            placeholder={t('auth.register.codePlaceholder')}
            placeholderTextColor={styles.placeholder.color}
            style={styles.input}
          />
        </>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable
        onPress={needsEmailCode ? onVerifyCodePress : onCredentialsPress}
        style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
        disabled={loading}
      >
        <Text style={styles.primaryButtonText}>
          {loading
            ? t('auth.register.primaryWorking')
            : needsEmailCode
              ? t('auth.register.primaryVerify')
              : t('auth.register.primarySignUp')}
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}

function createStyles(theme: 'light' | 'dark') {
  const palette = theme === 'dark'
    ? {
        bg: '#0B1220',
        card: '#0F172A',
        text: '#E5E7EB',
        sub: '#94A3B8',
        accent: '#7BB6FF',
        border: '#1F2937',
        placeholder: '#64748B',
      }
    : {
        bg: '#E8EEF9',
        card: '#FFFFFF',
        text: '#11181C',
        sub: '#5B6270',
        accent: '#1D3E75',
        border: '#E5E7EB',
        placeholder: '#9CA3AF',
      };

  return StyleSheet.create({
    container: {
      flex: 1,
      padding: 20,
      gap: 12,
      backgroundColor: palette.bg,
    },
    title: { fontSize: 28, fontWeight: '700', color: palette.text },
    subtitle: { fontSize: 14, color: palette.sub },
    googleButton: {
      marginTop: 8,
      borderRadius: 12,
      paddingVertical: 12,
      backgroundColor: palette.text,
      alignItems: 'center',
    },
    googleButtonText: { color: palette.bg, fontWeight: '700' },
    dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 10 },
    divider: { flex: 1, height: 1, backgroundColor: palette.border },
    dividerText: { color: palette.sub, fontWeight: '700', fontSize: 12 },
    label: { fontSize: 12, color: palette.sub, marginTop: 4, marginBottom: 6 },
    input: {
      backgroundColor: palette.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: palette.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: palette.text,
    },
    placeholder: { color: palette.placeholder },
    primaryButton: {
      marginTop: 8,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
      backgroundColor: palette.accent,
    },
    primaryButtonDisabled: {
      opacity: 0.7,
    },
    primaryButtonText: { color: '#fff', fontWeight: '700' },
    error: { color: '#FCA5A5', fontWeight: '600', marginTop: 6 },
  });
}
