import { Copy, Link2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { Card, Loader, PageHeader } from '../../components/ui';
import { resetFinanceSettings } from '../../utils/useCurrency';
import { SchoolForm } from '../platform/PlatformSchools';

/** Informations de l'établissement, modifiables par son administrateur. */
export default function SchoolSettings() {
  const { school, setSchool } = useAuth();
  const [copied, setCopied] = useState(false);
  if (!school) return <Loader />;

  const link = `${window.location.origin}/inscription/${school.code}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* presse-papiers indisponible */ }
  };

  return (
    <>
      <PageHeader title="Établissement" subtitle="Informations affichées aux familles, devise des frais et adresses des comptes élèves." />
      <div className="grid grid-main-r">
        <Card title="Informations">
          <SchoolForm school={school} url="/api/school" onSaved={(s) => { resetFinanceSettings(); setSchool(s); }} />
        </Card>
        <Card title="Inscription en ligne">
          <p className="small muted">Partagez ce lien (site, réseaux sociaux, SMS) : les familles y déposent leur demande directement pour votre établissement.</p>
          <div className="row mt-2" style={{ gap: 8 }}>
            <Link2 size={16} /><code className="small" style={{ wordBreak: 'break-all' }}>{link}</code>
          </div>
          <button className="btn btn-outline btn-sm mt-2" onClick={copy}><Copy size={15} /> {copied ? 'Lien copié !' : 'Copier le lien'}</button>
          <p className="tiny muted mt-3">Code de l'établissement : <code>{school.code}</code> (non modifiable).</p>
        </Card>
      </div>
    </>
  );
}
