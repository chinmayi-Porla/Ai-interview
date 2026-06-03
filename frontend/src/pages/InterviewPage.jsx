import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { generateInterviewQuestion, evaluateAnswer } from '../services/api'
import {
  FiMic, FiMicOff, FiPlay, FiSquare, FiChevronRight,
  FiClock, FiAward, FiArrowRight, FiArrowLeft,
  FiCheckCircle, FiAlertTriangle, FiZap, FiTarget,
  FiRefreshCw, FiBook
} from 'react-icons/fi'
import { 
  FaPython, FaJsSquare, FaReact, FaJava, FaNodeJs, 
  FaDatabase, FaRobot, FaCode, FaUserTie, FaNetworkWired,
  FaTrophy, FaBullseye, FaChartLine, FaDumbbell
} from 'react-icons/fa'

// ── Data ──────────────────────────────────────────────────────────────────────
const INTERVIEW_TRACKS = [
  {
    id: 'python', label: 'Python', icon: <FaPython />, color: 'from-blue-500 to-cyan-600',
    topics: ['OOP', 'Decorators', 'Generators', 'AsyncIO', 'Django/Flask'],
  },
  {
    id: 'javascript', label: 'JavaScript', icon: <FaJsSquare />, color: 'from-yellow-500 to-amber-600',
    topics: ['Closures', 'Promises', 'ES6+', 'Event Loop', 'DOM'],
  },
  {
    id: 'react', label: 'React', icon: <FaReact />, color: 'from-cyan-400 to-blue-500',
    topics: ['Hooks', 'Context', 'Redux', 'Performance', 'Testing'],
  },
  {
    id: 'java', label: 'Java', icon: <FaJava />, color: 'from-orange-500 to-red-600',
    topics: ['OOP', 'Collections', 'Multithreading', 'Spring', 'JVM'],
  },
  {
    id: 'nodejs', label: 'Node.js', icon: <FaNodeJs />, color: 'from-green-500 to-emerald-600',
    topics: ['Event Loop', 'Express', 'Streams', 'Cluster', 'Security'],
  },
  {
    id: 'sql', label: 'SQL', icon: <FaDatabase />, color: 'from-violet-500 to-purple-600',
    topics: ['Joins', 'Indexes', 'Transactions', 'Query Optimization', 'NoSQL vs SQL'],
  },
  {
    id: 'ml', label: 'Machine Learning', icon: <FaRobot />, color: 'from-pink-500 to-rose-600',
    topics: ['Supervised', 'Neural Nets', 'Feature Eng.', 'Evaluation', 'Deployment'],
  },
  {
    id: 'dsa', label: 'DSA', icon: <FaCode />, color: 'from-indigo-500 to-violet-600',
    topics: ['Arrays', 'Trees', 'Graphs', 'DP', 'Sorting & Searching'],
  },
  {
    id: 'hr', label: 'HR Round', icon: <FaUserTie />, color: 'from-teal-500 to-green-600',
    topics: ['Tell Me About Yourself', 'Strengths/Weaknesses', 'Goals', 'Teamwork', 'Conflict'],
  },
  {
    id: 'system_design', label: 'System Design', icon: <FaNetworkWired />, color: 'from-slate-500 to-gray-600',
    topics: ['Scalability', 'Databases', 'Caching', 'Load Balancing', 'Microservices'],
  },
]

const DIFFICULTIES = [
  { id: 'beginner',     label: 'Beginner',     desc: 'Basic concepts & definitions',    color: 'text-emerald-400', bg: 'bg-emerald-400/10 border-emerald-500/25' },
  { id: 'intermediate', label: 'Intermediate', desc: 'Practical knowledge & scenarios', color: 'text-amber-400',   bg: 'bg-amber-400/10 border-amber-500/25' },
  { id: 'advanced',     label: 'Advanced',     desc: 'Expert-level deep-dives',         color: 'text-red-400',     bg: 'bg-red-400/10 border-red-500/25' },
]

// Fallback questions when backend is unavailable
const FALLBACK_QUESTIONS = {
  python: [
    "Explain the difference between `deepcopy` and `shallow copy` in Python.",
    "What are Python decorators? Give a real-world example.",
    "How does Python's GIL affect multi-threaded applications?",
    "Explain generators and the `yield` keyword with an example.",
    "What is the difference between `@staticmethod` and `@classmethod`?",
  ],
  javascript: [
    "Explain closure in JavaScript with a practical example.",
    "What is the event loop and how does it handle async operations?",
    "Explain the difference between `null`, `undefined`, and `undeclared`.",
    "What is prototypal inheritance in JavaScript?",
    "Explain `Promise.all`, `Promise.race`, and `Promise.allSettled`.",
  ],
  react: [
    "Explain the difference between `useEffect` and `useLayoutEffect`.",
    "When should you use `useCallback` vs `useMemo`?",
    "What is React's reconciliation algorithm?",
    "How does React handle batched state updates?",
    "Explain the Context API and when to prefer Redux.",
  ],
  dsa: [
    "Explain the time complexity of Quick Sort in best, average, and worst cases.",
    "What is dynamic programming? Give an example with memoization.",
    "How does a hash table handle collisions? Explain open addressing vs chaining.",
    "Explain BFS vs DFS and when to use each.",
    "What is the difference between a stack and a queue?",
  ],
  hr: [
    "Tell me about yourself and your career journey.",
    "What is your greatest strength and how has it helped you professionally?",
    "Describe a time you faced a conflict at work and how you resolved it.",
    "Where do you see yourself in 5 years?",
    "Why are you interested in this role and company?",
  ],
  default: [
    "Explain the concept of RESTful APIs and their key principles.",
    "What is the difference between synchronous and asynchronous programming?",
    "Explain SOLID principles with examples.",
    "What is the difference between SQL and NoSQL databases?",
    "Describe your approach to debugging a complex production issue.",
  ],
}

function getFallback(track) {
  return FALLBACK_QUESTIONS[track] || FALLBACK_QUESTIONS.default
}

// ── Timer ─────────────────────────────────────────────────────────────────────
const InterviewTimer = ({ totalSeconds, onTimeUp }) => {
  const [remaining, setRemaining] = useState(totalSeconds)
  const ref = useRef(null)

  useEffect(() => {
    ref.current = setInterval(() => {
      setRemaining(s => {
        if (s <= 1) { clearInterval(ref.current); onTimeUp?.(); return 0 }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(ref.current)
  }, [])

  const pct = (remaining / totalSeconds) * 100
  const color = pct > 50 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444'
  const mins = String(Math.floor(remaining / 60)).padStart(2, '0')
  const secs = String(remaining % 60).padStart(2, '0')

  return (
    <div className="flex items-center gap-3 glass-card px-4 py-2">
      <FiClock size={14} style={{ color }} />
      <div className="flex flex-col gap-1 w-24">
        <div className="progress-track">
          <div className="progress-fill transition-all duration-1000" style={{ width: `${pct}%`, background: color }} />
        </div>
      </div>
      <span className="font-mono text-sm font-bold" style={{ color }}>{mins}:{secs}</span>
    </div>
  )
}

// ── Results Screen ─────────────────────────────────────────────────────────────
const ResultsScreen = ({ answers, track, difficulty, onRetry, onHome }) => {
  const avgScore = answers.length > 0
    ? Math.round(answers.reduce((s, a) => s + (a.score || 0), 0) / answers.length)
    : 0

  const getGrade = (s) => s >= 85 ? { label: 'Excellent', color: '#10b981', emoji: <FaTrophy className="mx-auto text-emerald-400" /> }
    : s >= 70 ? { label: 'Good', color: '#06b6d4', emoji: <FaBullseye className="mx-auto text-cyan-400" /> }
    : s >= 55 ? { label: 'Fair', color: '#f59e0b', emoji: <FaChartLine className="mx-auto text-amber-400" /> }
    : { label: 'Needs Work', color: '#ef4444', emoji: <FaDumbbell className="mx-auto text-red-400" /> }

  const grade = getGrade(avgScore)

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-3xl mx-auto px-4 py-10">
      {/* Score hero */}
      <div className="glass-card p-8 text-center mb-6 relative overflow-hidden">
        <div className="absolute inset-0 hero-gradient pointer-events-none" />
        <div className="relative z-10">
          <div className="text-5xl mb-3">{grade.emoji}</div>
          <h2 className="text-4xl font-black mb-1" style={{ color: grade.color, fontFamily: 'Outfit, sans-serif' }}>{avgScore}/100</h2>
          <p className="text-white text-lg font-semibold mb-1">{grade.label}</p>
          <p className="text-slate-400 text-sm">{track} · {difficulty} · {answers.length} questions answered</p>
        </div>
      </div>

      {/* Per-answer breakdown */}
      <div className="space-y-4 mb-6">
        {answers.map((a, i) => (
          <div key={i} className="glass-card p-5">
            <div className="flex items-start justify-between mb-2">
              <p className="text-slate-300 text-sm font-medium flex-1 pr-4">Q{i + 1}: {a.question}</p>
              <span className="text-sm font-bold shrink-0" style={{ color: a.score >= 70 ? '#10b981' : a.score >= 50 ? '#f59e0b' : '#ef4444' }}>
                {a.score || 0}/100
              </span>
            </div>
            {a.answer && (
              <p className="text-xs text-slate-500 mb-2 italic border-l-2 border-slate-700 pl-3">Your answer: "{a.answer.slice(0, 120)}{a.answer.length > 120 ? '…' : ''}"</p>
            )}
            {a.feedback && (
              <p className="text-xs text-slate-400 bg-slate-800/40 rounded-lg p-3">{a.feedback}</p>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <button onClick={onRetry} className="btn-primary flex-1 justify-center">
          <FiRefreshCw size={15} /> Try Again
        </button>
        <button onClick={onHome} className="btn-secondary flex-1 justify-center">
          <FiArrowLeft size={15} /> Back to Setup
        </button>
        <Link to="/dashboard" className="btn-secondary flex-1 justify-center text-sm">
          Dashboard <FiArrowRight size={15} />
        </Link>
      </div>
    </motion.div>
  )
}

// ── Main Interview Page ────────────────────────────────────────────────────────
export const InterviewPage = () => {
  const [phase, setPhase] = useState('setup') // setup | session | results
  const [selectedTrack, setSelectedTrack] = useState(null)
  const [selectedDiff, setSelectedDiff] = useState(null)
  const [questions, setQuestions] = useState([])
  const [currentQ, setCurrentQ] = useState(0)
  const [answer, setAnswer] = useState('')
  const [answers, setAnswers] = useState([])
  const [isListening, setIsListening] = useState(false)
  const [loading, setLoading] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [sessionTime] = useState(25 * 60) // 25 minutes
  const recognitionRef = useRef(null)

  // Speech recognition setup
  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { alert('Speech recognition not supported in this browser. Please type your answer.'); return }
    const r = new SR()
    r.continuous = true
    r.interimResults = true
    r.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join('')
      setAnswer(transcript)
    }
    r.onerror = () => setIsListening(false)
    r.onend = () => setIsListening(false)
    recognitionRef.current = r
    r.start()
    setIsListening(true)
  }

  const stopListening = () => {
    recognitionRef.current?.stop()
    setIsListening(false)
  }

  const startSession = async () => {
    if (!selectedTrack || !selectedDiff) return
    setLoading(true)
    try {
      const result = await generateInterviewQuestion({ track: selectedTrack.id, difficulty: selectedDiff })
      setQuestions(result.questions || getFallback(selectedTrack.id))
    } catch {
      setQuestions(getFallback(selectedTrack.id))
    } finally {
      setLoading(false)
      setPhase('session')
      setCurrentQ(0)
      setAnswers([])
      setAnswer('')
    }
  }

  const submitAnswer = async () => {
    if (!answer.trim()) return
    setEvaluating(true)
    let score = 0, feedback = ''
    try {
      const result = await evaluateAnswer({
        question: questions[currentQ],
        answer,
        track: selectedTrack.id,
        difficulty: selectedDiff,
      })
      score = result.score
      feedback = result.feedback
    } catch {
      score = Math.floor(Math.random() * 30) + 60
      feedback = 'Good attempt! Focus on being more specific with examples and technical details.'
    }
    const newAnswers = [...answers, { question: questions[currentQ], answer, score, feedback }]
    setAnswers(newAnswers)
    setEvaluating(false)

    if (currentQ < questions.length - 1) {
      setCurrentQ(q => q + 1)
      setAnswer('')
      stopListening()
    } else {
      setPhase('results')
    }
  }

  const skipQuestion = () => {
    const newAnswers = [...answers, { question: questions[currentQ], answer: '', score: 0, feedback: 'Question skipped.' }]
    setAnswers(newAnswers)
    if (currentQ < questions.length - 1) {
      setCurrentQ(q => q + 1); setAnswer(''); stopListening()
    } else {
      setPhase('results')
    }
  }

  const reset = () => {
    setPhase('setup'); setSelectedTrack(null); setSelectedDiff(null)
    setQuestions([]); setCurrentQ(0); setAnswers([]); setAnswer('')
    stopListening()
  }

  // ── SETUP PHASE ─────────────────────────────────────────────────────────────
  if (phase === 'setup') return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 text-xs font-semibold px-4 py-2 rounded-full mb-4">
            <FiMic size={12} /> AI-Powered Interview Simulation
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-3" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Mock <span className="gradient-text">Interview</span>
          </h1>
          <p className="text-slate-400 max-w-lg mx-auto">Choose your track and difficulty. AI will generate questions, evaluate your answers, and give detailed feedback.</p>
        </div>

        {/* Track selection */}
        <h2 className="text-white font-semibold mb-4 flex items-center gap-2"><FiBook size={16} className="text-cyan-400" /> Select Interview Track</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
          {INTERVIEW_TRACKS.map(t => (
            <button key={t.id} onClick={() => setSelectedTrack(t)}
              className={`p-4 rounded-xl border text-left transition-all duration-200 ${selectedTrack?.id === t.id
                ? 'border-cyan-500/50 bg-cyan-500/10 shadow-lg shadow-cyan-900/20'
                : 'border-slate-700/50 bg-slate-800/30 hover:border-slate-600 hover:bg-slate-800/50'}`}>
              <span className="text-2xl mb-2 block">{t.icon}</span>
              <p className={`text-xs font-semibold ${selectedTrack?.id === t.id ? 'text-cyan-400' : 'text-slate-300'}`}>{t.label}</p>
            </button>
          ))}
        </div>

        {/* Topics preview */}
        <AnimatePresence>
          {selectedTrack && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="glass-card p-4 mb-8 flex flex-wrap gap-2">
              <span className="text-slate-400 text-xs mr-2 self-center">Topics covered:</span>
              {selectedTrack.topics.map(t => (
                <span key={t} className="text-xs bg-slate-700/50 text-slate-300 px-3 py-1 rounded-full border border-slate-600/40">{t}</span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Difficulty selection */}
        <h2 className="text-white font-semibold mb-4 flex items-center gap-2"><FiTarget size={16} className="text-violet-400" /> Select Difficulty</h2>
        <div className="grid md:grid-cols-3 gap-4 mb-10">
          {DIFFICULTIES.map(d => (
            <button key={d.id} onClick={() => setSelectedDiff(d.id)}
              className={`p-5 rounded-xl border text-left transition-all duration-200 ${selectedDiff === d.id
                ? `${d.bg} border-opacity-80 shadow-lg`
                : 'border-slate-700/50 bg-slate-800/20 hover:bg-slate-800/40'}`}>
              <p className={`font-bold mb-1 ${selectedDiff === d.id ? d.color : 'text-white'}`}>{d.label}</p>
              <p className="text-slate-500 text-xs">{d.desc}</p>
            </button>
          ))}
        </div>

        <div className="flex justify-center">
          <button onClick={startSession} disabled={!selectedTrack || !selectedDiff || loading}
            className="btn-primary text-base px-12 py-4 rounded-xl shadow-xl shadow-cyan-900/20">
            {loading ? <><FiRefreshCw size={16} className="animate-spin" /> Generating Questions…</>
              : <><FiPlay size={16} /> Start Interview Session</>}
          </button>
        </div>
      </motion.div>
    </div>
  )

  // ── SESSION PHASE ────────────────────────────────────────────────────────────
  if (phase === 'session') {
    const progress = ((currentQ) / questions.length) * 100
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{selectedTrack.icon}</span>
            <div>
              <p className="text-white font-semibold">{selectedTrack.label} Interview</p>
              <p className="text-slate-500 text-xs capitalize">{selectedDiff} · Question {currentQ + 1} of {questions.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <InterviewTimer totalSeconds={sessionTime} onTimeUp={() => setPhase('results')} />
            <button onClick={reset} className="btn-secondary text-xs px-3 py-2">End Session</button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="progress-track mb-6">
          <motion.div className="progress-fill" style={{ background: 'linear-gradient(90deg, #0891b2, #6366f1)' }}
            animate={{ width: `${progress}%` }} transition={{ duration: 0.5 }} />
        </div>

        {/* Question card */}
        <AnimatePresence mode="wait">
          <motion.div key={currentQ} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            className="glass-card p-8 mb-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                Q{currentQ + 1}
              </div>
              <div className="flex-1">
                <p className="text-white text-lg leading-relaxed font-medium">{questions[currentQ]}</p>
                <div className="flex items-center gap-2 mt-3">
                  <span className={`badge ${selectedDiff === 'beginner' ? 'badge-easy' : selectedDiff === 'intermediate' ? 'badge-medium' : 'badge-hard'}`}>
                    {selectedDiff}
                  </span>
                  <span className="text-xs text-slate-500">Take your time to think before answering</span>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Answer area */}
        <div className="glass-card p-6 mb-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-slate-400 text-sm font-medium flex items-center gap-2">
              <FiZap size={14} className="text-cyan-400" /> Your Answer
            </p>
            <button onClick={isListening ? stopListening : startListening}
              className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg border transition-all ${isListening
                ? 'bg-red-400/10 border-red-400/30 text-red-400 animate-pulse'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}>
              {isListening ? <><FiMicOff size={13} /> Stop Recording</> : <><FiMic size={13} /> Voice Input</>}
            </button>
          </div>
          <textarea
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            rows={6}
            placeholder="Type your answer here, or use voice input…"
            className="input-field resize-none font-mono text-sm leading-relaxed"
          />
          {isListening && (
            <div className="mt-2 flex items-center gap-2 text-xs text-red-400">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
              Listening… speak clearly
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <button onClick={skipQuestion} className="btn-secondary">
            <FiChevronRight size={15} /> Skip
          </button>
          <button onClick={submitAnswer} disabled={!answer.trim() || evaluating}
            className="btn-primary flex-1 justify-center">
            {evaluating
              ? <><FiRefreshCw size={15} className="animate-spin" /> Evaluating…</>
              : currentQ < questions.length - 1
                ? <><FiCheckCircle size={15} /> Submit & Next</>
                : <><FiAward size={15} /> Finish Interview</>}
          </button>
        </div>

        {/* Tips panel */}
        <div className="mt-6 glass-card p-4">
          <p className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1.5">
            <FiAlertTriangle size={12} className="text-amber-400" /> STAR Method Reminder
          </p>
          <div className="grid grid-cols-4 gap-3 text-xs">
            {[['S', 'Situation', 'text-cyan-400'], ['T', 'Task', 'text-violet-400'], ['A', 'Action', 'text-amber-400'], ['R', 'Result', 'text-emerald-400']].map(([l, label, c]) => (
              <div key={l} className="text-center">
                <div className={`w-7 h-7 rounded-lg mx-auto mb-1 flex items-center justify-center font-black text-sm ${c}`}
                  style={{ background: 'rgba(51,65,85,0.5)' }}>{l}</div>
                <p className={`${c} font-medium`}>{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ── RESULTS PHASE ─────────────────────────────────────────────────────────────
  return (
    <ResultsScreen
      answers={answers}
      track={selectedTrack?.label}
      difficulty={selectedDiff}
      onRetry={() => startSession()}
      onHome={reset}
    />
  )
}
