import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  Instagram,
  Leaf,
  Linkedin,
  MapPin,
  Menu,
  Moon,
  Search,
  Send,
  Sun,
  Truck,
  Twitter,
  Users,
  X
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, MouseEvent, ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  footerQuickLinks,
  footerSupportLinks,
  homeNavItems
} from '../../data/homePageData';
import type { HomeNavItem } from '../../data/homePageData';
import { useAuth } from '../../hooks/useAuth';
import { usePublicOverview } from '../../hooks/usePublicOverview';
import { formatDate, formatTimeWindow, formatTruckIdentity } from '../../lib/format';
import { PwcsMark } from './PwcsMark';

const sectionIds = ['home', 'about', 'zones', 'contact'];

const socialLinks = [
  { label: 'X', href: 'https://x.com/evodeSTACK', icon: Twitter },
  { label: 'Instagram', href: 'https://www.instagram.com/evodenuby/', icon: Instagram },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/evode-muyisingizemwese/', icon: Linkedin }
] as const;

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem('pwcs-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return 'light';
}

interface HashLinkProps {
  to: string;
  children: ReactNode;
  className?: string;
  onNavigate?: () => void;
}

function HashLink({ to, children, className, onNavigate }: HashLinkProps) {
  const location = useLocation();
  const [path, hash] = to.split('#');
  const targetPath = path || '/';

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onNavigate?.();
    if (!hash || location.pathname !== targetPath) return;
    const target = document.getElementById(hash);
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `#${hash}`);
    }
  };

  return <Link to={to} className={className} onClick={handleClick}>{children}</Link>;
}

function PublicBrand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="public-brand site-brand" aria-label="PWCS home">
      <PwcsMark size={compact ? 38 : 44} className="site-brand-mark" />
      <span className="public-brand-text site-brand-text">
        <b>PWCS</b>
        {!compact ? <small>Public Waste Collection Scheduler</small> : null}
      </span>
    </Link>
  );
}

export function PublicLayout() {
  const { user, status } = useAuth();
  const overview = usePublicOverview();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [subscribed, setSubscribed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dashboardPath = user?.role === 'ADMIN' ? '/admin' : '/resident';
  const isHome = location.pathname === '/';
  const searchNeedle = searchQuery.trim().toLowerCase();
  const searchTerms = searchNeedle.split(/\s+/).filter(Boolean);
  const zones = overview.data?.zones ?? [];
  const searchResults = zones.filter((zone) => {
    if (!searchTerms.length) return true;
    const pickup = zone.nextPickup;
    const haystack = [
      zone.name,
      zone.addressLabel ?? '',
      zone.description ?? '',
      pickup?.truckName ?? '',
      pickup?.truckRegistrationNumber ?? '',
      pickup?.weekday ?? '',
      pickup?.status ?? ''
    ]
      .join(' ')
      .toLowerCase();
    return searchTerms.every((term) => haystack.includes(term));
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem('pwcs-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!isHome) {
      setActiveSection('');
      return;
    }
    const updateActive = () => {
      let current = 'home';
      sectionIds.forEach((id) => {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= 150) current = id;
      });
      setActiveSection(current);
    };
    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive);
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, [isHome, location.pathname]);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => searchInputRef.current?.focus(), 60);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [searchOpen]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchQuery('');
        setMenuOpen(false);
        setSearchOpen(true);
        window.setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 60);
      }
    };

    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    const timer = window.setTimeout(() => {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [location.hash, location.pathname, reduceMotion]);

  const isNavActive = (item: HomeNavItem) => {
    if (item.to === '/schedule') return location.pathname === '/schedule';
    if (!isHome) return false;
    return activeSection === item.section;
  };

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubscribed(true);
    event.currentTarget.reset();
  };

  const openSearch = () => {
    setSearchQuery('');
    setMenuOpen(false);
    setSearchOpen(true);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="public-shell">
      <header
        className={`public-header site-header${isHome ? ' site-header-home' : ''}${isHome && scrolled ? ' site-header-scrolled' : ''}`}
      >
        <div className="page-container site-header-inner">
          <PublicBrand />

          <nav aria-label="Main navigation" className="public-nav site-nav">
            {homeNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <HashLink
                  key={item.label}
                  to={item.to}
                  className={`public-nav-link site-nav-link ${isNavActive(item) ? 'public-nav-link-active' : ''}`}
                >
                  <Icon size={15} strokeWidth={2.2} className="site-nav-icon" />
                  <span>{item.label}</span>
                </HashLink>
              );
            })}
          </nav>

          <div className="public-auth-actions site-header-actions">
            <button
              type="button"
              className="site-search-button"
              onClick={openSearch}
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              aria-label="Search zones"
              aria-keyshortcuts="Control+K Meta+K"
              title="Search zones (Ctrl+K)"
            >
              <Search size={16} strokeWidth={2.3} />
              <span>Search zones...</span>
              <kbd className="site-search-trigger-kbd" aria-hidden="true">Ctrl K</kbd>
            </button>

            <button
              type="button"
              className="theme-toggle"
              onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-pressed={theme === 'dark'}
            >
              {theme === 'dark' ? <Sun size={17} strokeWidth={2.2} /> : <Moon size={17} strokeWidth={2.2} />}
            </button>

            {status === 'authenticated' ? (
              <Link to={dashboardPath} className="site-auth-button header-cta">
                <Users size={17} strokeWidth={2.2} />
                <span>Dashboard</span>
                <ArrowRight size={15} strokeWidth={2.3} />
              </Link>
            ) : (
              <Link to="/login" className="site-auth-button header-cta">
                <Users size={17} strokeWidth={2.2} />
                <span>Login / Register</span>
              </Link>
            )}
          </div>

          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className="mobile-menu-toggle"
          >
            {menuOpen ? <X size={21} strokeWidth={2.2} /> : <Menu size={21} strokeWidth={2.2} />}
          </button>
        </div>

        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              id="mobile-navigation"
              className="mobile-navigation site-mobile-nav"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.24, ease: 'easeInOut' }}
            >
              <nav aria-label="Mobile navigation" className="page-container mobile-nav-list">
                {homeNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <HashLink
                      key={item.label}
                      to={item.to}
                      className={`mobile-nav-link ${isNavActive(item) ? 'mobile-nav-link-active' : ''}`}
                      onNavigate={() => setMenuOpen(false)}
                    >
                      <Icon size={17} strokeWidth={2.2} />
                      {item.label}
                      {isNavActive(item) ? <span className="mobile-nav-dot" /> : null}
                    </HashLink>
                  );
                })}
                <div className="mobile-nav-actions">
                  <button
                    type="button"
                    className="site-search-button mobile-search-button"
                    onClick={openSearch}
                    aria-haspopup="dialog"
                    aria-expanded={searchOpen}
                    aria-label="Search zones"
                    aria-keyshortcuts="Control+K Meta+K"
                    title="Search zones (Ctrl+K)"
                  >
                    <Search size={16} strokeWidth={2.3} /> Search zones...
                  </button>
                  {status === 'authenticated' ? (
                    <Link to={dashboardPath} onClick={() => setMenuOpen(false)} className="site-auth-button">
                      <Users size={17} strokeWidth={2.2} /> Dashboard <ArrowRight size={16} />
                    </Link>
                  ) : (
                    <Link to="/login" onClick={() => setMenuOpen(false)} className="site-auth-button">
                      <Users size={17} strokeWidth={2.2} /> Login / Register
                    </Link>
                  )}
                </div>
              </nav>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <main className="public-main"><Outlet /></main>

      <footer className="public-footer site-footer" id="contact">
        <img className="site-footer-bg" src="/footer-bg.png" alt="" aria-hidden="true" loading="lazy" decoding="async" />
        <div className="site-footer-overlay" aria-hidden="true" />

        <div className="page-container site-footer-main">
          <div className="site-footer-brand">
            <PublicBrand compact />
            <p className="site-footer-tagline">
              <Leaf size={16} strokeWidth={2.3} /> Clean City starts with You
            </p>
            <div className="site-footer-socials" aria-label="PWCS social media">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  className="site-social-link"
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                >
                  <Icon size={17} strokeWidth={2} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="site-footer-column">
            <h3>Quick links</h3>
            <ul>
              {footerQuickLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <li key={link.label}>
                    <HashLink to={link.to}>
                      <Icon size={14} strokeWidth={2.2} /> {link.label}
                    </HashLink>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="site-footer-column">
            <h3>Support</h3>
            <ul>
              {footerSupportLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <li key={link.label}>
                    <HashLink to={link.to}>
                      <Icon size={14} strokeWidth={2.2} /> {link.label}
                    </HashLink>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="site-footer-newsletter">
            <h3>Stay updated</h3>
            <p>Collection reminders and service updates, straight to your inbox.</p>
            <form className="site-subscribe" onSubmit={handleSubscribe}>
              <input type="email" required placeholder="Your email address" aria-label="Email address" />
              <button type="submit" aria-label="Subscribe">
                <Send size={17} strokeWidth={2.3} />
              </button>
            </form>
            {subscribed ? (
              <p className="site-subscribe-note" aria-live="polite">Thanks — you&apos;re on the list.</p>
            ) : null}
          </div>
        </div>

        <div className="page-container site-footer-credit">
          <span className="site-footer-credit-label">Designed &amp; developed by</span>
          <strong>Evode MUYISINGIZEMWESE</strong>
          <span className="site-footer-credit-sep" aria-hidden="true" />
          <a
            className="site-footer-credit-phone"
            href="tel:223005316"
            aria-label="Call Evode MUYISINGIZEMWESE at 223005316"
          >
            223005316
          </a>
        </div>

        <div className="page-container site-footer-bottom">
          <p>© {new Date().getFullYear()} PWCS. All rights reserved.</p>
          <div className="site-footer-legal">
            <a href="#contact">Privacy Policy</a>
            <a href="#contact">Terms of Service</a>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {searchOpen ? (
          <motion.div
            className="site-search-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            onClick={closeSearch}
          >
            <motion.div
              className="site-search-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="site-search-title"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="site-search-dialog-head">
                <div>
                  <span className="site-search-kicker">
                    <MapPin size={14} strokeWidth={2.3} /> Zone finder
                  </span>
                  <h2 id="site-search-title">Find your collection zone</h2>
                </div>
                <button
                  type="button"
                  className="site-search-close"
                  onClick={closeSearch}
                  aria-label="Close zone search"
                >
                  <X size={18} strokeWidth={2.2} />
                </button>
              </div>

              <div className="site-search-field" role="search">
                <Search size={18} strokeWidth={2.2} aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search zone, estate, street, or truck..."
                  aria-label="Search collection zones"
                  aria-keyshortcuts="Control+K Meta+K"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="search"
                />
                <kbd className="site-search-shortcut" aria-hidden="true">Ctrl K</kbd>
                {searchQuery ? (
                  <button
                    type="button"
                    className="site-search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <X size={14} strokeWidth={2.3} />
                  </button>
                ) : null}
              </div>

              <div className="site-search-results" aria-live="polite">
                {searchResults.length ? (
                  searchResults.map((zone) => (
                    <article className="site-search-result" key={zone.id}>
                      <span className="site-search-result-icon">
                        <MapPin size={18} strokeWidth={2.3} />
                      </span>
                      <div className="site-search-result-copy">
                        <strong>{zone.name}</strong>
                        <small>{zone.addressLabel ?? zone.description ?? 'Published service zone'}</small>
                      </div>
                      <div className="site-search-result-meta">
                        <span>
                          <CalendarDays size={13} strokeWidth={2.2} />
                          {zone.nextPickup
                            ? `${formatDate(zone.nextPickup.nextPickupDate)} · ${formatTimeWindow(zone.nextPickup.startTime, zone.nextPickup.endTime)}`
                            : 'No pickup published'}
                        </span>
                        <span>
                          <Truck size={13} strokeWidth={2.2} />
                          {zone.nextPickup
                            ? formatTruckIdentity(zone.nextPickup.truckName, zone.nextPickup.truckRegistrationNumber)
                            : 'Unassigned'}
                        </span>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="site-search-empty">
                    <Search size={22} strokeWidth={2.2} />
                    <strong>{overview.isError ? 'Zone lookup unavailable' : 'No matching zone'}</strong>
                    <p>
                      {overview.isError
                        ? 'The public service data could not be loaded. Please try again.'
                        : 'Try a zone name, estate, street, or assigned truck.'}
                    </p>
                  </div>
                )}
              </div>

              <div className="site-search-dialog-foot">
                <span>
                  {searchNeedle
                    ? `${searchResults.length} ${searchResults.length === 1 ? 'match' : 'matches'}`
                    : `All ${zones.length} zones`}
                </span>
                <Link to="/schedule" onClick={closeSearch} className="site-search-dialog-link">
                  Open full schedule <ArrowRight size={14} strokeWidth={2.3} />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
