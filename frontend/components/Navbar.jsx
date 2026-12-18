import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  House,
  Refrigerator,
  ChefHat,
  BookOpen,
  CalendarDays,
  ShoppingBasket,
  Menu,
  X,
  Settings,
  LogOut,
  ChevronDown,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

import './navbar.css';

const routes = [
  ['/dashboard', 'Dashboard', House],
  ['/pantry', 'Pantry', Refrigerator],
  ['/generate', 'Generate', ChefHat],
  ['/recipes', 'Recipes', BookOpen],
  ['/meal-plan', 'Meal plan', CalendarDays],
  ['/shopping-list', 'Shopping', ShoppingBasket],
];
const explore = [
  ['/#discover', 'Discover'],
  ['/#kitchen', 'How it works'],
  ['/#about', 'About'],
];

function KitchenLinks({ member, mobile, close }) {
  const { pathname, hash } = useLocation();
  const reduced = useReducedMotion();
  return (member ? routes : explore).map(([to, label, Icon], index) => {
    const active = member ? pathname === to || pathname.startsWith(to + '/') : pathname + hash === to;
    return (
      <motion.div
        key={to}
        initial={mobile && !reduced ? { opacity: 0, x: 10 } : false}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: mobile && !reduced ? index * 0.032 : 0, duration: 0.19 }}
      >
        <Link
          to={to}
          onClick={close}
          className={'nav-link' + (to === '/generate' ? ' nav-create' : '')}
          aria-current={active ? (member ? 'page' : 'location') : undefined}
        >
          {active && (
            <motion.span
              aria-hidden
              className="active-link"
              layoutId={mobile ? 'mobile-nav' : 'nav-tab'}
              transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 410, damping: 35 }}
            />
          )}
          {Icon && <Icon aria-hidden size={17} />}
          <span className="nav-label">{label}</span>
        </Link>
      </motion.div>
    );
  });
}

export default function Navbar() {
  const { user: account, logout } = useAuth();
  const user = account?.user ?? account;
  const navigate = useNavigate();
  const { pathname, key } = useLocation();
  const [menuKey, setMenuKey] = useState(null);
  const open = menuKey === key;
  const [compact, setCompact] = useState(false);
  const trigger = useRef(null);
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const close = () => setMenuKey(null);
  useEffect(() => {
    const scroll = () => setCompact(window.scrollY > 36);
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    return () => window.removeEventListener('scroll', scroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (!ref.current?.contains(e.target)) close();
    };
    const escape = (e) => {
      if (e.key === 'Escape') {
        close();
        trigger.current?.focus();
      }
    };
    const desktop = matchMedia('(min-width: 1024px)');
    desktop.addEventListener('change', close);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      desktop.removeEventListener('change', close);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  const hidden = { opacity: 0, y: reduced ? 0 : -8, scale: reduced ? 1 : 0.97 };
  return (
    <header className="mast" data-compact={compact}>
      <nav className="bar" aria-label="Main navigation">
        <Link to="/" className="brand" onClick={close}>
          <img src="/kitchen/mark.svg" width="40" height="40" alt="" />
          Shefuシ
        </Link>
        <div className="nav-links">
          <KitchenLinks member={user} close={close} />
        </div>
        <div className="row account" ref={ref}>
          {!user && (
            <>
              <Link to="/login" className="signin nav-label">
                Sign in
              </Link>
              <Link className="nav-start" to="/signup">
                Get started <ArrowUpRight size={17} aria-hidden />
              </Link>
            </>
          )}
          <button
            ref={trigger}
            className={'nav-toggle' + (user ? ' member' : '')}
            aria-label={user ? 'Account and navigation' : 'Navigation menu'}
            aria-expanded={open}
            aria-controls={open ? 'kitchen-menu' : undefined}
            onClick={() => setMenuKey(open ? null : key)}
          >
            {user && (
              <>
                <span className="avatar">{(user.name || user.email || 'S')[0].toUpperCase()}</span>
                <ChevronDown className="caret" size={17} />
              </>
            )}
            <span className="nav-mobile">{open ? <X /> : <Menu />}</span>
          </button>
          <AnimatePresence>
            {open && (
              <motion.div
                id="kitchen-menu"
                key={key}
                className="nav-menu panel"
                initial={hidden}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={hidden}
                transition={{ duration: reduced ? 0 : 0.2, ease: 'easeOut' }}
              >
                {user && <strong>{user.name || user.email}</strong>}
                <div className="mobile-links">
                  <KitchenLinks member={user} mobile close={close} />
                </div>
                {user ? (
                  <>
                    <Link
                      to="/settings"
                      className="nav-link"
                      onClick={close}
                      aria-current={pathname === '/settings' ? 'page' : undefined}
                    >
                      <Settings size={18} />
                      Settings
                    </Link>
                    <button
                      className="nav-link"
                      onClick={() => {
                        close();
                        logout();
                        navigate('/login');
                      }}
                    >
                      <LogOut size={18} />
                      Log out
                    </button>
                  </>
                ) : (
                  <Link
                    className="nav-link"
                    onClick={close}
                    to={pathname === '/login' ? '/signup' : '/login'}
                  >
                    {pathname === '/login' ? 'Create account' : 'Sign in'}
                    <ArrowUpRight size={17} />
                  </Link>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </header>
  );
}
