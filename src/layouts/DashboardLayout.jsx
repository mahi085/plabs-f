import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Search,
  Menu,
  ChevronDown,
  LogOut,
  LifeBuoy,
  Sparkles,
  CircleHelp,
  Building2,
  Command,
  X,
  ShieldCheck,
  FileCheck2,
} from 'lucide-react'
import { useApp, canAccess } from '../context/AppContext.jsx'
import { adminNavigation, superNavigation } from '../data/navigation.js'
import { staffRoles } from '../data/seed.js'
import { Avatar, Button, Logo, Modal, SearchBar, Select } from '../components/common/UI.jsx'

export default function DashboardLayout() {
  const { user, data, logout, staffRole, setStaffRole } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [help, setHelp] = useState(false)
  const [profile, setProfile] = useState(false)
  const isSuper = user.role === 'super-admin'
  const prefix = `/${user.role}`
  const allNavigation = isSuper ? superNavigation : adminNavigation
  const navigation = allNavigation.filter((n) => isSuper || canAccess(staffRole, n.slug))
  const module = location.pathname.split('/')[2]
  const current = allNavigation.find((n) => n.slug === module)
  const unread = data.notifications.filter((n) => n.scope === user.role && !n.read).length
  const go = (path) => {
    navigate(path)
    setMobileOpen(false)
    setSearchOpen(false)
    setProfile(false)
  }
  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])
  const results = query.trim()
    ? [
        ...navigation
          .filter((n) => n.label.toLowerCase().includes(query.toLowerCase()))
          .map((n) => ({
            label: n.label,
            subtitle: 'Workspace page',
            path: `${prefix}/${n.slug}`,
          })),
        ...(!isSuper && canAccess(staffRole, 'patients')
          ? data.patients
              .filter((p) =>
                `${p.name} ${p.id} ${p.phone}`.toLowerCase().includes(query.toLowerCase()),
              )
              .slice(0, 4)
              .map((p) => ({
                label: p.name,
                subtitle: `${p.id} · Patient`,
                path: `${prefix}/patients?view=${p.id}`,
              }))
          : []),
        ...(!isSuper && canAccess(staffRole, 'tests')
          ? data.tests
              .filter((t) => t.name.toLowerCase().includes(query.toLowerCase()))
              .slice(0, 4)
              .map((t) => ({
                label: t.name,
                subtitle: `${t.id} · Test`,
                path: `${prefix}/tests?view=${t.id}`,
              }))
          : []),
        ...(isSuper
          ? data.labs
              .filter((l) => l.name.toLowerCase().includes(query.toLowerCase()))
              .slice(0, 4)
              .map((l) => ({
                label: l.name,
                subtitle: l.id,
                path: `${prefix}/laboratories?view=${l.id}`,
              }))
          : []),
      ].slice(0, 10)
    : navigation
        .slice(0, 6)
        .map((n) => ({ label: n.label, subtitle: 'Jump to page', path: `${prefix}/${n.slug}` }))
  return (
    <div className="dashboard-layout">
      {mobileOpen && (
        <button
          aria-label="Close navigation overlay"
          className="sidebar-scrim"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <Logo light />
          <button
            className="mobile-close icon-btn"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <X size={19} />
          </button>
        </div>
        <div className="workspace-identity">
          <span className="workspace-icon">
            {isSuper ? <ShieldCheck size={20} /> : <Building2 size={20} />}
          </span>
          <div>
            <strong>{isSuper ? 'Platform workspace' : data.settings.name}</strong>
            <small>
              {isSuper ? 'Super Admin console' : 'Professional plan'}
              <span className="mini-badge">DEMO</span>
            </small>
          </div>
        </div>
        <nav aria-label="Main navigation">
          {['workspace', 'management', 'insights'].map((group) => (
            <div className="nav-group" key={group}>
              <span className="nav-label">
                {group === 'workspace'
                  ? 'WORKSPACE'
                  : group === 'management'
                    ? 'MANAGEMENT'
                    : 'INSIGHTS & MORE'}
              </span>
              {navigation
                .filter((n) => n.group === group)
                .map(({ slug, label, icon: Icon }) => (
                  <NavLink
                    key={slug}
                    to={`${prefix}/${slug}`}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => `nav-item ${isActive ? 'nav-active' : ''}`}
                  >
                    <Icon size={18} strokeWidth={1.65} />
                    <span>{label}</span>
                    {slug === 'reports' &&
                      data.reports.filter((r) => r.status === 'Pending Verification').length >
                        0 && (
                        <span className="nav-count">
                          {data.reports.filter((r) => r.status === 'Pending Verification').length}
                        </span>
                      )}
                    {slug === 'notifications' && unread > 0 && <span className="nav-dot" />}
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="help-card" onClick={() => setHelp(true)}>
            <span className="help-card-icon">
              <LifeBuoy size={20} />
            </span>
            <span>
              <strong>A little help, anytime.</strong>
              <small>Explore the demo guide</small>
            </span>
            <CircleHelp size={16} />
          </button>
          <div className="sidebar-foot">
            <span className="online-dot" />
            All systems operational<span>v1.0</span>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu icon-btn"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={22} />
            </button>
            <div className="breadcrumb">
              <span>{isSuper ? 'Platform' : 'Workspace'}</span>
              <span className="breadcrumb-divider">/</span>
              <strong>{current?.label || 'Overview'}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <button className="global-search" onClick={() => setSearchOpen(true)}>
              <Search size={17} />
              <span>Search anything…</span>
              <kbd>⌘ K</kbd>
            </button>
            <span className="topbar-separator" />
            <button
              className="notification-button icon-btn"
              aria-label={`Notifications, ${unread} unread`}
              onClick={() => go(`${prefix}/notifications`)}
            >
              <Bell size={20} />
              {unread > 0 && <span />}
            </button>
            <div className="profile-container">
              <button
                className="profile-button"
                onClick={() => setProfile(!profile)}
                aria-expanded={profile}
              >
                <Avatar name={user.name} />
                <span>
                  <strong>{user.name}</strong>
                  <small>{isSuper ? 'Super Admin' : staffRole}</small>
                </span>
                <ChevronDown size={15} />
              </button>
              {profile && (
                <>
                  <button
                    className="dropdown-scrim"
                    aria-label="Close profile menu"
                    onClick={() => setProfile(false)}
                  />
                  <div className="profile-menu">
                    <div className="profile-menu-info">
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </div>
                    {!isSuper && (
                      <div className="role-selector">
                        <label>Simulate staff permissions</label>
                        <Select
                          label="Demo staff role"
                          value={staffRole}
                          onChange={(role) => {
                            setStaffRole(role)
                            go(`${prefix}/dashboard`)
                          }}
                          options={staffRoles}
                        />
                        <small>Local role simulation for this demo.</small>
                      </div>
                    )}
                    {(isSuper || canAccess(staffRole, 'settings')) && (
                      <button onClick={() => go(`${prefix}/settings`)}>Workspace settings</button>
                    )}
                    <button
                      className="logout-button"
                      onClick={() => {
                        logout()
                        navigate('/login')
                      }}
                    >
                      <LogOut size={16} />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>© {new Date().getFullYear()} Plabs. A little less admin. A lot more care.</span>
          <span>
            <span className="demo-footer-dot" />
            Frontend demo · Fictional data only
          </span>
        </footer>
      </div>
      {searchOpen && (
        <Modal
          title="Find your way around"
          description="Search patients, tests and workspace pages."
          onClose={() => setSearchOpen(false)}
        >
          <div className="command-search">
            <SearchBar value={query} onChange={setQuery} placeholder="Search your workspace…" />
          </div>
          <div className="command-results">
            {results.map((result) => (
              <button key={result.path} onClick={() => go(result.path)}>
                <span className="command-result-icon">
                  <Search size={16} />
                </span>
                <span>
                  <strong>{result.label}</strong>
                  <small>{result.subtitle}</small>
                </span>
                <kbd>↵</kbd>
              </button>
            ))}
            {results.length === 0 && (
              <p className="muted">No matching records. Try a patient name or page title.</p>
            )}
          </div>
          <div className="command-footer">
            <Command size={13} />
            Ctrl / ⌘ K to open · Esc to close
          </div>
        </Modal>
      )}
      {help && (
        <Modal
          title="Welcome to your Plabs workspace"
          description="Everything you need to explore this frontend demo."
          onClose={() => setHelp(false)}
        >
          <div className="guide-list">
            <div>
              <span>
                <Building2 size={20} />
              </span>
              <section>
                <h3>Two workspaces. One connected experience.</h3>
                <p>
                  Sign in as Lab Admin to manage day-to-day operations, or Super Admin to manage
                  laboratories and subscriptions.
                </p>
              </section>
            </div>
            <div>
              <span>
                <FileCheck2 size={20} />
              </span>
              <section>
                <h3>Follow a sample from start to finish.</h3>
                <p>
                  Register a patient, book a test, track collection, enter results and submit for
                  verification. Use the profile menu to simulate a Pathologist and explicitly
                  approve a report.
                </p>
              </section>
            </div>
            <div>
              <span>
                <Sparkles size={20} />
              </span>
              <section>
                <h3>Make it your own.</h3>
                <p>
                  Edits stay in this browser. Export tables as CSV, download demo PDFs and restore
                  the original data from Settings. No data is sent to a server.
                </p>
              </section>
            </div>
          </div>
          <div className="info-banner">
            <ShieldCheck size={18} />
            <span>
              DEMO DATA. Reports and illustrative ranges are not valid for medical diagnosis.
            </span>
          </div>
          <Button onClick={() => setHelp(false)}>Got it, let’s explore</Button>
        </Modal>
      )}
    </div>
  )
}
