import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { Markdown } from '../../components/Markdown';
import { ErrorBox, Loader, Notice, Screen, T } from '../../components/ui';
import { api, messageOf } from '../../lib/api';
import { useApi } from '../../lib/cache';
import type { Conversation, TutorMessage } from '../../lib/types';
import { C } from '../../theme';
import { ChatInput } from '../../views/ChatInput';

export default function TutorChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conv = useApi<Conversation>(`/api/tutor/conversations/${id}`);
  const [waiting, setWaiting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<ScrollViewInstance>(null);
  const send = async (message: string) => {
    if (!conv.data) return false;
    setWaiting(message); setError(null);
    try {
      const reply = await api.post<TutorMessage>(`/api/tutor/conversations/${id}/messages`, { message }, 90_000);
      conv.setData({ ...conv.data, messages: [...(conv.data.messages ?? []), { id: -Date.now(), role: 'USER', content: message, createdAt: new Date().toISOString() }, reply] });
      return true;
    } catch (e) { setError(messageOf(e)); return false; } finally { setWaiting(null); }
  };
  const bubble = (key: string | number, mine: boolean, text: string) => (
    <View key={key} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '88%', backgroundColor: mine ? C.primary : C.panel, borderWidth: mine ? 0 : 1, borderColor: C.border, borderRadius: 18, borderBottomRightRadius: mine ? 5 : 18, borderBottomLeftRadius: mine ? 18 : 5, paddingHorizontal: 15, paddingVertical: 11 }}>
      {mine ? <T color="#fff">{text}</T> : <Markdown size={15}>{text}</Markdown>}
    </View>
  );
  return (
    <Screen title={conv.data?.title ?? 'Tuteur intelligent'} scroll={false} footer={<View style={{ gap: 10 }}>{error && <ErrorBox message={error} />}<ChatInput busy={waiting !== null} onSend={send} /></View>}>
      {conv.error ? <View style={{ padding: 16 }}><ErrorBox message={conv.error} onRetry={conv.reload} /></View> : !conv.data ? <Loader /> : (
        <ScrollView ref={list} contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled" onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}>
          {!conv.data.aiAvailable && <Notice>Le tuteur IA n'est pas encore activé par l'établissement. Tes questions sont enregistrées.</Notice>}
          {conv.data.messages?.map((m, i) => bubble(`${m.id}-${i}`, m.role === 'USER', m.content))}
          {waiting !== null && bubble('w', true, waiting)}
          {waiting !== null && <T v="small">Le tuteur réfléchit…</T>}
        </ScrollView>
      )}
    </Screen>
  );
}
