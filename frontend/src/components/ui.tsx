import { AlertCircle, Inbox, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

export function Loader({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="loader">
      <div className="spinner" />
      <span className="small mt-2">{label}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="alert error">
      <AlertCircle />
      <div style={{ flex: 1 }}>{message}</div>
      {onRetry && <button className="link" onClick={onRetry}>Réessayer</button>}
    </div>
  );
}

export function Empty({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="empty">
      {icon ?? <Inbox />}
      <span className="strong">{title}</span>
      {children && <div className="small">{children}</div>}
    </div>
  );
}

export function Badge({ tone = 'info', children, className = '' }: {
  tone?: 'success' | 'info' | 'cyan' | 'warning' | 'danger' | 'neutral'; children: ReactNode; className?: string;
}) {
  return <span className={`badge ${tone} ${className}`}>{children}</span>;
}

export function ProgressBar({ value, green, large }: { value: number; green?: boolean; large?: boolean }) {
  return (
    <div className={`progress ${green ? 'green' : ''} ${large ? 'lg' : ''}`}>
      <div style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-sub">{subtitle}</p>}
      </div>
      {actions && <div className="row wrap">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, children, className = '', blue }: {
  title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; blue?: boolean;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          {typeof title === 'string' ? <h2 className={`section-title ${blue ? 'blue' : ''}`}>{title}</h2> : title}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Modal({ title, onClose, children, footer }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode;
}) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2 className="section-title">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        </div>
        {children}
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, error, children, full }: {
  label: string; error?: string; children: ReactNode; full?: boolean;
}) {
  return (
    <div className={`field ${full ? 'full' : ''}`}>
      <label>{label}</label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function StatCard({ icon, value, label, tone = '' }: {
  icon: ReactNode; value: ReactNode; label: string; tone?: '' | 'green' | 'cyan' | 'warning' | 'danger';
}) {
  return (
    <div className="card flat stat">
      <div className={`list-icon ${tone}`}>{icon}</div>
      <div>
        <div className="value">{value}</div>
        <div className="label">{label}</div>
      </div>
    </div>
  );
}

/** Choisit entre tableau et fiches selon la place disponible. */
function fit(table: HTMLTableElement) {
  const box = table.parentElement!;
  table.classList.remove('cards');
  if (window.innerWidth <= 760 || box.scrollWidth > box.clientWidth + 1) table.classList.add('cards');
}

/**
 * Tableau. Sur téléphone, ou dès qu'il ne tient pas en largeur, chaque ligne devient une fiche où le titre
 * de colonne est repris devant chaque valeur (`compact` : reste un tableau, pour 2 ou 3 colonnes courtes).
 */
export function Table({ children, className = '', compact }: { children: ReactNode; className?: string; compact?: boolean }) {
  const ref = useRef<HTMLTableElement>(null);
  useLayoutEffect(() => {
    if (compact || !ref.current) return;
    const titles = [...(ref.current.tHead?.rows[0]?.cells ?? [])].map((c) => c.textContent?.trim() ?? '');
    [...ref.current.tBodies].forEach((b) => [...b.rows].forEach((r) => [...r.cells].forEach((c, i) => {
      if (c.tagName === 'TD' && c.colSpan === 1) c.dataset.label = titles[i] ?? '';
    })));
    fit(ref.current);
  });
  useEffect(() => {
    const table = ref.current;
    if (compact || !table) return;
    let live = true;
    const watch = new ResizeObserver(() => fit(table));
    watch.observe(table.parentElement!);
    document.fonts?.ready.then(() => { if (live) fit(table); });
    return () => { live = false; watch.disconnect(); };
  }, [compact]);
  return <div className={`table-scroll ${className}`}><table ref={ref} className="table">{children}</table></div>;
}

export function Avatar({ first, last, size = '' }: { first?: string; last?: string; size?: '' | 'sm' | 'lg' }) {
  return <div className={`avatar ${size}`}>{`${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase()}</div>;
}
