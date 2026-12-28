import { KeyRound, Save } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, ErrorBox, Input, Notice, Row, Screen, T } from '../components/ui';
import { api, HttpError, messageOf } from '../lib/api';
import { useAuth, useUser } from '../lib/auth';
import { inputToIso, isoToInput, maskDate } from '../lib/format';
import type { User } from '../lib/types';

type Msg = { ok: boolean; text: string } | null;
const Result = ({ msg }: { msg: Msg }) => (!msg ? null : msg.ok ? <Notice tone="success">{msg.text}</Notice> : <ErrorBox message={msg.text} />);

export default function Profile() {
  const { setUser } = useAuth();
  const user = useUser();
  const [f, setF] = useState({ firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? '', birth: isoToInput(user.birthDate) });
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [pwBusy, setPwBusy] = useState(false);
  // Repart de la version du serveur : elle a pu changer sur le site.
  useEffect(() => {
    api.get<User>('/api/users/me').then((u) => { setUser(u); setF({ firstName: u.firstName, lastName: u.lastName, phone: u.phone ?? '', birth: isoToInput(u.birthDate) }); }).catch(() => {});
  }, [setUser]);

  const enterSave = () => { if (f.firstName.trim() && f.lastName.trim() && !busy) save(); };
  const enterPw = () => { if (pw.currentPassword && pw.newPassword.length >= 6 && !pwBusy) change(); };
  const save = async () => {
    if (f.birth && !inputToIso(f.birth)) { setMsg({ ok: false, text: 'Date de naissance non valable (jj/mm/aaaa).' }); return; }
    setBusy(true); setMsg(null);
    try {
      setUser(await api.put<User>('/api/users/me', { firstName: f.firstName.trim(), lastName: f.lastName.trim(), phone: f.phone.trim(), birthDate: f.birth ? inputToIso(f.birth) : user.birthDate }));
      setMsg({ ok: true, text: 'Profil enregistré.' });
    } catch (e) { setMsg({ ok: false, text: messageOf(e) }); } finally { setBusy(false); }
  };
  const change = async () => {
    setPwBusy(true); setPwMsg(null);
    try {
      await api.patch('/api/users/me/password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      setPwMsg({ ok: true, text: 'Mot de passe changé.' });
    } catch (e) {
      setPwMsg({ ok: false, text: e instanceof HttpError && e.fieldErrors ? Object.values(e.fieldErrors).join('\n') : messageOf(e) });
    } finally { setPwBusy(false); }
  };
  return (
    <Screen title="Profil">
      <Card title="Mes informations">
        <View style={{ gap: 14 }}>
          <Row between><T v="small">Email</T><T v="item" style={{ flexShrink: 1 }}>{user.email}</T></Row>
          <Input onSubmitEditing={enterSave} label="Prénom" value={f.firstName} onChangeText={(v) => setF({ ...f, firstName: v })} />
          <Input onSubmitEditing={enterSave} label="Nom" value={f.lastName} onChangeText={(v) => setF({ ...f, lastName: v })} />
          <Input onSubmitEditing={enterSave} label="Téléphone" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} keyboardType="phone-pad" />
          {user.role === 'STUDENT' && <Input onSubmitEditing={enterSave} label="Date de naissance (jj/mm/aaaa)" value={f.birth} onChangeText={(v) => setF({ ...f, birth: maskDate(v) })} keyboardType="number-pad" />}
          <Result msg={msg} />
          <Button label="Enregistrer" icon={Save} busy={busy} disabled={!f.firstName.trim() || !f.lastName.trim()} onPress={save} />
        </View>
      </Card>
      <Card title="Changer le mot de passe">
        <View style={{ gap: 14 }}>
          <Input onSubmitEditing={enterPw} label="Mot de passe actuel" secureTextEntry autoCapitalize="none" value={pw.currentPassword} onChangeText={(v) => setPw({ ...pw, currentPassword: v })} />
          <Input onSubmitEditing={enterPw} label="Nouveau mot de passe (6 caractères min.)" secureTextEntry autoCapitalize="none" value={pw.newPassword} onChangeText={(v) => setPw({ ...pw, newPassword: v })} />
          <Result msg={pwMsg} />
          <Button label="Changer le mot de passe" kind="outline" icon={KeyRound} busy={pwBusy} disabled={!pw.currentPassword || pw.newPassword.length < 6} onPress={change} />
        </View>
      </Card>
    </Screen>
  );
}
