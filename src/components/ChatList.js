/**
 * The conversation: the user on the right, AURA on the left, errors outlined.
 */
import React, { useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/tokens';
import TypingDots from './TypingDots';

export default function ChatList({ messages, speaking, pending }) {
  const scroll = useRef(null);
  const lastReply = [...messages].reverse().find(message => message.role === 'aura');

  const heard = messages[messages.length - 1]?.role === 'user';

  return (
    <ScrollView
      ref={scroll}
      style={styles.list}
      contentContainerStyle={styles.content}
      onContentSizeChange={() => scroll.current?.scrollToEnd?.({ animated: false })}
    >
      {messages.map(message => (
        <View key={message.id} style={[styles.bubble, styles[message.role]]}>
          <Text style={[styles.text, message.role === 'error' && styles.errorText]}>
            {message.text}
          </Text>
          {speaking && message === lastReply && <Text style={styles.speaking}>Speaking…</Text>}
        </View>
      ))}
      {pending && <TypingDots label={heard ? 'Thinking' : 'Turning your voice into text'} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, alignSelf: 'stretch' },
  content: { flexGrow: 1, justifyContent: 'flex-end', padding: 16 },
  bubble: { maxWidth: '85%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, marginTop: 10 },
  user: { alignSelf: 'flex-end', backgroundColor: colors.blue },
  aura: { alignSelf: 'flex-start', backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.edge },
  error: { alignSelf: 'flex-start', borderWidth: 1, borderColor: colors.red },
  text: { color: colors.ink, fontSize: 16, lineHeight: 24 },
  errorText: { color: colors.coral },
  speaking: { color: colors.sky, fontSize: 13, marginTop: 6 },
});
