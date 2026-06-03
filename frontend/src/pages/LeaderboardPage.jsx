import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { fetchLeaderboard } from '../services/api'
import { useAuth } from '../context/AuthContext'
import {
  FiAward, FiTrendingUp, FiCode, FiMic, FiZap,
  FiRefreshCw, FiTarget, FiStar
} from 'react-icons/fi'
import { FaTrophy, FaMedal, FaFire } from 'react-icons/fa'

const TABS = [
  { id: 'overall',    label: 'Overall',    icon: <FiAward size={14} /> },
  { id: 'coding',     label: 'Coding',     icon: <FiCode size={14} /> },
  { id: 'interview',  label: 'Interview',  icon: <FiMic size={14} /> },
]

const RANK_COLORS = ['text-amber-400', 'text-slate-300', 'text-amber-600']
const RANK_GLOWS  = [
  'shadow-amber-500/20 border-amber-500/30',
  'shadow-slate-400/10 border-slate-600/30',
  'shadow-amber-700/10 border-amber-700/30',
]

const RankBadge = ({ rank }) => {
  if (rank === 1) return <div className="text-2xl"><FaTrophy className="text-amber-400" /></div>
  if (rank === 2) return <div className="text-2xl"><FaMedal className="text-slate-300" /></div>
  if (rank === 3) return <div className="text-2xl"><FaMedal className="text-amber-600" /></div>
  return (
    <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 font-bold text-sm">
      {rank}
    </div>
  )
}

const PodiumCard = ({ entry, highlight }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: entry.rank * 0.1 }}
    className={`glass-card p-6 text-center relative overflow-hidden flex flex-col items-center gap-3
      ${highlight ? 'border-amber-500/30 shadow-lg shadow-amber-500/10' : ''}`}
  >
    {highlight && (
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent pointer-events-none" />
    )}
    <div className="text-4xl">{entry.badge}</div>
    <div
      className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white shadow-xl"
      style={{ background: 'linear-gradient(135deg,#0891b2,#6366f1)' }}
    >
      {entry.avatar}
    </div>
    <div>
      <p className="text-white font-bold text-lg leading-tight">{entry.name}</p>
      <p className={`text-sm font-bold mt-0.5 ${RANK_COLORS[entry.rank - 1] || 'text-slate-400'}`}>
        #{entry.rank}
      </p>
    </div>
    <div className="grid grid-cols-3 gap-3 w-full text-center mt-2">
      <div>
        <p className="text-cyan-400 font-black text-lg">{entry.score.toLocaleString()}</p>
        <p className="text-slate-500 text-[10px]">Score</p>
      </div>
      <div>
        <p className="text-violet-400 font-black text-lg">{entry.problems}</p>
        <p className="text-slate-500 text-[10px]">Problems</p>
      </div>
      <div>
        <p className="text-amber-400 font-black text-lg">{entry.streak}</p>
        <p className="text-slate-500 text-[10px]">Streak</p>
      </div>
    </div>
  </motion.div>
)

export const LeaderboardPage = () => {
  const { user } = useAuth()
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overall')
  const [refreshing, setRefreshing] = useState(false)

  const load = async () => {
    try {
      const data = await fetchLeaderboard()
      setLeaderboard(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { load() }, [])

  const refresh = () => { setRefreshing(true); load() }

  const top3 = leaderboard.slice(0, 3)
  const rest  = leaderboard.slice(3)

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
        <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs font-semibold px-4 py-2 rounded-full mb-4">
          <FiAward size={12} /> Global Leaderboard
        </div>
        <h1 className="text-4xl md:text-5xl font-black mb-3" style={{ fontFamily: 'Outfit, sans-serif' }}>
          Top <span className="gradient-text">Performers</span>
        </h1>
        <p className="text-slate-400 max-w-lg mx-auto">
          Compete with the best. Solve more problems, ace more interviews, and climb the ranks.
        </p>
      </motion.div>

      {/* Tabs + Refresh */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div className="tab-bar flex-1 max-w-sm">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`tab-item flex items-center gap-1.5 ${activeTab === t.id ? 'active' : ''}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <button onClick={refresh} disabled={refreshing}
          className="btn-secondary text-sm px-4 py-2">
          <FiRefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1,2,3,4,5].map(i => <div key={i} className="skeleton h-16 rounded-2xl" />)}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>

            {/* Podium — top 3 */}
            {top3.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                {/* 2nd place */}
                {top3[1] && (
                  <div className="md:mt-8">
                    <PodiumCard entry={top3[1]} highlight={false} />
                  </div>
                )}
                {/* 1st place */}
                {top3[0] && (
                  <PodiumCard entry={top3[0]} highlight={true} />
                )}
                {/* 3rd place */}
                {top3[2] && (
                  <div className="md:mt-14">
                    <PodiumCard entry={top3[2]} highlight={false} />
                  </div>
                )}
              </div>
            )}

            {/* Rest of the list */}
            <div className="glass-card overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-white font-semibold flex items-center gap-2">
                  <FiTrendingUp size={15} className="text-cyan-400" /> Rankings
                </h3>
                <p className="text-slate-500 text-xs">{leaderboard.length} participants</p>
              </div>

              <div className="divide-y divide-slate-800/60">
                {rest.map((entry, i) => (
                  <motion.div
                    key={entry.rank}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-slate-800/30 transition-colors group"
                  >
                    <RankBadge rank={entry.rank} />

                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0"
                      style={{ background: 'linear-gradient(135deg,#0891b2,#6366f1)' }}
                    >
                      {entry.avatar}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-white font-semibold text-sm truncate">{entry.name}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-[11px] text-slate-500 flex items-center gap-1">
                          <FiCode size={10} /> {entry.problems} solved
                        </span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1">
                          <FiMic size={10} /> {entry.interviews} interviews
                        </span>
                        <span className="text-[11px] text-amber-500 flex items-center gap-1">
                          <FaFire /> {entry.streak}d streak
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-cyan-400 font-black text-lg">{entry.score.toLocaleString()}</p>
                      <p className="text-slate-500 text-[10px]">points</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* User's position card */}
            {user && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
                className="mt-6 glass-card p-5 border-cyan-500/20 bg-cyan-500/5">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white"
                    style={{ background: 'linear-gradient(135deg,#0891b2,#6366f1)' }}>
                    {(user?.user_metadata?.full_name || user?.email || 'U')[0].toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-semibold text-sm">
                      {user?.user_metadata?.full_name || user?.email?.split('@')[0]} (You)
                    </p>
                    <p className="text-slate-500 text-xs">Keep practicing to climb the leaderboard!</p>
                  </div>
                  <div className="flex items-center gap-2 text-cyan-400 text-sm font-semibold">
                    <FiTarget size={14} /> Not ranked yet
                  </div>
                </div>
              </motion.div>
            )}

            {/* CTA Section */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
              className="mt-8 glass-card p-6 text-center">
              <FiStar size={28} className="text-amber-400 mx-auto mb-3" />
              <h3 className="text-white font-bold mb-2">Want to reach the top?</h3>
              <p className="text-slate-400 text-sm mb-5">
                Solve daily challenges, complete mock interviews, and build your streak to earn points.
              </p>
              <div className="flex gap-3 justify-center flex-wrap">
                <a href="/coding-assistant" className="btn-primary text-sm">
                  <FiCode size={14} /> Start Coding
                </a>
                <a href="/mock-interview" className="btn-secondary text-sm">
                  <FiMic size={14} /> Practice Interview
                </a>
              </div>
            </motion.div>

          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}
