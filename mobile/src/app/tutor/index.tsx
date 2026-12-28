import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Bot, Sparkles, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ask, Button, Card, Empty, ErrorBox, Item, Notice, Screen, T } from '../../components/ui';
import { api, messageOf } from '../../lib/api';
import { useApi } from '../../lib/cache';
import { timeAgo } from '../../lib/format';
import type { Conversation } from '../../lib/types';
import { C } from '../../theme';
import { ChatInput } from '../../views/ChatInput';

const IDEAS = ["Peux-tu m'expliquer les fractions simplement ?", 'Comment bien réviser pour un contrôle ?', "Aide-moi à comprendre la règle de l'accord du participe passé."];

export default function TutorHome() {
  const { lessonId, exerciseId } = useLocalSearchParams<{ lessonId?: string; exerciseId?: string }>();
  const router = useRouter();
  const list = useApi<Conversation[]>('/api/tutor/conversations');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async (message: string) => {
    setBusy(true); setError(null);
    try {
      const c = await api.post<Conversation>('/api/tutor/conversations', {
        message, lessonId: lessonId ? Number(lessonId) : undefined, exerciseId: exerciseId ? Number(exerciseId) : undefined,
      }, 90_000);
      router.replace(`/tutor/${c.id}` as Href);
      return true;
    } catch (e) { setError(messageOf(e)); return false; } finally { setBusy(false); }
  };
  const remove = async (c: Conversation) => {
    if (!await ask('Supprimer cette conversation ?', c.title, 'Supprimer')) return;
    try { await api.del(`/api/tutor/conversations/${c.id}`); list.setData((list.data ?? []).filter((x) => x.id !== c.id)); } catch (e) { setError(messageOf(e)); }
  };
  const topic = exerciseId ? 'Aide sur un exercice' : lessonId ? 'Question sur une leçon' : null;
  return (
    <Screen title="Tuteur intelligent" onRefresh={list.reload} refreshing={list.refreshing} footer={<View style={{ gap: 10 }}>{error && <ErrorBox message={error} />}{busy && <T v="small">Le tuteur réfléchit…</T>}<ChatInput busy={busy} onSend={send} /></View>}>
      <Card>
        <Empty title={topic ?? "Comment puis-je t'aider ?"} icon={Bot}>Pose ta question : le tuteur t'aide à comprendre, étape par étape.</Empty>
        {!topic && <View style={{ gap: 8 }}>{IDEAS.map((x) => <Button key={x} small kind="outline" icon={Sparkles} label={x} disabled={busy} onPress={() => send(x)} />)}</View>}
      </Card>
      {list.data?.[0] && !list.data[0].aiAvailable && <Notice>Le tuteur IA n'est pas encore activé par l'établissement. Tes questions sont enregistrées.</Notice>}
      {!!list.data?.length && (
        <Card title="Mes conversations">
          {list.data.map((c, i) => <Item key={c.id} first={i === 0} title={c.title} sub={[c.subjectName, timeAgo(c.updatedAt)].filter(Boolean).join(' · ')} to={`/tutor/${c.id}`}
            right={<Pressable onPress={() => remove(c)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Supprimer ${c.title}`}><Trash2 size={18} color={C.muted} /></Pressable>} />)}
        </Card>
      )}
    </Screen>
  );
}
