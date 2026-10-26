import { NavLink, Link, Outlet } from 'react-router-dom';
import { BankArt, Icon } from './Doodle';

export function Layout() {
  return (
    <div className="shell">
      <aside className="side" aria-label="Main">
        <Link to="/" className="brand">
          <BankArt kind="shoebox" cover="heart" width={44} height={30} style={{ transform: "translateY(-3px)", flexShrink: 0 }} />
          Memory Bank
        </Link>
        <NavLink to="/" end className="navlink">
          <Icon name="shelf" /> The shelf
        </NavLink>
        <NavLink to="/on-this-day" className="navlink">
          <Icon name="clock" /> On this day
        </NavLink>
        <NavLink to="/me" className="navlink">
          <Icon name="person" /> Me
        </NavLink>
        <div style={{ marginTop: 'auto' }}>
          <Link to="/new" className="btn wide ticket">
            + New memory bank
          </Link>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
      <nav className="bottombar" aria-label="Main">
        <NavLink to="/" end className="tab">
          <Icon name="shelf" /> Shelf
        </NavLink>
        <NavLink to="/on-this-day" className="tab">
          <Icon name="clock" /> On this day
        </NavLink>
        <NavLink to="/me" className="tab">
          <Icon name="person" /> Me
        </NavLink>
      </nav>
    </div>
  );
}

export function Loading() {
  return <div className="spinner" role="status" aria-label="Loading" />;
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="row" style={{ textDecoration: 'none', fontWeight: 800, minHeight: 44, gap: 4, width: 'fit-content' }}>
      <Icon name="back" size={22} /> {label}
    </Link>
  );
}

export function Sheet({ onClose, children, label }: { onClose: () => void; children: React.ReactNode; label: string }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <span className="grab" />
        {children}
      </div>
    </div>
  );
}
