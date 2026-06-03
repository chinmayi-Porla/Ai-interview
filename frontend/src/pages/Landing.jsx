import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAuthModal } from '../context/AuthModalContext'
import {
  FiMic, FiCode, FiFileText, FiZap, FiAward, FiTrendingUp,
  FiCheckCircle, FiArrowRight, FiStar, FiUsers, FiTarget
} from 'react-icons/fi'
import { BrainCircuit } from 'lucide-react'
import heroVideo from '../assets/vecteezy_circuit-data-neural-network-ai-technology-cloud-computing_9167287.mp4'

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 32 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] },
})

const FEATURES = [
  {
    icon: <FiMic size={28} />,
    title: 'AI Mock Interviews',
    desc: 'Practice with AI interviewers for Python, Java, React, ML, DSA, HR & System Design. Get real-time scoring and feedback.',
    gradient: 'from-cyan-500 to-blue-600',
    glow: 'rgba(8,145,178,0.25)',
    path: '/mock-interview',
    tags: ['Voice-based', 'Timer', 'STAR Method'],
  },
  {
    icon: <FiCode size={28} />,
    title: 'Advanced Coding Assistant',
    desc: 'LeetCode-style coding environment with Monaco Editor, multi-language support, AI hints, debug help & complexity analysis.',
    gradient: 'from-violet-500 to-purple-600',
    glow: 'rgba(99,102,241,0.25)',
    path: '/coding-assistant',
    tags: ['Monaco Editor', 'Judge0', 'AI Review'],
  },
  {
    icon: <FiFileText size={28} />,
    title: 'ATS Resume Analyzer',
    desc: 'Upload your resume and get an ATS score, keyword match analysis, AI suggestions, JD-based builder and job navigation.',
    gradient: 'from-emerald-500 to-teal-600',
    glow: 'rgba(16,185,129,0.25)',
    path: '/resume-analyzer',
    tags: ['ATS Score', 'JD Matcher', 'PDF Export'],
  },
]

const STATS = [
  { value: '50K+', label: 'Active Users', icon: <FiUsers size={18} /> },
  { value: '2M+', label: 'Interviews Done', icon: <FiMic size={18} /> },
  { value: '95%', label: 'Placement Rate', icon: <FiTrendingUp size={18} /> },
  { value: '500+', label: 'Coding Problems', icon: <FiCode size={18} /> },
]

const PERKS = [
  'AI-generated interview questions tailored to your role',
  'Real-time answer evaluation and confidence scoring',
  'ATS-optimized resume builder from job descriptions',
  'Multi-language code execution via Judge0',
  'Daily challenges, streaks & achievement badges',
  'Company-specific interview preparation sets',
]

const TESTIMONIALS = [
  { name: 'Mamtha.', role: 'Manager @ TechCorp', text: 'The AI mock interviews gave me the confidence I needed. Landed my dream job after 3 weeks of practice!', rating: 5 },
  { name: 'Pradeep D.', role: 'Director @ TechCorp', text: 'Resume analyzer found 12 missing keywords I had no idea about. My callback rate doubled!', rating: 5 },
  { name: 'Mahender K.', role: 'Manager @ TechCorp', text: 'The coding assistant is like having a senior engineer beside you 24/7. Incredible AI hints!', rating: 5 },
]

export const Landing = () => {
  const { user } = useAuth()
  const { openModal } = useAuthModal()

  const handleCTA = (path) => {
    if (!user) openModal(path)
  }

  return (
    <div className="min-h-screen overflow-x-hidden">

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section className="relative flex flex-col items-center justify-center text-center px-4 pt-32 pb-24 overflow-hidden">

        {/* Background Video */}
        <motion.div
          initial={{ scale: 1.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 2, ease: "easeOut" }}
          className="absolute inset-0 w-full h-full pointer-events-none z-0">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-screen"
          >
            <source src={heroVideo} type="video/mp4" />
          </video>
          {/* Dark overlay to ensure text remains readable */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b101e]/50 via-[#0b101e]/30 to-[#0b101e]" />
        </motion.div>

        {/* Background orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <motion.div
            animate={{ x: [0, 50, -30, 0], y: [0, -40, 20, 0], scale: [1, 1.1, 0.9, 1] }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-20 blur-3xl"
            style={{ background: 'radial-gradient(circle, #0891b2, transparent)' }} />
          <motion.div
            animate={{ x: [0, -60, 40, 0], y: [0, 50, -30, 0], scale: [1, 1.2, 0.8, 1] }}
            transition={{ duration: 20, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute top-1/3 right-1/4 w-80 h-80 rounded-full opacity-15 blur-3xl"
            style={{ background: 'radial-gradient(circle, #6366f1, transparent)' }} />
        </div>

        <motion.div {...fadeUp(0)} className="relative z-10 max-w-5xl">
          <div className="inline-flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 text-xs font-semibold px-4 py-2 rounded-full mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            AI-Powered Career Preparation Platform
            <FiZap size={12} />
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 100, damping: 20, delay: 0.2 }}
            className="text-5xl md:text-7xl font-black tracking-tight mb-6 leading-[1.05]" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Ace Every{' '}
            <span className="gradient-text">Interview.</span>
            <br />
            Land Your{' '}
            <span className="gradient-text">Dream Job.</span>
          </motion.h1>

          <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            The only platform you need — AI mock interviews, LeetCode-style coding practice,
            and ATS resume analysis all in one intelligent ecosystem.
          </p>

          <div className="flex flex-wrap gap-4 justify-center">
            {user ? (
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link to="/dashboard" className="btn-primary text-base px-8 py-3 rounded-xl block">
                  Go to Dashboard <FiArrowRight size={18} />
                </Link>
              </motion.div>
            ) : (
              <>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link to="/login?signup=true"
                    className="btn-primary text-base px-8 py-3 rounded-xl shadow-lg shadow-cyan-900/30 block">
                    Start Free — No Credit Card <FiArrowRight size={18} />
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <button onClick={() => handleCTA('/mock-interview')}
                    className="btn-secondary text-base px-8 py-3 rounded-xl block">
                    Try Mock Interview
                  </button>
                </motion.div>
              </>
            )}
          </div>

          <p className="mt-5 text-xs text-slate-600">
            Trusted by 50,000+ candidates at top companies worldwide
          </p>
        </motion.div>
      </section>

      {/* ── STATS ──────────────────────────────────────────────────────────── */}
      <section className="px-4 py-12">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map((s, i) => (
            <motion.div key={s.label} {...fadeUp(0.1 * i)}
              whileHover={{ scale: 1.05, y: -5, boxShadow: "0px 10px 30px rgba(6, 182, 212, 0.15)" }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="glass-card p-5 text-center cursor-default group relative overflow-hidden">

              <div className="absolute inset-0 bg-gradient-to-t from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

              <motion.div
                whileHover={{ rotate: 10, scale: 1.2 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="flex justify-center mb-3 text-cyan-400 relative z-10">
                {s.icon}
              </motion.div>

              <p className="text-3xl font-black gradient-text mb-1 relative z-10" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {s.value}
              </p>
              <p className="text-xs text-slate-500 font-medium relative z-10 group-hover:text-cyan-400 transition-colors">
                {s.label}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ───────────────────────────────────────────────────────── */}
      <section id="features" className="px-4 py-20 max-w-6xl mx-auto">
        <motion.div {...fadeUp(0)} className="text-center mb-14">
          <p className="text-cyan-400 text-sm font-semibold mb-3 tracking-widest uppercase">Platform Modules</p>
          <h2 className="text-4xl md:text-5xl font-black mb-4" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Everything You Need to{' '}
            <span className="gradient-text">Get Hired</span>
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto">Three powerful AI modules built to take you from preparation to placement.</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} {...fadeUp(0.1 * i)}
              className="glass-card p-7 group cursor-pointer relative overflow-hidden"
              style={{ '--glow': f.glow }}
              onClick={() => handleCTA(f.path)}
              whileHover={{ y: -8, scale: 1.02 }}
              transition={{ type: "spring", bounce: 0.4, duration: 0.6 }}>

              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: `radial-gradient(ellipse 80% 60% at 50% 0%, ${f.glow}, transparent)` }} />

              <motion.div
                whileHover={{ rotate: [0, -10, 10, -10, 0], scale: 1.1 }}
                transition={{ duration: 0.5 }}
                className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${f.gradient} flex items-center justify-center text-white mb-5 shadow-lg`}>
                {f.icon}
              </motion.div>

              <h3 className="text-xl font-bold text-white mb-3">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-5">{f.desc}</p>

              <div className="flex flex-wrap gap-2 mb-5">
                {f.tags.map(t => (
                  <span key={t} className="text-[11px] bg-slate-800/80 border border-slate-700/60 text-slate-400 px-2.5 py-1 rounded-full">{t}</span>
                ))}
              </div>

              <div className="flex items-center gap-1 text-cyan-400 text-sm font-semibold group-hover:gap-2 transition-all">
                {user ? <Link to={f.path}>Get Started</Link> : <span>Get Started</span>}
                <FiArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── PERKS ──────────────────────────────────────────────────────────── */}
      <section className="px-4 py-20 bg-gradient-to-b from-transparent via-slate-900/20 to-transparent">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <motion.div {...fadeUp(0)}>
            <p className="text-violet-400 text-sm font-semibold mb-3 tracking-widest uppercase">Why AI Prep?</p>
            <h2 className="text-4xl font-black mb-6" style={{ fontFamily: 'Outfit, sans-serif' }}>
              Built for <span className="gradient-text">Serious</span> Candidates
            </h2>
            <p className="text-slate-400 mb-8 leading-relaxed">
              Stop wasting time on scattered resources. Our platform brings everything into one premium, AI-powered platform.
            </p>
            <ul className="space-y-3">
              {PERKS.map((p, i) => (
                <motion.li key={i} {...fadeUp(0.05 * i)} className="flex items-start gap-3 text-sm text-slate-300">
                  <FiCheckCircle className="text-emerald-400 mt-0.5 shrink-0" size={16} />
                  {p}
                </motion.li>
              ))}
            </ul>
            <div className="mt-8">
              <Link to="/login?signup=true" className="btn-primary">
                Start Free Today <FiArrowRight size={16} />
              </Link>
            </div>
          </motion.div>

          {/* Visual card stack */}
          <div className="relative hidden md:block">
            {/* Top Card (Interview) */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
              whileHover={{ y: -10, rotate: 2 }}
              className="glass-card p-6 absolute -top-4 -right-4 w-64 border border-violet-500/20 shadow-lg shadow-violet-900/10 z-10">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                  <FiTarget className="text-white" size={18} />
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">Interview Score</p>
                  <p className="text-slate-500 text-xs">System Design Round</p>
                </div>
              </div>
              <div className="text-4xl font-black gradient-text" style={{ fontFamily: 'Outfit, sans-serif' }}>92/100</div>
              <p className="text-emerald-400 text-xs mt-1">↑ Top 5% of candidates</p>
            </motion.div>

            {/* Bottom Card (ATS) */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 200, delay: 0.4 }}
              whileHover={{ y: -10, rotate: -2 }}
              className="glass-card p-6 mt-12 border border-cyan-500/20 shadow-lg shadow-cyan-900/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                  <FiAward className="text-white" size={18} />
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">ATS Score</p>
                  <p className="text-slate-500 text-xs">Resume Analysis</p>
                </div>
              </div>
              <div className="flex gap-4">
                {[{ l: 'ATS', v: 88, c: '#06b6d4' }, { l: 'Keywords', v: 75, c: '#818cf8' }, { l: 'Format', v: 95, c: '#34d399' }].map(s => (
                  <div key={s.l} className="flex-1">
                    <p className="text-xs text-slate-500 mb-1">{s.l}</p>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${s.v}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1, delay: 0.8 }}
                        className="h-full rounded-full"
                        style={{ background: s.c }}
                      />
                    </div>
                    <p className="text-xs font-bold mt-1" style={{ color: s.c }}>{s.v}%</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ───────────────────────────────────────────────────── */}
      <section className="px-4 py-20 max-w-6xl mx-auto">
        <motion.div {...fadeUp(0)} className="text-center mb-12">
          <p className="text-cyan-400 text-sm font-semibold mb-3 tracking-widest uppercase">Success Stories</p>
          <h2 className="text-4xl font-black" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Loved by <span className="gradient-text">Top Candidates</span>
          </h2>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <motion.div key={t.name} {...fadeUp(0.1 * i)} className="glass-card p-6">
              <div className="flex gap-1 mb-4">
                {Array(t.rating).fill(0).map((_, j) => (
                  <FiStar key={j} size={14} className="text-amber-400 fill-current" style={{ fill: '#fbbf24' }} />
                ))}
              </div>
              <p className="text-slate-300 text-sm leading-relaxed mb-5 italic">"{t.text}"</p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center text-white text-sm font-bold">
                  {t.name[0]}
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">{t.name}</p>
                  <p className="text-slate-500 text-xs">{t.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────────────────────── */}
      <section className="px-4 pb-24">
        <motion.div {...fadeUp(0)} className="max-w-3xl mx-auto glass-card p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 hero-gradient pointer-events-none" />
          <div className="relative z-10">
            <BrainCircuit className="w-12 h-12 text-cyan-400 mx-auto mb-4" />
            <h2 className="text-4xl font-black mb-4" style={{ fontFamily: 'Outfit, sans-serif' }}>
              Ready to <span className="gradient-text">Get Hired?</span>
            </h2>
            <p className="text-slate-400 mb-8">Join 50,000+ candidates who landed their dream jobs with us.</p>
            <Link to="/login?signup=true" className="btn-primary text-base px-10 py-3.5 rounded-xl shadow-xl shadow-cyan-900/30">
              Create Free Account <FiArrowRight size={18} />
            </Link>
          </div>
        </motion.div>
      </section>

    </div>
  )
}
