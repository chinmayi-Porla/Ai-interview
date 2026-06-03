import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAuthModal } from '../context/AuthModalContext'
import { BrainCircuit, ChevronDown, ArrowLeft } from 'lucide-react'
import { useState, useEffect } from 'react'
import { FiUser, FiLogOut, FiMenu, FiX, FiMic, FiCode, FiFileText, FiGrid, FiAward, FiTarget, FiBell, FiRadio } from 'react-icons/fi'
import { fetchNotifications } from '../services/api'

const NAV_FEATURES = [
  { label: 'Mock Interview',  path: '/mock-interview',   icon: <FiMic size={14} />,      color: 'text-cyan-400',    protected: true },
  { label: 'Coding',         path: '/coding-assistant',  icon: <FiCode size={14} />,     color: 'text-violet-400',  protected: true },
  { label: 'Mock Tests',     path: '/mock-test',         icon: <FiTarget size={14} />,   color: 'text-amber-400',   protected: true },
  { label: 'Resume',         path: '/resume-analyzer',   icon: <FiFileText size={14} />, color: 'text-emerald-400', protected: true },
  { label: 'Leaderboard',    path: '/leaderboard',       icon: <FiAward size={14} />,    color: 'text-pink-400',    protected: false },
]

export const Navbar = () => {
  const { user, signOut } = useAuth()
  const { openModal } = useAuthModal()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen]   = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [bellOpen, setBellOpen]       = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unread, setUnread]           = useState(0)

  const isActive = (path) => location.pathname === path

  const handleProtectedClick = (e, path, isProtected) => {
    if (isProtected && !user) { e.preventDefault(); openModal(path) }
    setMobileOpen(false)
  }

  const handleSignOut = async () => {
    await signOut()
    setProfileOpen(false)
    navigate('/')
  }

  useEffect(() => {
    if (user) {
      fetchNotifications()
        .then(data => {
          setNotifications(data)
          setUnread(data.filter(n => !n.read).length)
        })
        .catch(() => {})
    }
  }, [user])

  return (
    <div className="w-full flex justify-center mt-4 z-50 fixed top-0 left-0 px-4 transition-all duration-300">
      <nav className="w-full max-w-7xl px-5 py-2.5 flex justify-between items-center rounded-2xl shadow-2xl shadow-black/40"
        style={{ background: 'rgba(11,16,30,0.92)', backdropFilter: 'blur(20px)', border: '1px solid rgba(51,65,85,0.45)' }}>

        {/* Logo + Back */}
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="flex flex-col items-center justify-center -mt-1">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100" className="h-5 mb-0.5">
                <text x="0" y="75" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="80" letterSpacing="-2">
                  <tspan fill="#00b4d8">m</tspan>
                  <tspan fill="#ffffff">roads</tspan>
                </text>
              </svg>
              <span className="text-[13px] font-bold text-white tracking-widest uppercase leading-none" style={{ fontFamily: 'Outfit, sans-serif' }}>AI4</span>
            </div>
          </Link>
          
          {/* Back Button - visible on feature pages */}
          {['/mock-interview', '/coding-assistant', '/resume-analyzer', '/mock-test', '/dashboard', '/profile'].includes(location.pathname) && (
            <button onClick={() => navigate(-1)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-sm text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-lg transition-all">
              <ArrowLeft size={14} /> Back
            </button>
          )}
        </div>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-0.5 text-sm font-medium">
          <Link to="/"
            className={`px-3 py-1.5 rounded-lg transition-all ${isActive('/') ? 'text-white bg-slate-800/60' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}>
            Home
          </Link>

          {NAV_FEATURES.map(({ label, path, icon, color, protected: prot }) => (
            <Link key={path} to={prot && !user ? '#' : path}
              onClick={e => handleProtectedClick(e, path, prot)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${isActive(path) ? 'text-white bg-slate-800/60' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}>
              <span className={isActive(path) ? color : ''}>{icon}</span>
              {label}
              {prot && !user && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 ml-0.5" />}
            </Link>
          ))}
        </div>

        {/* Right: Auth + Notifications */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {user ? (
            <>
              <Link to="/dashboard"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-all ${isActive('/dashboard') ? 'text-white bg-slate-800/60' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}>
                <FiGrid size={14} /> Dashboard
              </Link>

              {/* Notification Bell */}
              <div className="relative">
                <button onClick={() => setBellOpen(o => !o)}
                  className="relative w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800/50 transition-all">
                  <FiBell size={16} />
                  {unread > 0 && (
                    <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                      {unread}
                    </span>
                  )}
                </button>
                {bellOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl shadow-2xl overflow-hidden z-50"
                    style={{ background: '#0b101e', border: '1px solid rgba(51,65,85,0.6)' }}>
                    <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                      <p className="text-white text-sm font-semibold">Notifications</p>
                      <button onClick={() => setBellOpen(false)} className="text-slate-500 hover:text-white">
                        <FiX size={14} />
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="text-slate-500 text-xs text-center py-6">No notifications</p>
                      ) : notifications.map(n => (
                        <div key={n.id} className={`px-4 py-3 border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors ${!n.read ? 'bg-cyan-500/3' : ''}`}>
                          <p className="text-slate-200 text-xs">{n.message}</p>
                          <p className="text-slate-600 text-[10px] mt-0.5">{n.time}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Dropdown */}
              <div className="relative">
                <button onClick={() => setProfileOpen(o => !o)}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-300 hover:text-white bg-slate-800/50 hover:bg-slate-700/50 rounded-xl border border-slate-700/50 transition-all">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: 'linear-gradient(135deg,#0891b2,#6366f1)' }}>
                    {user.email?.[0]?.toUpperCase()}
                  </div>
                  <span className="max-w-[90px] truncate">{user.user_metadata?.full_name || user.email?.split('@')[0]}</span>
                  <ChevronDown size={13} className={`transition-transform text-slate-500 ${profileOpen ? 'rotate-180' : ''}`} />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-xl shadow-2xl overflow-hidden z-50"
                    style={{ background: '#0b101e', border: '1px solid rgba(51,65,85,0.6)' }}>
                    <Link to="/profile" onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
                      <FiUser size={13} /> Profile
                    </Link>
                    <Link to="/dashboard" onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
                      <FiGrid size={13} /> Dashboard
                    </Link>
                    <div className="h-px bg-slate-800" />
                    <button onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-400 hover:bg-red-400/10 transition-colors">
                      <FiLogOut size={13} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-slate-800/40">
                Login
              </Link>
              <Link to="/login?signup=true"
                className="text-sm font-semibold text-white px-5 py-2 rounded-xl transition-all shadow-lg"
                style={{ background: 'linear-gradient(135deg,#0891b2,#6366f1)' }}>
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button className="lg:hidden text-slate-300 hover:text-white p-1 transition-colors" onClick={() => setMobileOpen(o => !o)}>
          {mobileOpen ? <FiX size={22} /> : <FiMenu size={22} />}
        </button>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="absolute top-[72px] left-4 right-4 rounded-2xl shadow-2xl p-4 flex flex-col gap-1 lg:hidden z-50"
          style={{ background: 'rgba(11,16,30,0.97)', backdropFilter: 'blur(20px)', border: '1px solid rgba(51,65,85,0.5)' }}>
          <Link to="/" onClick={() => setMobileOpen(false)} className="px-4 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">Home</Link>

          {NAV_FEATURES.map(({ label, path, icon, protected: prot }) => (
            <Link key={path} to={prot && !user ? '#' : path}
              onClick={e => handleProtectedClick(e, path, prot)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
              {icon} {label}
              {prot && !user && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 ml-auto" />}
            </Link>
          ))}

          <div className="h-px bg-slate-800 my-1" />

          {user ? (
            <>
              <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
                <FiGrid size={14} /> Dashboard
              </Link>
              <Link to="/profile" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
                <FiUser size={14} /> Profile
              </Link>
              <button onClick={() => { handleSignOut(); setMobileOpen(false) }} className="px-4 py-2.5 text-sm text-red-400 hover:bg-red-400/10 rounded-lg transition-colors text-left">
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMobileOpen(false)} className="px-4 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">Login</Link>
              <Link to="/login?signup=true" onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 text-sm font-semibold text-white rounded-xl text-center"
                style={{ background: 'linear-gradient(135deg,#0891b2,#6366f1)' }}>
                Get Started
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  )
}
