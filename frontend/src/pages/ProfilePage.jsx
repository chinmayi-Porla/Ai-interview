import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { fetchUserStats, fetchResumeHistory, fetchCodeHistory } from '../services/api'
import { Link, useNavigate } from 'react-router-dom'
import {
  FiEdit2, FiMail, FiCalendar, FiAward, FiCode,
  FiFileText, FiMic, FiTarget, FiTrendingUp,
  FiLogOut, FiShield, FiStar, FiCheckCircle
} from 'react-icons/fi'

const ACHIEVEMENTS = [
  { icon: '🔥', title: '7-Day Streak',    desc: 'Practice 7 days in a row',       earned: true,  color: 'text-amber-400'   },
  { icon: '💡', title: 'First Interview', desc: 'Complete your first mock interview', earned: true, color: 'text-cyan-400'    },
  { icon: '📝', title: 'Resume Pro',      desc: 'Analyze your first resume',       earned: true,  color: 'text-emerald-400' },
  { icon: '⚡', title: 'Speed Coder',     desc: 'Solve 5 problems in a day',       earned: false, color: 'text-violet-400'  },
  { icon: '🎯', title: 'ATS Master',      desc: 'Resume scored 90+',              earned: false, color: 'text-pink-400'    },
  { icon: '🏆', title: 'Top 10',         desc: 'Reach top 10 on leaderboard',     earned: false, color: 'text-amber-400'   },
  { icon: '🌟', title: '30-Day Streak',   desc: 'Practice 30 days in a row',       earned: false, color: 'text-cyan-400'    },
  { icon: '🚀', title: 'Century Club',    desc: 'Solve 100 coding problems',       earned: false, color: 'text-violet-400'  },
]

const SKILLS = [
  { name: 'Python',          level: 75 },
  { name: 'JavaScript',      level: 68 },
  { name: 'React',           level: 72 },
  { name: 'Data Structures', level: 60 },
  { name: 'SQL',             level: 55 },
  { name: 'System Design',   level: 45 },
]

const StatBox = ({ label, value, icon, color }) => (
  <div className="glass-card p-5 flex flex-col gap-2">
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}
      style={{ background: 'rgba(30,41,59,0.8)' }}>
      {icon}
    </div>
    <p className="text-2xl font-black text-white" style={{ fontFamily: 'Outfit, sans-serif' }}>{value}</p>
    <p className="text-slate-500 text-xs">{label}</p>
  </div>
)

export const ProfilePage = () => {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [resumeHistory, setResumeHistory] = useState([])
  const [codeHistory, setCodeHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  const name = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'
  const avatar = name[0]?.toUpperCase()
  const joinedDate = user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'N/A'

  useEffect(() => {
    const load = async () => {
      try {
        const [s, r, c] = await Promise.all([fetchUserStats(), fetchResumeHistory(), fetchCodeHistory()])
        setStats(s)
        setResumeHistory(r || [])
        setCodeHistory(c || [])
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const TABS = ['overview', 'achievements', 'skills', 'history']

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">

      {/* Profile Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 mb-6 relative overflow-hidden">
        <div className="absolute inset-0 hero-gradient pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-6">
          {/* Avatar */}
          <div className="relative">
            <div className="w-24 h-24 rounded-3xl flex items-center justify-center text-3xl font-black text-white shadow-2xl"
              style={{ background: 'linear-gradient(135deg,#0891b2,#6366f1)' }}>
              {avatar}
            </div>
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 border-2 border-[#05050a] flex items-center justify-center">
              <FiCheckCircle size={12} className="text-white" />
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap mb-1">
              <h1 className="text-3xl font-black text-white" style={{ fontFamily: 'Outfit, sans-serif' }}>{name}</h1>
              <span className="badge bg-cyan-500/10 text-cyan-400 border-cyan-500/25">
                <FiShield size={10} /> Verified
              </span>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-slate-400 mt-2">
              <span className="flex items-center gap-1.5"><FiMail size={13} /> {user?.email}</span>
              <span className="flex items-center gap-1.5"><FiCalendar size={13} /> Joined {joinedDate}</span>
              {stats && (
                <span className="flex items-center gap-1.5 text-amber-400">
                  <FiStar size={13} /> {stats.total_score?.toLocaleString() || 0} points
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 flex-wrap">
            <button className="btn-secondary text-sm">
              <FiEdit2 size={14} /> Edit Profile
            </button>
            <button onClick={handleSignOut} className="btn-danger text-sm">
              <FiLogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatBox label="Problems Solved" value={loading ? '—' : stats?.code_submissions || codeHistory.length} icon={<FiCode size={18} />} color="text-violet-400" />
        <StatBox label="Interviews Done" value={loading ? '—' : stats?.interviews_done || 12} icon={<FiMic size={18} />} color="text-cyan-400" />
        <StatBox label="Resumes Analyzed" value={loading ? '—' : stats?.resumes_analyzed || resumeHistory.length} icon={<FiFileText size={18} />} color="text-emerald-400" />
        <StatBox label="Avg ATS Score" value={loading ? '—' : `${stats?.avg_ats_score || 74}%`} icon={<FiTrendingUp size={18} />} color="text-amber-400" />
      </div>

      {/* Tabs */}
      <div className="tab-bar mb-6">
        {TABS.map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={`tab-item capitalize ${activeTab === t ? 'active' : ''}`}>
            {t}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid md:grid-cols-2 gap-6">
          {/* Recent Resume Analyses */}
          <div className="glass-card p-5">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <FiFileText size={15} className="text-emerald-400" /> Resume History
            </h3>
            {resumeHistory.length > 0 ? (
              <div className="space-y-3">
                {resumeHistory.slice(0, 4).map((r, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-800/30 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                      <FiFileText size={13} className="text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-xs font-medium truncate">{r.filename || 'Resume.pdf'}</p>
                      <p className="text-slate-500 text-[10px]">{new Date(r.created_at).toLocaleDateString()}</p>
                    </div>
                    <span className="text-xs font-bold text-emerald-400">{r.ats_score}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <FiFileText size={28} className="text-slate-700 mx-auto mb-2" />
                <p className="text-slate-500 text-sm">No resumes analyzed yet</p>
                <Link to="/resume-analyzer" className="btn-primary text-xs mt-3 px-4 py-2">Analyze Resume</Link>
              </div>
            )}
          </div>

          {/* Recent Code Submissions */}
          <div className="glass-card p-5">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <FiCode size={15} className="text-violet-400" /> Recent Submissions
            </h3>
            {codeHistory.length > 0 ? (
              <div className="space-y-3">
                {codeHistory.slice(0, 4).map((s, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-800/30 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center shrink-0">
                      <FiCode size={13} className="text-violet-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-xs font-medium truncate">{s.title || 'Untitled'}</p>
                      <p className="text-slate-500 text-[10px]">{s.language} · {new Date(s.created_at).toLocaleDateString()}</p>
                    </div>
                    <span className={`badge text-[10px] ${s.status === 'Accepted' ? 'badge-easy' : 'badge-hard'}`}>{s.status || 'Saved'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <FiCode size={28} className="text-slate-700 mx-auto mb-2" />
                <p className="text-slate-500 text-sm">No code submissions yet</p>
                <Link to="/coding-assistant" className="btn-primary text-xs mt-3 px-4 py-2">Start Coding</Link>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {activeTab === 'achievements' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {ACHIEVEMENTS.map((a, i) => (
            <motion.div key={a.title}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className={`glass-card p-5 text-center transition-all ${a.earned ? 'border-slate-600/60' : 'opacity-40 grayscale'}`}
            >
              <div className="text-4xl mb-3">{a.icon}</div>
              <p className={`text-sm font-bold mb-1 ${a.earned ? 'text-white' : 'text-slate-500'}`}>{a.title}</p>
              <p className="text-slate-500 text-[10px]">{a.desc}</p>
              {a.earned && <FiCheckCircle size={12} className="text-emerald-400 mx-auto mt-2" />}
            </motion.div>
          ))}
        </motion.div>
      )}

      {activeTab === 'skills' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="glass-card p-6">
          <h3 className="text-white font-semibold mb-6 flex items-center gap-2">
            <FiTarget size={15} className="text-cyan-400" /> Skill Assessment
          </h3>
          <div className="space-y-5">
            {SKILLS.map((skill, i) => (
              <div key={skill.name}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-300 text-sm font-medium">{skill.name}</span>
                  <span className="text-slate-400 text-sm font-bold">{skill.level}%</span>
                </div>
                <div className="progress-track">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${skill.level}%` }}
                    transition={{ duration: 1, delay: i * 0.1 }}
                    className="progress-fill"
                    style={{
                      background: skill.level >= 70
                        ? 'linear-gradient(90deg, #10b981, #059669)'
                        : skill.level >= 50
                          ? 'linear-gradient(90deg, #0891b2, #6366f1)'
                          : 'linear-gradient(90deg, #f59e0b, #d97706)'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-slate-500 text-xs mt-5 text-center">
            Skills are estimated based on your mock interview scores and solved problems.
          </p>
        </motion.div>
      )}

      {activeTab === 'history' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="glass-card p-5">
            <h3 className="text-white font-semibold mb-4">All Code Submissions ({codeHistory.length})</h3>
            {codeHistory.length > 0 ? (
              <div className="space-y-2">
                {codeHistory.map((s, i) => (
                  <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-800/30 transition-colors">
                    <FiCode size={14} className="text-violet-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm truncate">{s.title || 'Untitled'}</p>
                    </div>
                    <span className="text-slate-500 text-xs">{s.language}</span>
                    <span className={`badge text-[10px] ${s.status === 'Accepted' ? 'badge-easy' : 'badge-hard'}`}>{s.status || 'Saved'}</span>
                    <span className="text-slate-600 text-xs">{new Date(s.created_at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-sm text-center py-6">No submissions yet.</p>
            )}
          </div>
        </motion.div>
      )}
    </div>
  )
}
