import {
  Bell, BookOpen, Bot, Building2, CalendarDays, ChevronDown, ClipboardCheck, ClipboardList, FileSignature,
  GraduationCap, HelpCircle, Home, Landmark, LogOut, Menu, PanelLeftClose, PanelLeftOpen, School, Settings2,
  RefreshCw, Sparkles, TrendingUp, UserRound, Users, Wallet, X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { api } from '../api/client';
import type { Role } from '../api/types';
import { useUser, useAuth } from '../auth/AuthContext';
import { currentAcademicYear, roleLabel } from '../utils/format';
import CourseSearch from './CourseSearch';
import NotificationBell from './NotificationBell';
import { Avatar } from './ui';
import { useNodeInfo } from '../utils/useNodeInfo';
import { useNotificationChange } from '../utils/useNotifications';

interface NavItem { to: string; label: string; icon: ReactNode; roles: Role[]; end?: boolean }

const NAV: NavItem[] = [
  { to: '/', label: 'Accueil', icon: <Home />, roles: ['STUDENT', 'PARENT', 'TEACHER', 'ADMIN', 'ACCOUNTANT'], end: true },
  { to: '/', label: 'Écoles', icon: <Building2 />, roles: ['SUPER_ADMIN'], end: true },
  { to: '/courses', label: 'Cours', icon: <BookOpen />, roles: ['STUDENT', 'TEACHER', 'ADMIN'] },
  { to: '/courses', label: 'Cours de mes enfants', icon: <BookOpen />, roles: ['PARENT'] },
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
  // Téléphone et tablette : le menu est caché, il glisse depuis la gauche.
  const [drawer, setDrawer] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const { pathname, search } = useLocation();
  const back = useNavigationType() === 'POP';
  const [openMenu, setOpenMenu] = useState<'user' | null>(null);

  const countUnread = () => {
    api.get<{ count: number }>('/api/notifications/unread-count').then((r) => setUnread(r.count)).catch(() => {});
  };
  useEffect(() => {
    countUnread();
    const id = window.setInterval(countUnread, 60_000);
    return () => window.clearInterval(id);
  }, []);
  useNotificationChange(countUnread);

  useEffect(() => {
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    const t = window.setTimeout(() => window.addEventListener('click', close), 0);
    return () => { window.clearTimeout(t); window.removeEventListener('click', close); };
  }, [openMenu]);

  // Nouvelle page : on repart du haut. Avec « retour », le navigateur rend la position d'avant.
  useEffect(() => {
    setDrawer(false);
    if (!back) window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  // Onglets qui glissent sur téléphone : l'onglet choisi est toujours visible.
  useEffect(() => {
    document.querySelectorAll<HTMLElement>('.tabs > .tab.active').forEach((t) => {
      const bar = t.parentElement!;
      bar.scrollLeft = t.offsetLeft - bar.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2;
    });
  }, [pathname, search]);
  useEffect(() => {
    if (!drawer) return;
    closeBtn.current?.focus();
    const wide = window.matchMedia('(min-width: 1101px)');
    const close = () => setDrawer(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { close(); menuBtn.current?.focus(); } };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', close);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', close);
    };
  }, [drawer]);

  const items = NAV.filter((n) => n.roles.includes(user.role));
  const subtitle = user.role === 'STUDENT' ? (user.schoolClassName ?? user.levelName ?? 'Élève') : roleLabel[user.role];

  return (
    <div className={`app-shell ${collapsed ? 'collapsed' : ''}`}>
      {drawer && <div className="drawer-backdrop" onClick={() => setDrawer(false)} />}
      <aside id="menu" className={`sidebar ${drawer ? 'open' : ''}`}>
        <div className="brand">
          <img src="/logo.jpeg" alt="NANYA" />
          <div className="brand-name">NANYA SCHOOL<small>NOUS ACCOMPAGNONS</small></div>
          <button ref={closeBtn} className="icon-btn drawer-close" aria-label="Fermer le menu" onClick={() => setDrawer(false)}><X size={20} /></button>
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
          <button className="nav-link collapse-btn" style={{ border: 0, background: 'none', cursor: 'pointer' }}
            onClick={() => setCollapsed((c) => !c)} title="Réduire le menu">
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}<span>Réduire le menu</span>
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button ref={menuBtn} className="icon-btn menu-btn" aria-label="Ouvrir le menu" aria-expanded={drawer} aria-controls="menu" onClick={() => setDrawer(true)}><Menu size={22} /></button>
          {user.role !== 'ACCOUNTANT' && user.role !== 'SUPER_ADMIN' && (
            <CourseSearch />
          )}
          <div className="topbar-spacer" />
          {user.role === 'STUDENT' && (
            <button className="btn btn-primary tutor-btn" aria-label="Demander au tuteur" onClick={() => navigate('/tutor')}>
              <Sparkles /> <span>Demander au tuteur</span>
            </button>
          )}

          <NotificationBell unread={unread} onOpen={() => setOpenMenu(null)} />

          <div className="dropdown-wrap">
            <button className="user-chip" aria-label="Mon compte" onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === 'user' ? null : 'user'); }}>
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
