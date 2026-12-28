import { Send } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, TextInput } from 'react-native';
import { Row, s } from '../components/ui';
import { C } from '../theme';

/** Zone de question au tuteur. Si l'envoi échoue, le texte revient. */
export function ChatInput({ busy, onSend }: { busy: boolean; onSend: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState('');
  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setText('');
    if (!await onSend(t)) setText(t);
  };
  return (
    <Row style={{ alignItems: 'flex-end' }}>
      {/* Entrée envoie la question ; dans le navigateur, Maj + Entrée passe à la ligne. */}
      <TextInput value={text} onChangeText={setText} multiline placeholder="Écris ta question…" placeholderTextColor={C.muted} accessibilityLabel="Ta question"
        returnKeyType="send" submitBehavior="submit" onSubmitEditing={send}
        onKeyPress={Platform.OS === 'web' ? (e) => {
          const k = e.nativeEvent as unknown as { key: string; shiftKey?: boolean; isComposing?: boolean };
          if (k.key === 'Enter' && !k.shiftKey && !k.isComposing) { e.preventDefault(); send(); }
        } : undefined}
        style={[s.input, { flex: 1, maxHeight: 120, paddingTop: 13, paddingBottom: 13 }]} />
      <Pressable onPress={send} disabled={busy || !text.trim()} accessibilityRole="button" accessibilityLabel="Envoyer"
        style={{ width: 50, height: 48, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', opacity: busy || !text.trim() ? 0.5 : 1 }}>
        {busy ? <ActivityIndicator color="#fff" size="small" /> : <Send size={20} color="#fff" />}
      </Pressable>
    </Row>
  );
}
