/**
 * HomeScreen — the animated splash, then AURA: status, push-to-talk and chat.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AuraBoot from '../components/AuraBoot';
import AuraCore from '../components/AuraCore';
import ChatList from '../components/ChatList';
import LevelBars from '../components/LevelBars';
import TalkButton from '../components/TalkButton';
import { statusLabel } from '../boot/timeline';
import { clockLabel, greetingFor } from '../home/greeting';
import { checkBackendHealth } from '../services/api';
import { colors } from '../theme/tokens';
import useVoiceChat from '../voice/useVoiceChat';

export default function HomeScreen() {
  const [status, setStatus] = useState('checking');
  const [opened, setOpened] = useState(false);
  const checking = useRef(false);
  const insets = useSafeAreaInsets();
  const voice = useVoiceChat();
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

  const talking = voice.recording || voice.waiting || voice.messages.length > 0;

  const statusRow = (
    <View style={styles.statusRow}>
      <View style={[styles.dot, status === 'ok' && styles.dotOk, offline && styles.dotOff]} />
      <Text style={styles.status}>{statusLabel(status)}</Text>
    </View>
  );

  const offlineNotice = offline && (
    <View style={styles.notice}>
      <Text style={styles.error}>
        Could not reach backend. Check API_BASE_URL in src/services/api.js
      </Text>
      <Pressable testID="retry" style={styles.retry} onPress={retry} accessibilityRole="button">
        <Text style={styles.retryText}>{status === 'retrying' ? 'Checking…' : 'Retry'}</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={[styles.home, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      <StatusBar barStyle="light-content" />
      {talking ? (
        <>
          <View style={styles.header}>
            <View style={styles.smallCore}>
              <View style={styles.shrink}>
                <AuraCore />
              </View>
            </View>
            <View>
              <Text style={styles.headerTitle} accessibilityRole="header">
                AURA
              </Text>
              {statusRow}
            </View>
          </View>
          {offlineNotice}
          <ChatList
            messages={voice.messages}
            speaking={voice.speaking}
            pending={voice.pending}
          />
          {voice.recording && <LevelBars levels={voice.levels} />}
        </>
      ) : (
        <View style={styles.idle}>
          <Text style={styles.greeting}>{greetingFor(now)}</Text>
          <Text style={styles.clock}>{clockLabel(now)}</Text>
          <AuraCore />
          <Text style={styles.title} accessibilityRole="header">
            AURA
          </Text>
          {statusRow}
          {offlineNotice}
        </View>
      )}
      {voice.hint !== '' && (
        <Text style={styles.hint} accessibilityLiveRegion="polite">
          {voice.hint}
        </Text>
      )}
      <TalkButton
        recording={voice.recording}
        waiting={voice.waiting}
        onPressIn={voice.pressIn}
        onPressOut={voice.pressOut}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  home: { flex: 1, alignItems: 'center', backgroundColor: colors.bg },
  idle: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  header: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.edge,
  },
  // The 220 point core drawn at 30 percent.
  smallCore: { width: 66, height: 66, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  shrink: { width: 220, height: 220, transform: [{ scale: 0.3 }] },
  headerTitle: { color: colors.ink, fontSize: 22, letterSpacing: 3, marginBottom: 4 },
  notice: { alignItems: 'center', paddingHorizontal: 24, marginTop: 8 },
  hint: { color: colors.dim, fontSize: 15, marginBottom: 10, paddingHorizontal: 24, textAlign: 'center' },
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
