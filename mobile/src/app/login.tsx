import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { Eye, EyeOff, LogIn } from 'lucide-react-native';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { messageOf } from '../lib/api';
import { useAuth } from '../lib/auth';
import { isCustomServer, serverUrl } from '../lib/server';
import { Button, ErrorBox, Input, Link, Notice, T } from '../components/ui';
import { C, F } from '../theme';

export default function Login() {
  const { login, notice } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    if (!email.trim() || !password || busy) return;
    setBusy(true); setError(null);
    try { await login(email, password); } catch (e) { setError(messageOf(e)); setBusy(false); }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.panel }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 + insets.bottom }}>
        <LinearGradient colors={[C.primary700, C.primary, C.sky]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ paddingTop: insets.top + 26, paddingBottom: 34, paddingHorizontal: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Image source={require('../../assets/images/logo.png')} style={{ width: 54, height: 54, borderRadius: 14, backgroundColor: '#fff' }} resizeMode="contain" />
            <View>
              <Text style={{ fontFamily: F.extra, fontSize: 18, color: '#fff' }}>NANYA SCHOOL</Text>
              <Text style={{ fontFamily: F.semi, fontSize: 11, color: '#c9f0dc', letterSpacing: 0.6 }}>NOUS ACCOMPAGNONS</Text>
            </View>
          </View>
          <Text style={{ fontFamily: F.extra, fontSize: 27, lineHeight: 34, color: '#fff' }}>Apprendre un peu chaque jour.</Text>
        </LinearGradient>
        <View style={{ padding: 24, gap: 16 }}>
          <View><T v="title">Se connecter</T><T color={C.muted}>Le même compte que sur le site.</T></View>
          {notice && !error && <Notice tone="warning">{notice}</Notice>}
          {error && <ErrorBox message={error} />}
          <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" placeholder="eleve@ecole.tg" returnKeyType="go" onSubmitEditing={submit} />
          <Input label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry={!show} autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} returnKeyType="go"
            right={<Pressable onPress={() => setShow(!show)} hitSlop={8} style={{ padding: 9 }} accessibilityRole="button" accessibilityLabel={show ? 'Cacher le mot de passe' : 'Voir le mot de passe'}>{show ? <EyeOff size={20} color={C.muted} /> : <Eye size={20} color={C.muted} />}</Pressable>} />
          <Button label="Se connecter" icon={LogIn} busy={busy} disabled={!email.trim() || !password} onPress={submit} />
          <Button label="Créer un compte" kind="outline" onPress={() => router.push('/register' as Href)} />
          <View style={{ alignItems: 'center', gap: 2, marginTop: 6 }}>
            <Link label="Adresse du serveur" onPress={() => router.push('/server' as Href)} />
            {(isCustomServer() || __DEV__) && <T v="tiny">{serverUrl()}</T>}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
