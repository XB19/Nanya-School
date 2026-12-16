import {
  Bell, BookOpen, Bot, Building2, CalendarDays, CheckCheck, ChevronDown, ClipboardCheck, ClipboardList, FileSignature,
  GraduationCap, HelpCircle, Home, Landmark, LogOut, PanelLeftClose, PanelLeftOpen, School, Search, Settings2,
  RefreshCw, Sparkles, TrendingUp, UserRound, Users, Wallet,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { AppNotification, Role } from '../api/types';
import { useUser, useAuth } from '../auth/AuthContext';
import { currentAcademicYear, roleLabel, timeAgo } from '../utils/format';
import { Avatar } from './ui';
import { useNodeInfo } from '../utils/useNodeInfo';

interface NavItem { to: string; label: string; icon: ReactNode; roles: Role[]; end?: boolean }

const NAV: NavItem[] = [
  { to: '/', label: 'Accueil', icon: <Home />, roles: ['STUDENT', 'PARENT', 'TEACHER', 'ADMIN', 'ACCOUNTANT'], end: true },
  { to: '/', label: 'Écoles', icon: <Building2 />, roles: ['SUPER_ADMIN'], end: true },
  { to: '/courses', label: 'Cours', icon: <BookOpen />, roles: ['STUDENT', 'TEACHER', 'ADMIN', 'PARENT'] },
  { to: '/assessments', label: 'Évaluations', icon: <ClipboardList />, roles: ['STUDENT', 'TEACHER', 'ADMIN'] },
  { to: '/progress', label: 'Ma progression', icon: <TrendingUp />, roles: ['STUDENT'] },
  { to: '/grades', label: 'Notes & bulletins', icon: <GraduationCap />, roles: ['STUDENT'] },
  { to: '/children', label: 'Mes enfants', icon: <Users />, roles: ['PARENT'] },
  { to: '/tutor', label: 'Tuteur IA', icon: <Bot />, roles: ['STUDENT'] },
  { to: '/school-life', label: 'Vie scolaire', icon: <CalendarDays />, roles: ['STUDENT'] },
  { to: '/school-life', label: 'Mes cours & appel', icon: <CalendarDays />, roles: ['TEACHER'] },
  { to: '/fees', label: 'Scolarité', icon: <Wallet />, roles: ['STUDENT', 'PARENT'] },
  { to: '/teaching/corrections', label: 'Corrections', icon: <ClipboardCheck />, roles: ['TEACHER', 'ADMIN'] },
  { to: '/teaching/grades', label: 'Notes & bulletins', icon: <GraduationCap />, roles: ['TEACHER', 'ADMIN'] },
  { to: '/admin/school', label: 'Vie scolaire', icon: <School />, roles: ['ADMIN'] },
  { to: '/admissions', label: 'Inscriptions', icon: <FileSignature />, roles: ['ADMIN'] },
  { to: '/finance', label: 'Finances', icon: <Landmark />, roles: ['ADMIN', 'ACCOUNTANT'] },
  { to: '/admin/users', label: 'Utilisateurs', icon: <Users />, roles: ['ADMIN'] },
  { to: '/admin/settings', label: 'Établissement', icon: <Building2 />, roles: ['ADMIN'] },
  { to: '/admin/sync', label: 'Synchronisation', icon: <RefreshCw />, roles: ['ADMIN'] },
  { to: '/notifications', label: 'Notifications', icon: <Bell />, roles: ['STUDENT', 'PARENT', 'TEACHER', 'ADMIN', 'ACCOUNTANT'] },
];

export default function Layout() {
  const user = useUser();
  const { logout, school } = useAuth();
  const node = useNodeInfo();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [unread, setUnread] = useState(0);
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  const [openMenu, setOpenMenu] = useState<'notifs' | 'user' | null>(null);
  const [q, setQ] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const loadNotifs = () => {
    api.get<{ count: number }>('/api/notifications/unread-count').then((r) => setUnread(r.count)).catch(() => {});
  };

  useEffect(() => {
    loadNotifs();
    const id = window.setInterval(loadNotifs, 60_000);
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); searchRef.current?.focus(); }
    };
    const onRefresh = () => loadNotifs();
    window.addEventListener('keydown', onKey);
    window.addEventListener('nanya:notifications', onRefresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('nanya:notifications', onRefresh);
    };
  }, []);

  useEffect(() => {
    if (openMenu === 'notifs') api.get<AppNotification[]>('/api/notifications').then((l) => setNotifs(l.slice(0, 6))).catch(() => {});
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    const t = window.setTimeout(() => window.addEventListener('click', close), 0);
    return () => { window.clearTimeout(t); window.removeEventListener('click', close); };
  }, [openMenu]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/courses${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  const markAll = async () => {
    await api.patch('/api/notifications/read-all');
    setUnread(0);
    setNotifs((l) => l.map((n) => ({ ...n, read: true })));
  };

  const items = NAV.filter((n) => n.roles.includes(user.role));
  const subtitle = user.role === 'STUDENT' ? (user.schoolClassName ?? user.levelName ?? 'Élève') : roleLabel[user.role];

  return (
    <div className={`app-shell ${collapsed ? 'collapsed' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <img src="/logo.jpeg" alt="NANYA" />
          <div className="brand-name">NANYA SCHOOL<small>NOUS ACCOMPAGNONS</small></div>
        </div>
        {(school || user.role === 'SUPER_ADMIN') && (
          <div className="school-chip" title={school ? `${school.name}${school.city ? ` · ${school.city}` : ''}` : 'Plateforme NANYA'}>
            <Building2 size={18} />
            <div>
              <strong>{school ? school.name : 'Plateforme NANYA'}</strong>
              <span>{school ? (school.city ?? 'Établissement') : 'Toutes les écoles'}</span>
              {node?.mode === 'LOCAL' && (
                <span className="node-local" title="Ce site fonctionne sur le serveur de l'établissement, même sans Internet, et se synchronise avec la plateforme en ligne">
                  Serveur local n° {node.nodeId}
                </span>
              )}
            </div>
          </div>
        )}
        <nav className="nav">
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="nav-link" title={n.label}>
              {n.icon}<span>{n.label}</span>
              {n.to === '/notifications' && unread > 0 && <em className="nav-badge">{unread}</em>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <NavLink to="/help" className="nav-link" title="Centre d'aide"><HelpCircle /><span>Centre d'aide</span></NavLink>
          <button className="nav-link" style={{ border: 0, background: 'none', cursor: 'pointer' }}
            onClick={() => setCollapsed((c) => !c)} title="Réduire le menu">
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}<span>Réduire le menu</span>
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          {user.role !== 'ACCOUNTANT' && user.role !== 'SUPER_ADMIN' && (
            <form className="search" onSubmit={onSearch}>
              <Search size={18} />
              <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un cours…" />
              <kbd>Ctrl K</kbd>
            </form>
          )}
          <div className="topbar-spacer" />
          {user.role === 'STUDENT' && (
            <button className="btn btn-primary" onClick={() => navigate('/tutor')}>
              <Sparkles /> Demander au tuteur
            </button>
          )}

          <div className="dropdown-wrap">
            <button className="icon-btn" aria-label="Notifications"
              onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === 'notifs' ? null : 'notifs'); }}>
              <Bell size={20} />
              {unread > 0 && <span className="dot">{unread > 9 ? '9+' : unread}</span>}
            </button>
            {openMenu === 'notifs' && (
              <div className="dropdown wide" onClick={(e) => e.stopPropagation()}>
                <div className="dropdown-head">
                  <strong>Notifications</strong>
                  {unread > 0 && <button className="link small row" onClick={markAll}><CheckCheck size={15} /> Tout lire</button>}
                </div>
                <div style={{ maxHeight: 360, overflowY: 'auto', padding: '4px 16px' }}>
                  {notifs.length === 0 && <p className="muted small" style={{ padding: '18px 0' }}>Aucune notification.</p>}
                  {notifs.map((n) => (
                    <div key={n.id} className={`announce ${n.read ? '' : 'unread'}`}>
                      <Bell />
                      <div>
                        <div className="t">{n.title}</div>
                        <div className="d">{n.message}</div>
                        <div className="tiny muted">{timeAgo(n.createdAt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ padding: 10, borderTop: '1px solid var(--border-2)' }}>
                  <button className="btn btn-ghost btn-block btn-sm" onClick={() => { setOpenMenu(null); navigate('/notifications'); }}>
                    Voir toutes les notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="dropdown-wrap">
            <button className="user-chip" onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === 'user' ? null : 'user'); }}>
              <Avatar first={user.firstName} last={user.lastName} />
              <div className="who">
                <strong>{user.firstName} {user.lastName}</strong>
                <span>{subtitle}</span>
              </div>
              <span className="chevron-box"><ChevronDown size={18} /></span>
            </button>
            {openMenu === 'user' && (
              <div className="dropdown" onClick={(e) => e.stopPropagation()}>
                <button className="dropdown-item" onClick={() => { setOpenMenu(null); navigate('/profile'); }}>
                  <UserRound /> Mon profil
                </button>
                {(user.role === 'TEACHER' || user.role === 'ADMIN') && (
                  <button className="dropdown-item" onClick={() => { setOpenMenu(null); navigate('/teaching/courses'); }}>
                    <Settings2 /> Gérer mes cours
                  </button>
                )}
                <button className="dropdown-item" onClick={() => { logout(); navigate('/login'); }}>
                  <LogOut /> Se déconnecter
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>NANYA SCHOOL · Nous accompagnons vos initiatives</span>
          <span>Année scolaire {currentAcademicYear()}</span>
        </footer>
      </div>
    </div>
  );
}

/** Demande au layout de rafraîchir le compteur de notifications. */
export const refreshNotificationBadge = () => window.dispatchEvent(new Event('nanya:notifications'));
