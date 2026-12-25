/**
 * HomeScreen — the animated splash, then AURA: status, push-to-talk and chat.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AuraBoot from '../components/AuraBoot';
import AuraCore from '../components/AuraCore';
import AuraScene from '../components/AuraScene';
import ChatList from '../components/ChatList';
import LevelBars from '../components/LevelBars';
import TalkButton from '../components/TalkButton';
import { getLayout } from '../boot/layout';
import { statusLabel } from '../boot/timeline';
import { clockLabel, dateLabel, greetingFor } from '../home/greeting';
import { checkBackendHealth } from '../services/api';
import { colors } from '../theme/tokens';
import useVoiceChat from '../voice/useVoiceChat';

export default function HomeScreen() {
  const [status, setStatus] = useState('checking');
  const [opened, setOpened] = useState(false);
  const checking = useRef(false);
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  // The room the idle scene has, measured once it is on screen.
  const [area, setArea] = useState({ width: window.width, height: window.height });
  const layout = useMemo(() => {
    const base = getLayout(area.width, area.height, insets.top);
    // A little lower than in the opening, so the mark sits mid screen above the button.
    // The upright lines run the whole height here, from the edges into the rings.
    return { ...base, cy: base.viewH * 0.53, lineTop: 0, lineBottom: base.viewH, lineGap: 125 };
  }, [area, insets.top]);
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
    // The idle screen is full screen, like the opening; the chat keeps the status bar.
    <View
      style={[styles.home, { paddingBottom: insets.bottom + 16 }, talking && { paddingTop: insets.top }]}
    >
      <StatusBar hidden={!talking} barStyle="light-content" />
      {talking ? (
        <>
          <View style={styles.header}>
            <View style={styles.smallCore}>
              <AuraCore size={66} />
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
        <View
          style={styles.idle}
          onLayout={event => {
            const { width, height } = event.nativeEvent.layout;
            setArea({ width, height });
          }}
        >
          <AuraScene layout={layout} />
          <View style={[styles.over, { top: (layout.compassY + 40) * layout.scale }]}>
            {/* Each on a tight patch of screen colour, so the line passes behind the words. */}
            <Text style={styles.greeting}>{`${greetingFor(now)} · ${dateLabel(now)}`}</Text>
            <Text style={styles.clock}>{clockLabel(now)}</Text>
          </View>
          <View style={[styles.over, { bottom: (layout.viewH - layout.statusY) * layout.scale - 20 }]}>
            {offlineNotice}
          </View>
          {/* Online: a filled green dot. Otherwise a struck-through ring, so it is not colour alone. */}
          <View
            testID="net"
            style={[styles.net, { top: Math.max(16, insets.top) }]}
            accessible
            accessibilityRole="image"
            accessibilityLabel={statusLabel(status)}
          >
            <View style={[styles.netRing, status === 'ok' && styles.netOk, offline && styles.netOff]}>
              {status === 'ok' ? (
                <View style={[styles.netDot, styles.dotOk]} />
              ) : (
                <View style={[styles.netSlash, offline && styles.dotOff]} />
              )}
            </View>
          </View>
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

// The opening's labels are monospace; the home readouts match them.
const mono = { fontFamily: 'monospace' };
const behind = { paddingHorizontal: 8, backgroundColor: colors.bg };

const styles = StyleSheet.create({
  home: { flex: 1, alignItems: 'center', backgroundColor: colors.bg },
  idle: { flex: 1, alignSelf: 'stretch' },
  over: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  net: { position: 'absolute', right: 16 },
  netRing: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.dim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  netOk: { borderColor: colors.green },
  netOff: { borderColor: colors.coral },
  netDot: { width: 10, height: 10, borderRadius: 5 },
  netSlash: { width: 18, height: 2, backgroundColor: colors.dim, transform: [{ rotate: '-45deg' }] },
  header: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.edge,
  },
  smallCore: { marginRight: 14 },
  headerTitle: { color: colors.ink, fontSize: 22, letterSpacing: 3, marginBottom: 4 },
  notice: { alignItems: 'center', paddingHorizontal: 24, marginTop: 8 },
  hint: { color: colors.dim, fontSize: 15, marginBottom: 10, paddingHorizontal: 24, textAlign: 'center' },
  greeting: { ...mono, color: colors.sky, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', ...behind },
  clock: { ...mono, color: colors.ink, fontSize: 40, marginTop: 4, ...behind },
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
