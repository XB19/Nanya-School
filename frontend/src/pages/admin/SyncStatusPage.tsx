import { AlertTriangle, CheckCircle2, CloudOff, RefreshCw, Server, UploadCloud } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { api } from '../../api/client';
import type { SyncStatus } from '../../api/types';
import { Badge, Card, Empty, ErrorBox, Loader, PageHeader, StatCard } from '../../components/ui';
import { fmtDateTime, timeAgo } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

/**
 * Synchronisation entre la plateforme en ligne et le serveur local de l'école.
 * Sur le serveur local : dernier échange, données en attente d'envoi, bouton « Synchroniser maintenant ».
 * Sur la plateforme : serveurs locaux de l'école et leur dernier contact.
 */
export default function SyncStatusPage() {
  const { data, loading, error, reload, setData } = useFetch(() => api.get<SyncStatus>('/api/sync/status'));
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);

  if (loading && !data) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  const run = async () => {
    setRunning(true); setRunError(null);
    try { setData(await api.post<SyncStatus>('/api/sync/run')); } catch (e) { setRunError(e instanceof Error ? e.message : 'Erreur'); } finally { setRunning(false); }
  };

  const local = data.mode === 'LOCAL';

  return (
    <>
      <PageHeader title="Synchronisation"
        subtitle={local
          ? "Ce site tourne sur le serveur de l'établissement : il fonctionne sans Internet et échange ses données avec la plateforme en ligne dès que la connexion le permet."
          : "Votre école est sur la plateforme en ligne. Si elle dispose d'un serveur local, les deux restent à jour automatiquement."}
        actions={local && (
          <button className="btn btn-primary" disabled={running} onClick={run}>
            <RefreshCw className={running ? 'spin' : ''} /> {running ? 'Synchronisation…' : 'Synchroniser maintenant'}
          </button>
        )} />

      {runError && <div className="mb-2"><ErrorBox message={runError} /></div>}

      {local ? <LocalStatus s={data} /> : <CloudStatus s={data} />}

      <Card title={`Conflits${data.conflictCount ? ` (${data.conflictCount})` : ''}`} className="mt-3">
        {data.conflicts.length === 0 ? (
          <Empty title="Aucun conflit" icon={<CheckCircle2 />}>Toutes les données reçues ont pu être enregistrées.</Empty>
        ) : (
          <>
            <p className="small muted mb-2">
              Une donnée qui ne peut pas être enregistrée (par exemple un email déjà utilisé par un autre compte) est mise de côté ici,
              sans bloquer les autres. Corrigez-la puis modifiez-la à nouveau pour qu'elle soit renvoyée.
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead><tr><th>Date</th><th>Sens</th><th>Détail</th></tr></thead>
                <tbody>
                  {data.conflicts.map((c) => (
                    <tr key={c.id}>
                      <td className="small" style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(c.occurredAt)}</td>
                      <td><Badge tone="warning">{directionLabel(c.direction)}</Badge></td>
                      <td className="small">{c.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <Card title="Comment ça marche ?" className="mt-3">
        <ul className="small muted stack" style={{ paddingLeft: 18, margin: 0 }}>
          <li>Chaque modification faite d'un côté (notes, présences, paiements, comptes…) est envoyée de l'autre côté.</li>
          <li>Si la même donnée a été modifiée des deux côtés pendant une coupure, <strong>la modification la plus récente l'emporte</strong>.</li>
          <li>Les niveaux, les matières et la fiche de l'école se modifient uniquement sur la plateforme en ligne.</li>
          <li>Le paiement en ligne et le récapitulatif financier quotidien sont gérés par la plateforme en ligne.</li>
        </ul>
      </Card>
    </>
  );
}

function LocalStatus({ s }: { s: SyncStatus }) {
  const ok = s.initialized && !s.lastError;
  return (
    <>
      <div className="grid grid-4 mb-3">
        <StatCard icon={<Server />} value={`n° ${s.nodeId}`} label="Serveur local" />
        <StatCard icon={ok ? <CheckCircle2 /> : <CloudOff />} value={ok ? 'À jour' : s.initialized ? 'Hors ligne' : 'En attente'}
          label="État" tone={ok ? 'green' : 'warning'} />
        <StatCard icon={<RefreshCw />} value={s.lastSuccessAt ? timeAgo(s.lastSuccessAt) : '—'} label="Dernière synchronisation" tone="cyan" />
        <StatCard icon={<UploadCloud />} value={s.pendingChanges} label="Modifications à envoyer" tone={s.pendingChanges ? 'warning' : 'green'} />
      </div>
      {!s.initialized && (
        <div className="alert info mb-2">
          Première synchronisation pas encore faite : le serveur va récupérer les données de l'école depuis la plateforme dès qu'il pourra la joindre.
        </div>
      )}
      {s.lastError && (
        <div className="alert warning mb-2" style={{ display: 'flex', gap: 10 }}>
          <AlertTriangle size={18} style={{ flex: 'none' }} />
          <div>
            <strong>Dernier essai {s.lastAttemptAt ? timeAgo(s.lastAttemptAt) : ''} :</strong> {s.lastError}
            <div className="tiny mt-1">Vous pouvez continuer à travailler normalement : rien n'est perdu.</div>
          </div>
        </div>
      )}
    </>
  );
}

function CloudStatus({ s }: { s: SyncStatus }) {
  return (
    <Card title="Serveurs locaux de l'école">
      {s.nodes.length === 0 ? (
        <Empty title="Aucun serveur local" icon={<Server />}>
          Votre école fonctionne uniquement en ligne. Pour installer un serveur dans l'établissement (utilisable sans Internet),
          demandez à l'équipe NANYA de le créer.
        </Empty>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <NodeTable nodes={s.nodes} />
        </div>
      )}
    </Card>
  );
}

export function NodeTable({ nodes, actions }: { nodes: SyncStatus['nodes']; actions?: (n: SyncStatus['nodes'][number]) => ReactNode }) {
  return (
    <table className="table">
      <thead><tr><th>Serveur</th><th>Dernier contact</th><th>Statut</th>{actions && <th />}</tr></thead>
      <tbody>
        {nodes.map((n) => (
          <tr key={n.nodeNumber}>
            <td>
              <div className="strong">{n.name}</div>
              <div className="tiny muted">n° {n.nodeNumber} · créé le {fmtDateTime(n.createdAt)}</div>
            </td>
            <td className="small">
              {n.lastSeenAt ? <span title={fmtDateTime(n.lastSeenAt)}>{timeAgo(n.lastSeenAt)}</span> : <span className="muted">Jamais connecté</span>}
            </td>
            <td><Badge tone={!n.active ? 'danger' : isRecent(n.lastSeenAt) ? 'success' : 'neutral'}>
              {!n.active ? 'Désactivé' : isRecent(n.lastSeenAt) ? 'En ligne' : 'Hors ligne'}
            </Badge></td>
            {actions && <td>{actions(n)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Contact dans les 10 dernières minutes. */
const isRecent = (s?: string) => !!s && Date.now() - new Date(s).getTime() < 10 * 60_000;

function directionLabel(d: string) {
  return d.charAt(0).toUpperCase() + d.slice(1);
}
