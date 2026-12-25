/**
 * HomeScreen — the animated splash, then AURA and its backend status.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AuraBoot from '../components/AuraBoot';
import AuraCore from '../components/AuraCore';
import { statusLabel } from '../boot/timeline';
import { clockLabel, greetingFor } from '../home/greeting';
import { checkBackendHealth } from '../services/api';
import { colors } from '../theme/tokens';

export default function HomeScreen() {
  const [status, setStatus] = useState('checking');
  const [opened, setOpened] = useState(false);
  const checking = useRef(false);
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(timer);
  }, []);

  const check = useCallback(() => {
    if (checking.current) return;
    checking.current = true;
    checkBackendHealth()
      .then(() => setStatus('ok'))
      .catch(() => setStatus('error'))
      .finally(() => {
        checking.current = false;
      });
  }, []);

  useEffect(check, [check]);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(statusLabel(status));
  }, [status]);

  const retry = () => {
    if (checking.current) return;
    setStatus('retrying');
    check();
  };

  const offline = status === 'error' || status === 'retrying';

  if (!opened) {
    return <AuraBoot status={status} topInset={insets.top} onFinished={() => setOpened(true)} />;
  }

  return (
    <View style={[styles.home, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="light-content" />
      <Text style={styles.greeting}>{greetingFor(now)}</Text>
      <Text style={styles.clock}>{clockLabel(now)}</Text>
      <AuraCore />
      <Text style={styles.title} accessibilityRole="header">
        AURA
      </Text>
      <View style={styles.statusRow}>
        <View style={[styles.dot, status === 'ok' && styles.dotOk, offline && styles.dotOff]} />
        <Text style={styles.status}>{statusLabel(status)}</Text>
      </View>
      {offline && (
        <>
          <Text style={styles.error}>
            Could not reach backend. Check API_BASE_URL in src/services/api.js
          </Text>
          <Pressable style={styles.retry} onPress={retry} accessibilityRole="button">
            <Text style={styles.retryText}>{status === 'retrying' ? 'Checking…' : 'Retry'}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  home: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: colors.bg,
  },
  greeting: { color: colors.sky, fontSize: 18, marginBottom: 4 },
  clock: { color: colors.ink, fontSize: 34, fontWeight: '300', marginBottom: 32 },
  title: { color: colors.ink, fontSize: 40, letterSpacing: 4, marginTop: 24, marginBottom: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8, backgroundColor: colors.dim },
  dotOk: { backgroundColor: colors.green },
  dotOff: { backgroundColor: colors.coral },
  status: { color: colors.ink, fontSize: 17 },
  error: { color: colors.coral, fontSize: 14, textAlign: 'center', marginBottom: 12 },
  retry: {
    minHeight: 48,
    minWidth: 120,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.blue,
  },
  retryText: { color: colors.ink, fontSize: 16 },
});
