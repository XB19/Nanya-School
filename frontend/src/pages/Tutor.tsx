import { Bot, Info, MessageSquarePlus, Send, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Conversation, TutorMessage } from '../api/types';
import { Card, Empty, ErrorBox, Loader, PageHeader } from '../components/ui';
import { timeAgo } from '../utils/format';
import { useFetch } from '../utils/useFetch';

const SUGGESTIONS = [
  'Peux-tu m\'expliquer les fractions simplement ?',
  'Comment bien réviser pour un contrôle ?',
  'Aide-moi à comprendre la règle de l\'accord du participe passé.',
];

export default function Tutor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const lessonId = params.get('lessonId');
  const exerciseId = params.get('exerciseId');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const list = useFetch(() => api.get<Conversation[]>('/api/tutor/conversations'), []);
  const current = useFetch<Conversation | null>(
    () => (id ? api.get<Conversation>(`/api/tutor/conversations/${id}`) : Promise.resolve(null)), [id]);

  useEffect(() => { const box = endRef.current?.parentElement; box?.scrollTo({ top: box.scrollHeight, behavior: 'smooth' }); }, [current.data?.messages?.length, busy]);

  const send = async (e?: FormEvent, preset?: string) => {
    e?.preventDefault();
    const message = (preset ?? text).trim();
    if (!message || busy) return;
    setBusy(true);
    setSendError(null);
    setText('');
    try {
      if (!id) {
        const conv = await api.post<Conversation>('/api/tutor/conversations', {
          message,
          lessonId: lessonId ? Number(lessonId) : undefined,
          exerciseId: exerciseId ? Number(exerciseId) : undefined,
        });
        await list.reload();
        navigate(`/tutor/${conv.id}`, { replace: true });
      } else {
        const optimistic: TutorMessage = { id: -1, role: 'USER', content: message, createdAt: new Date().toISOString() };
        const conv = current.data!;
        current.setData({ ...conv, messages: [...(conv.messages ?? []), optimistic] });
        const reply = await api.post<TutorMessage>(`/api/tutor/conversations/${id}/messages`, { message });
        current.setData({ ...conv, messages: [...(conv.messages ?? []), optimistic, reply] });
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Envoi impossible');
      setText(message);
    } finally { setBusy(false); }
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const remove = async (convId: number) => {
    if (!window.confirm('Supprimer cette conversation ?')) return;
    await api.del(`/api/tutor/conversations/${convId}`);
    await list.reload();
    if (String(convId) === id) navigate('/tutor');
  };

  const conv = current.data;
  const aiOff = conv ? !conv.aiAvailable : list.data?.[0] ? !list.data[0].aiAvailable : false;

  return (
    <>
      <PageHeader title="Tuteur intelligent" subtitle="Pose tes questions : le tuteur t'aide à comprendre, étape par étape." />
      <Card>
        <div className="chat">
          <div className="chat-list">
            <button className="btn btn-primary btn-block mb-2" onClick={() => navigate('/tutor')}><MessageSquarePlus /> Nouvelle conversation</button>
            {list.loading ? <Loader /> : !list.data?.length ? <p className="small muted">Aucune conversation.</p> : (
              list.data.map((c) => (
                <div key={c.id} className={`conv-item row between ${String(c.id) === id ? 'active' : ''}`} onClick={() => navigate(`/tutor/${c.id}`)}>
                  <div style={{ minWidth: 0 }}>
                    <div className="small strong" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</div>
                    <div className="tiny muted">{c.subjectName ? `${c.subjectName} · ` : ''}{timeAgo(c.updatedAt)}</div>
                  </div>
                  <button className="icon-btn" style={{ width: 30, height: 30 }} aria-label="Supprimer"
                    onClick={(e) => { e.stopPropagation(); remove(c.id); }}><Trash2 size={15} /></button>
                </div>
              ))
            )}
          </div>

          <div className="chat-main">
            {aiOff && (
              <div className="alert info mb-2"><Info /><div>Le tuteur IA n'est pas encore activé par l'établissement. Tes questions sont enregistrées.</div></div>
            )}
            <div className="chat-messages">
              {current.loading ? <Loader /> : current.error ? <ErrorBox message={current.error} /> : !conv ? (
                <Empty title={exerciseId ? 'Aide sur un exercice' : lessonId ? 'Question sur une leçon' : 'Comment puis-je t\'aider ?'} icon={<Bot />}>
                  {!lessonId && !exerciseId && (
                    <div className="stack mt-2" style={{ alignItems: 'center' }}>
                      {SUGGESTIONS.map((s) => (
                        <button key={s} className="btn btn-outline btn-sm" onClick={() => send(undefined, s)}><Sparkles /> {s}</button>
                      ))}
                    </div>
                  )}
                </Empty>
              ) : (
                conv.messages?.map((m, i) => (
                  <div key={`${m.id}-${i}`} className={`bubble ${m.role === 'USER' ? 'user' : 'assistant'}`}>{m.content}</div>
                ))
              )}
              {busy && <div className="bubble assistant"><span className="muted">Le tuteur réfléchit…</span></div>}
              <div ref={endRef} />
            </div>
            {sendError && <ErrorBox message={sendError} />}
            <form className="chat-input" onSubmit={send}>
              <textarea className="textarea" placeholder="Écris ta question… (Entrée pour envoyer)" value={text}
                onChange={(e) => setText(e.target.value)} onKeyDown={onKey} />
              <button className="btn btn-primary" disabled={busy || !text.trim()} aria-label="Envoyer"><Send /></button>
            </form>
          </div>
        </div>
      </Card>
    </>
  );
}
