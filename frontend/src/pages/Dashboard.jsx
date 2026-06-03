import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { fetchResumeHistory, fetchCodeHistory, fetchUserStats, fetchActivity } from '../services/api'
import { Link } from 'react-router-dom'
import {
  FiMic, FiCode, FiFileText, FiTrendingUp, FiAward,
  FiClock, FiZap, FiArrowRight, FiCalendar, FiTarget,
  FiActivity, FiStar, FiCheckCircle, FiUsers, FiBell
} from 'react-icons/fi'
import { FaFire, FaLightbulb, FaBolt, FaBullseye } from 'react-icons/fa'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, BarChart, Bar
} from 'recharts'

const RADAR_DATA = [
  { subject: 'DSA',           A: 72 },
  { subject: 'System Design', A: 58 },
  { subject: 'Behavioral',    A: 85 },
  { subject: 'Communication', A: 78 },
  { subject: 'Problem Solving', A: 65 },
  { subject: 'SQL',           A: 70 },
]

const QUICK_LINKS = [
  { icon: <FiMic size={20} />, title: 'Mock Interview', sub: 'AI-powered sessions',   path: '/mock-interview',  color: 'from-cyan-500 to-blue-600',    glow: 'rgba(8,145,178,0.2)' },
  { icon: <FiCode size={20} />, title: 'Coding Assistant', sub: '500+ problems',      path: '/coding-assistant', color: 'from-violet-500 to-purple-600', glow: 'rgba(99,102,241,0.2)' },
  { icon: <FiTarget size={20} />, title: 'Mock Tests', sub: 'Timed assessments',     path: '/mock-test',        color: 'from-amber-500 to-orange-600',  glow: 'rgba(245,158,11,0.2)' },
  { icon: <FiFileText size={20} />, title: 'Resume Analyzer', sub: 'ATS optimization', path: '/resume-analyzer', color: 'from-emerald-500 to-teal-600',  glow: 'rgba(16,185,129,0.2)' },
]

const ACHIEVEMENTS = [
  { icon: <FaFire className="text-amber-500" />, title: '7-Day Streak',    desc: 'Practiced 7 days in a row',     earned: true  },
  { icon: <FaLightbulb className="text-yellow-400" />, title: 'First Interview', desc: 'Completed first mock interview', earned: true  },
  { icon: <FaBolt className="text-blue-400" />, title: 'Speed Coder',     desc: 'Solved 5 problems in a day',     earned: false },
  { icon: <FaBullseye className="text-red-500" />, title: 'ATS Master',      desc: 'Resume scored 90+',             earned: false },
]

const DAILY_CHALLENGE = {
  title: 'Two Sum',
  difficulty: 'Easy',
  tag: 'Array',
  desc: 'Given an array of integers, return indices of the two numbers that add up to a target.',
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) return (
    <div className="glass-card p-3 text-xs border border-slate-700">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map(p => <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
    </div>
  )
  return null
}

export const Dashboard = () => {
  const { user } = useAuth()
  const [resumeHistory, setResumeHistory] = useState([])
  const [codeHistory,   setCodeHistory]   = useState([])
  const [stats,         setStats]         = useState(null)
  const [activity,      setActivity]      = useState([])
  const [loading, setLoading]             = useState(true)
  const [activeChart, setActiveChart]     = useState('activity')

  const name   = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Learner'
  const avatar = name[0]?.toUpperCase()

  useEffect(() => {
    const load = async () => {
      try {
        const [r, c, s, a] = await Promise.all([
          fetchResumeHistory(), fetchCodeHistory(), fetchUserStats(), fetchActivity()
        ])
        setResumeHistory(r || [])
        setCodeHistory(c || [])
        setStats(s)
        setActivity(a || [])
      } catch { /* use defaults */ }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const statCards = [
    { label: 'Interviews Done',    value: stats?.interviews_done   || 12,              icon: <FiMic size={18} />,      color: 'stat-card-cyan',    textColor: 'text-cyan-400',    sub: '+3 this week' },
    { label: 'Problems Solved',    value: stats?.code_submissions  || codeHistory.length || 0, icon: <FiCode size={18} />,     color: 'stat-card-violet',  textColor: 'text-violet-400',  sub: 'Keep going!'   },
    { label: 'Avg. Score',         value: `${stats?.avg_ats_score  || 78}%`,            icon: <FiTrendingUp size={18} />, color: 'stat-card-emerald', textColor: 'text-emerald-400', sub: '↑ +5 from last week' },
    { label: 'Resumes Analyzed',   value: stats?.resumes_analyzed  || resumeHistory.length || 0, icon: <FiFileText size={18} />,color: 'stat-card-amber', textColor: 'text-amber-400',   sub: 'ATS optimized' },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-start justify-between mb-8 flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center text-xl font-black text-white shadow-lg">
            {avatar}
          </div>
          <div>
            <p className="text-slate-400 text-sm">Welcome back 👋</p>
            <h1 className="text-2xl font-bold text-white">{name}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{user?.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {stats?.total_score && (
            <div className="flex items-center gap-2 glass-card px-4 py-2 text-amber-400 text-sm font-bold">
              <FiStar size={14} /> {stats.total_score.toLocaleString()} pts
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-slate-400 glass-card px-4 py-2">
            <FiCalendar size={13} />
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
        </div>
      </motion.div>

      {/* ── Stat Cards ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}
            className={`stat-card ${s.color}`}>
            <div className="flex items-start justify-between mb-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${s.textColor} bg-slate-800/50`}>
                {s.icon}
              </div>
              <span className="text-[10px] text-slate-500 font-medium">{s.sub}</span>
            </div>
            <p className={`text-3xl font-black mb-1 ${s.textColor}`} style={{ fontFamily: 'Outfit, sans-serif' }}>
              {loading ? <span className="skeleton inline-block w-12 h-8 rounded" /> : s.value}
            </p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* ── Main Grid ──────────────────────────────────────────────────────── */}
      <div className="grid lg:grid-cols-3 gap-6 mb-8">

        {/* Activity Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <FiActivity size={16} className="text-cyan-400" /> Weekly Activity
            </h3>
            <div className="flex gap-1">
              {['activity', 'skills', 'bars'].map(c => (
                <button key={c} onClick={() => setActiveChart(c)}
                  className={`text-xs px-3 py-1.5 rounded-lg capitalize transition-all ${activeChart === c ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-slate-500 hover:text-slate-300'}`}>
                  {c === 'bars' ? 'bar' : c}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeChart === 'activity' && (
              <motion.div key="activity" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activity.length ? activity : []} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gCyan" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gViolet" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(51,65,85,0.3)" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="interviews" stroke="#06b6d4" fill="url(#gCyan)" strokeWidth={2} name="Interviews" />
                    <Area type="monotone" dataKey="code" stroke="#818cf8" fill="url(#gViolet)" strokeWidth={2} name="Code Problems" />
                  </AreaChart>
                </ResponsiveContainer>
              </motion.div>
            )}
            {activeChart === 'skills' && (
              <motion.div key="skills" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={RADAR_DATA}>
                    <PolarGrid stroke="rgba(51,65,85,0.4)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Radar name="Score" dataKey="A" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.15} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </motion.div>
            )}
            {activeChart === 'bars' && (
              <motion.div key="bars" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activity.length ? activity : []} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(51,65,85,0.3)" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="code" fill="#6366f1" radius={[4,4,0,0]} name="Code" />
                    <Bar dataKey="interviews" fill="#06b6d4" radius={[4,4,0,0]} name="Interviews" />
                  </BarChart>
                </ResponsiveContainer>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Daily Challenge */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="glass-card p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <FiZap size={16} className="text-amber-400" />
            <h3 className="text-white font-semibold text-sm">Daily Challenge</h3>
            <span className="ml-auto badge badge-easy">{DAILY_CHALLENGE.difficulty}</span>
          </div>
          <div className="flex-1">
            <h4 className="text-white font-bold text-lg mb-2">{DAILY_CHALLENGE.title}</h4>
            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded">{DAILY_CHALLENGE.tag}</span>
            <p className="text-slate-400 text-xs mt-3 leading-relaxed">{DAILY_CHALLENGE.desc}</p>
          </div>
          <Link to="/coding-assistant" className="btn-primary text-sm mt-4 w-full justify-center">
            Solve Now <FiArrowRight size={14} />
          </Link>

          {/* Streak tracker */}
          <div className="mt-4 pt-4 border-t border-slate-800">
            <p className="text-slate-500 text-xs mb-2">This week's streak</p>
            <div className="flex gap-1">
              {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d, i) => (
                <div key={d} className="flex-1 flex flex-col items-center gap-1">
                  <div className={`w-full h-2 rounded-sm ${i < 5 ? 'bg-amber-500' : 'bg-slate-800'}`} />
                  <p className="text-[8px] text-slate-600">{d[0]}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── Quick Links + Achievements ─────────────────────────────────────── */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">

        {/* Quick Links */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="glass-card p-6">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <FiTarget size={16} className="text-violet-400" /> Quick Access
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_LINKS.map(q => (
              <motion.div key={q.path} whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link to={q.path}
                  className="flex flex-col items-start gap-3 p-4 rounded-xl hover:bg-slate-800/50 transition-all group border border-transparent hover:border-slate-700/50 h-full">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${q.color} flex items-center justify-center text-white shrink-0 shadow-lg group-hover:scale-110 transition-transform`}>
                    {q.icon}
                  </div>
                  <div>
                    <p className="text-white text-sm font-semibold">{q.title}</p>
                    <p className="text-slate-500 text-xs">{q.sub}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Achievements */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          className="glass-card p-6">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <FiAward size={16} className="text-amber-400" /> Achievements
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {ACHIEVEMENTS.map(a => (
              <motion.div key={a.title} whileHover={{ scale: 1.02 }} className={`p-3 rounded-xl border transition-all ${a.earned ? 'bg-amber-400/5 border-amber-500/20' : 'bg-slate-800/30 border-slate-700/30 opacity-50'}`}>
                <div className="text-2xl mb-2">{a.icon}</div>
                <p className={`text-xs font-semibold mb-0.5 ${a.earned ? 'text-white' : 'text-slate-500'}`}>{a.title}</p>
                <p className="text-[10px] text-slate-600">{a.desc}</p>
                {a.earned && <FiCheckCircle size={10} className="text-emerald-400 mt-1" />}
              </motion.div>
            ))}
          </div>
          <Link to="/leaderboard" className="mt-4 flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors">
            <FiUsers size={12} /> View Leaderboard <FiArrowRight size={12} />
          </Link>
        </motion.div>
      </div>

      {/* ── Recent Activity ─────────────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
        className="glass-card p-6">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <FiClock size={16} className="text-slate-400" /> Recent Code Submissions
        </h3>
        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
        ) : codeHistory.length > 0 ? (
          <div className="space-y-2">
            {codeHistory.slice(0, 5).map((s, i) => (
              <div key={s.id || i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-800/30 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center shrink-0">
                  <FiCode size={13} className="text-violet-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{s.title || 'Untitled'}</p>
                  <p className="text-slate-500 text-xs">{s.language} · {new Date(s.created_at).toLocaleDateString()}</p>
                </div>
                <span className={`badge text-xs ${s.status === 'Accepted' ? 'badge-easy' : 'badge-hard'}`}>{s.status || 'Saved'}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <FiCode size={32} className="text-slate-700 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">No submissions yet. Start coding!</p>
            <Link to="/coding-assistant" className="btn-primary text-xs mt-4 px-5 py-2">Open Coding Assistant</Link>
          </div>
        )}
      </motion.div>

    </div>
  )
}
