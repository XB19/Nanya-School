import { UserPlus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { api, HttpError, messageOf } from '../lib/api';
import { useAuth } from '../lib/auth';
import { inputToIso, maskDate } from '../lib/format';
import { seriesOf } from '../lib/series';
import type { Level, PublicSchool } from '../lib/types';
import { Button, Chips, ErrorBox, Input, Notice, PageTitle, Screen, Select } from '../components/ui';

export default function Register() {
  const { register } = useAuth();
  const [levels, setLevels] = useState<Level[]>([]);
  const [schools, setSchools] = useState<PublicSchool[]>([]);
  const [f, setF] = useState({ role: 'STUDENT', schoolCode: '', firstName: '', lastName: '', email: '', password: '', phone: '', levelId: '', series: '', birth: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => {
    setError(null);
    Promise.all([api.get<PublicSchool[]>('/api/public/schools'), api.get<Level[]>('/api/levels')])
      .then(([sc, lv]) => { setSchools(sc); setLevels(lv); if (sc.length === 1) setF((x) => ({ ...x, schoolCode: sc[0].code })); })
      .catch((e) => setError(messageOf(e)));
  };
  useEffect(load, []);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const student = f.role === 'STUDENT';
  const series = seriesOf(levels, f.levelId);

  const enter = () => { if (!busy) submit(); };
  const submit = async () => {
    const found: Record<string, string> = {};
    if (!f.schoolCode) found.schoolCode = 'Choisissez un établissement';
    if (!f.firstName.trim()) found.firstName = 'Prénom obligatoire';
    if (!f.lastName.trim()) found.lastName = 'Nom obligatoire';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) found.email = 'Email non valable';
    if (f.password.length < 6) found.password = '6 caractères au minimum';
    if (student && !f.levelId) found.levelId = 'Choisissez une classe';
    if (student && series.length > 0 && !f.series) found.series = 'Choisissez une série';
    if (student && f.birth && !inputToIso(f.birth)) found.birthDate = 'Date non valable (jj/mm/aaaa)';
    setErrors(found);
    if (Object.keys(found).length) { setError('Vérifiez les champs en rouge.'); return; }
    setBusy(true); setError(null);
    try {
      await register({
        firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim(), password: f.password, phone: f.phone.trim() || undefined,
        role: f.role, schoolCode: f.schoolCode,
        birthDate: (student && inputToIso(f.birth)) || undefined, levelId: student ? Number(f.levelId) : undefined, series: (student && f.series) || undefined,
      });
    } catch (e) {
      if (e instanceof HttpError && e.fieldErrors) setErrors(e.fieldErrors);
      setError(messageOf(e)); setBusy(false);
    }
  };
  return (
    <Screen title="Créer un compte" footer={<>{error && <ErrorBox message={error} />}<Button label="Créer mon compte" icon={UserPlus} busy={busy} onPress={submit} style={{ marginTop: error ? 10 : 0 }} /></>}>
      <PageTitle title="Bienvenue" subtitle="Rejoignez NANYA SCHOOL en quelques secondes." />
      <Chips value={f.role} onChange={set('role')} options={[{ value: 'STUDENT', label: 'Je suis élève' }, { value: 'PARENT', label: 'Je suis parent' }]} />
      {schools.length === 0 && error && <Button label="Recharger la liste des écoles" kind="outline" small onPress={load} />}
      <Select label="Établissement" value={f.schoolCode} onChange={set('schoolCode')} error={errors.schoolCode} options={schools.map((x) => ({ value: x.code, label: x.city ? `${x.name} (${x.city})` : x.name }))} />
      <Input onSubmitEditing={enter} returnKeyType="go" label="Prénom" value={f.firstName} onChangeText={set('firstName')} error={errors.firstName} autoComplete="given-name" />
      <Input onSubmitEditing={enter} returnKeyType="go" label="Nom" value={f.lastName} onChangeText={set('lastName')} error={errors.lastName} autoComplete="family-name" />
      <Input onSubmitEditing={enter} returnKeyType="go" label="Email" value={f.email} onChangeText={set('email')} error={errors.email} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />
      <Input onSubmitEditing={enter} returnKeyType="go" label="Mot de passe (6 caractères min.)" value={f.password} onChangeText={set('password')} error={errors.password} secureTextEntry autoCapitalize="none" autoComplete="new-password" />
      <Input onSubmitEditing={enter} returnKeyType="go" label="Téléphone (facultatif)" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      {student ? (
        <>
          <Select label="Classe" value={f.levelId} onChange={(v) => setF((x) => ({ ...x, levelId: v, series: '' }))} error={errors.levelId} options={levels.map((l) => ({ value: String(l.id), label: l.name }))} />
          {series.length > 0 && <Select label="Série" value={f.series} onChange={set('series')} error={errors.series} options={series.map((x) => ({ value: x, label: x }))} />}
          <Input onSubmitEditing={enter} returnKeyType="go" label="Date de naissance (jj/mm/aaaa, facultatif)" value={f.birth} onChangeText={(v) => set('birth')(maskDate(v))} keyboardType="number-pad" error={errors.birthDate} />
        </>
      ) : <Notice>Après l'inscription, l'établissement rattachera votre compte à celui de vos enfants.</Notice>}
    </Screen>
  );
}
