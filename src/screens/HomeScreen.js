/**
 * HomeScreen — the AURA scene, with the backend health check.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AuraBoot from '../components/AuraBoot';
import { statusLabel } from '../boot/timeline';
import { checkBackendHealth } from '../services/api';
import { colors } from '../theme/tokens';

export default function HomeScreen() {
  const [status, setStatus] = useState('checking');
  const [opened, setOpened] = useState(false);
  const checking = useRef(false);
  const insets = useSafeAreaInsets();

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

  return (
    <View style={styles.fill}>
      <AuraBoot status={status} topInset={insets.top} onFinished={() => setOpened(true)} />
      {opened && offline && (
        <View style={[styles.offline, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.status}>{statusLabel(status)}</Text>
          <Text style={styles.error}>
            Could not reach backend. Check API_BASE_URL in src/services/api.js
          </Text>
          <Pressable style={styles.retry} onPress={retry} accessibilityRole="button">
            <Text style={styles.retryText}>{status === 'retrying' ? 'Checking…' : 'Retry'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  offline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: colors.bg,
  },
  status: { color: colors.ink, fontSize: 17, marginBottom: 8 },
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
