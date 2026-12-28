import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { messageOf, api } from '../lib/api';
import { isCustomServer, parseServer, serverUrl, setServer } from '../lib/server';
import { store } from '../lib/storage';
import { Button, Card, ErrorBox, Input, Notice, Screen, T } from '../components/ui';

/** Pour une école qui a son propre serveur sur place, ou pour les essais. */
export default function Server() {
  const router = useRouter();
  const [text, setText] = useState(serverUrl());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (url: string | null) => {
    const old = isCustomServer() ? serverUrl() : null;
    setBusy(true); setError(null);
    try {
      await setServer(url);
      await api.get('/api/public/schools');
      // Les données enregistrées viennent de l'ancien serveur : elles ne correspondent plus.
      await store.clear('cache:', 'outbox:', 'draft:', 'svg:');
      router.back();
    } catch (e) {
      await setServer(old);
      setError(messageOf(e));
    } finally { setBusy(false); }
  };
  const submit = () => {
    const url = parseServer(text);
    if (url) save(url); else setError("Cette adresse n'est pas valable. Exemple : 192.168.1.20:8080");
  };
  return (
    <Screen title="Adresse du serveur">
      <Notice>Ne changez cette adresse que si votre établissement vous l'a demandé, par exemple pour utiliser son serveur sur place.</Notice>
      <Card>
        <Input label="Adresse" returnKeyType="go" onSubmitEditing={() => { if (!busy) submit(); }} value={text} onChangeText={setText} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        <T v="tiny" style={{ marginVertical: 10 }}>L'adresse est vérifiée avant d'être enregistrée.</T>
        {error && <ErrorBox message={error} />}
        <Button label="Vérifier et enregistrer" icon={Check} busy={busy} onPress={submit} style={{ marginTop: 12 }} />
        {isCustomServer() && <Button label="Revenir à l'adresse normale" kind="outline" disabled={busy} onPress={() => save(null)} style={{ marginTop: 10 }} />}
      </Card>
    </Screen>
  );
}
