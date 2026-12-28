import { Bell, Bot, CalendarDays, CircleQuestionMark, LogOut, TrendingUp, UserRound, Wallet, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { TabPage } from '../../components/TabPage';
import { ask, Avatar, Button, Card, IconTile, Item, Row, T } from '../../components/ui';
import { useAuth, useUser } from '../../lib/auth';
import { useApi } from '../../lib/cache';
import { roleLabel } from '../../lib/format';
import { flush, pending } from '../../lib/outbox';
import { classOf } from '../../lib/search';
import type { School } from '../../lib/types';
import type { Tone } from '../../theme';

const LINKS: [string, string, string, LucideIcon, Tone, boolean][] = [
  ['/progress', 'Ma progression', 'Cours suivis, temps d\'étude, résultats', TrendingUp, 'success', true],
  ['/tutor', 'Tuteur IA', 'Pose tes questions sur tes leçons', Bot, 'cyan', true],
  ['/school-life', 'Vie scolaire', 'Emploi du temps, absences et retards', CalendarDays, 'info', true],
  ['/fees', 'Scolarité', 'Frais, échéances, paiements et reçus', Wallet, 'warning', true],
  ['/notifications', 'Notifications', 'Toutes les annonces', Bell, 'info', false],
  ['/help', 'Aide', 'Questions fréquentes', CircleQuestionMark, 'cyan', false],
  ['/profile', 'Profil', 'Informations et mot de passe', UserRound, 'neutral', false],
];

export default function More() {
  const { logout } = useAuth();
  const user = useUser();
  const school = useApi<School>('/api/school');
  const leave = async () => {
    await flush(user.id);
    const waiting = (await pending(user.id)).length;
    if (await ask('Se déconnecter ?', waiting
      ? `${waiting} leçon(s) terminée(s) sans Internet ne sont pas encore envoyées : elles seront perdues.`
      : 'Les cours enregistrés pour ce compte seront effacés du téléphone.', 'Se déconnecter')) await logout();
  };
  return (
    <TabPage title="Plus">
      <Card>
        <Row>
          <Avatar first={user.firstName} last={user.lastName} size={54} />
          <View style={{ flex: 1 }}>
            <T v="section">{user.firstName} {user.lastName}</T>
            <T v="small">{[roleLabel[user.role], user.schoolClassName ?? classOf(user)].filter(Boolean).join(' · ')}</T>
            {school.data && <T v="tiny">{school.data.name}</T>}
          </View>
        </Row>
      </Card>
      <Card style={{ paddingVertical: 6 }}>
        {LINKS.filter((l) => !l[5] || user.role === 'STUDENT').map(([to, title, sub, icon, tone], i) => <Item key={to} first={i === 0} to={to} title={title} sub={sub} left={<IconTile icon={icon} tone={tone} />} />)}
      </Card>
      <Button label="Se déconnecter" kind="danger" icon={LogOut} onPress={leave} />
    </TabPage>
  );
}
