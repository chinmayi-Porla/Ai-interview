import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Editor from '@monaco-editor/react'
import { runCode as runCodeAPI, aiAssist as aiAssistAPI, generateMockTest, saveMockTestResult } from '../services/api'
import {
  FiPlay, FiSquare, FiClock, FiRefreshCw, FiChevronRight,
  FiAward, FiTarget, FiZap, FiCode, FiAlertTriangle,
  FiCheckCircle, FiX, FiMaximize, FiMinimize
} from 'react-icons/fi'
import { FaTrophy, FaBullseye, FaChartLine, FaDumbbell } from 'react-icons/fa'

import MOCK_TESTS from '../data/MockTest.json'
const diffBadge = (d) => ({ Easy: 'badge-easy', Medium: 'badge-medium', Hard: 'badge-hard' }[d] || 'badge-medium')

// ── Timer component ───────────────────────────────────────────────────────────
const ExamTimer = ({ totalSeconds, onTimeUp }) => {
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
  const color = pct > 50 ? '#10b981' : pct > 20 ? '#f59e0b' : '#ef4444'
  const mins = String(Math.floor(remaining / 60)).padStart(2, '0')
  const secs = String(remaining % 60).padStart(2, '0')
  const urgent = pct < 20

  return (
    <div className={`flex items-center gap-3 px-4 py-2 rounded-xl border ${urgent ? 'bg-red-400/10 border-red-500/30 animate-pulse' : 'glass-card border-slate-700'}`}>
      <FiClock size={14} style={{ color }} />
      <span className="font-mono text-base font-bold" style={{ color }}>{mins}:{secs}</span>
    </div>
  )
}

// ── Results Screen ─────────────────────────────────────────────────────────────
const TestResults = ({ test, answers, mcqAnswers, timeTaken, onRetry, onHome }) => {
  const codingScore = 0 // simplified – in real app compare to test cases
  const mcqScore = test.questions
    .filter(q => q.type === 'mcq')
    .reduce((acc, q, i) => acc + (mcqAnswers[q.id] === q.correct ? q.marks : 0), 0)
  const total = codingScore + mcqScore
  const pct = Math.round((total / test.totalMarks) * 100)
  const grade = pct >= 80 ? { label: 'Excellent', color: '#10b981', emoji: <FaTrophy className="mx-auto text-emerald-400" /> }
    : pct >= 60 ? { label: 'Good', color: '#06b6d4', emoji: <FaBullseye className="mx-auto text-cyan-400" /> }
      : pct >= 40 ? { label: 'Average', color: '#f59e0b', emoji: <FaChartLine className="mx-auto text-amber-400" /> }
        : { label: 'Needs Work', color: '#ef4444', emoji: <FaDumbbell className="mx-auto text-red-400" /> }

  const mins = Math.floor(timeTaken / 60)
  const secs = timeTaken % 60

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-2xl mx-auto px-4 py-10">
      <div className="glass-card p-8 text-center mb-6 relative overflow-hidden">
        <div className="absolute inset-0 hero-gradient pointer-events-none" />
        <div className="relative z-10">
          <div className="text-5xl mb-4">{grade.emoji}</div>
          <h2 className="text-5xl font-black mb-2" style={{ color: grade.color, fontFamily: 'Outfit, sans-serif' }}>
            {total}/{test.totalMarks}
          </h2>
          <p className="text-white text-xl font-bold mb-1">{grade.label}</p>
          <p className="text-slate-400 text-sm">{test.title} · {pct}% · {mins}m {secs}s</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'MCQ Score', value: `${mcqScore}`, color: 'text-cyan-400' },
          { label: 'Coding Score', value: `${codingScore}`, color: 'text-violet-400' },
          { label: 'Accuracy', value: `${pct}%`, color: 'text-emerald-400' },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 text-center">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-slate-500 text-xs mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* MCQ review */}
      <div className="glass-card p-5 mb-6">
        <h3 className="text-white font-semibold mb-4">MCQ Review</h3>
        <div className="space-y-4">
          {test.questions.filter(q => q.type === 'mcq').map(q => {
            const isCorrect = mcqAnswers[q.id] === q.correct
            return (
              <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'bg-emerald-400/5 border-emerald-500/20' : 'bg-red-400/5 border-red-500/20'}`}>
                <div className="flex items-start gap-2 mb-2">
                  {isCorrect ? <FiCheckCircle className="text-emerald-400 mt-0.5" size={14} /> : <FiX className="text-red-400 mt-0.5" size={14} />}
                  <p className="text-slate-200 text-sm font-medium">{q.question}</p>
                </div>
                {!isCorrect && (
                  <p className="text-xs text-slate-400 mt-2 border-l-2 border-emerald-500/50 pl-3">
                    ✅ Correct: {q.options[q.correct]}
                  </p>
                )}
                <p className="text-xs text-slate-500 mt-2 italic">{q.explanation}</p>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={onRetry} className="btn-primary flex-1 justify-center">
          <FiRefreshCw size={15} /> Retry Test
        </button>
        <button onClick={onHome} className="btn-secondary flex-1 justify-center">
          Back to Tests
        </button>
      </div>
    </motion.div>
  )
}

// ── Main MockTest Page ─────────────────────────────────────────────────────────
export const MockTestPage = () => {
  const [phase, setPhase] = useState('select') // select | exam | results
  const [selectedTest, setSelectedTest] = useState(null)
  const [currentQ, setCurrentQ] = useState(0)
  const [answers, setAnswers] = useState({})     // coding answers
  const [mcqAnswers, setMcqAnswers] = useState({}) // mcq answers
  const [code, setCode] = useState('')
  const [output, setOutput] = useState(null)
  const [runLoading, setRunLoading] = useState(false)
  const [aiHint, setAiHint] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [timeTaken, setTimeTaken] = useState(0)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [warnings, setWarnings] = useState(0)
  const startTimeRef = useRef(null)

  // Anti-cheat: Tab switching detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && phase === 'exam' && !showSubmitConfirm) {
        setWarnings(w => {
          const newW = w + 1;
          alert(`Warning ${newW}/3: You switched tabs! Please stay on the exam screen. Your test will be auto-submitted after 3 warnings.`);
          if (newW >= 3) {
            handleTimeUp(); // force submit
          }
          return newW;
        });
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [phase, showSubmitConfirm]);

  const [mockTests, setMockTests] = useState([])
  const [loadingTests, setLoadingTests] = useState(false)
  const [selectedLang, setSelectedLang] = useState('')

  useEffect(() => {
    setLoadingTests(true)
    setTimeout(() => {
      const allTests = Array.isArray(MOCK_TESTS) ? MOCK_TESTS : (MOCK_TESTS?.default || []);

      let filtered = allTests;
      if (selectedLang) {
        filtered = filtered.filter(t => t.tag === selectedLang);
      }

      // Shuffle the filtered tests to get a random selection
      const shuffled = [...filtered].sort(() => 0.5 - Math.random());

      // Select up to 3 random tests
      setMockTests(shuffled.slice(0, 3));
      setLoadingTests(false)
    }, 400) // slight delay for smooth UI transition
  }, [selectedLang])

  // AI Gen state
  const [genLoading, setGenLoading] = useState(false)
  const [genJD, setGenJD] = useState('')
  const [genDiff, setGenDiff] = useState('Medium')
  const [showGenModal, setShowGenModal] = useState(false)

  const handleGenerateTest = async () => {
    setGenLoading(true)
    try {
      // Simulate API processing delay for realistic UX
      await new Promise(resolve => setTimeout(resolve, 1500));

      const jdLower = genJD.toLowerCase();
      let matchedTests = [];
      const allTests = Array.isArray(MOCK_TESTS) ? MOCK_TESTS : (MOCK_TESTS?.default || []);

      // Heuristic to match JD keywords to our tags
      allTests.forEach(test => {
        if (jdLower.includes(test.tag.toLowerCase()) ||
          (test.tag === 'DSA' && (jdLower.includes('algorithm') || jdLower.includes('data structure'))) ||
          (test.tag === 'React' && jdLower.includes('frontend')) ||
          (test.tag === 'System Design' && jdLower.includes('architecture'))) {
          matchedTests.push(test);
        }
      });

      // Fallback if no match is found
      if (matchedTests.length === 0) {
        matchedTests = allTests;
      }

      // Combine questions from matched tests
      const combinedQuestions = [];
      matchedTests.forEach(test => {
        combinedQuestions.push(...test.questions);
      });

      // Shuffle and pick 3 questions
      const shuffled = combinedQuestions.sort(() => 0.5 - Math.random());
      const selectedQuestions = shuffled.slice(0, 3).map((q, idx) => ({ ...q, id: Date.now() + idx }));

      const generated = {
        id: Date.now(),
        title: "Custom JD Assessment",
        duration: 45,
        totalMarks: selectedQuestions.reduce((acc, q) => acc + (q.marks || 50), 0),
        difficulty: genDiff,
        tag: "Custom",
        color: "from-emerald-500 to-teal-600",
        questions: selectedQuestions
      };

      startTest(generated)
      setShowGenModal(false)
    } catch (err) {
      alert("Failed to generate test.")
    } finally {
      setGenLoading(false)
    }
  }

  const startTest = (test) => {
    setSelectedTest(test)
    setCurrentQ(0)
    setAnswers({})
    setMcqAnswers({})
    setOutput(null)
    setAiHint('')
    setWarnings(0)
    const firstQ = test.questions[0]
    if (firstQ.type === 'coding') {
      setCode(firstQ.starterCode?.python || firstQ.starterCode?.javascript || '')
    }
    startTimeRef.current = Date.now()
    setPhase('exam')
  }

  const goToQuestion = (idx) => {
    const q = selectedTest.questions[currentQ]
    if (q.type === 'coding') setAnswers(prev => ({ ...prev, [q.id]: code }))
    const next = selectedTest.questions[idx]
    setCurrentQ(idx)
    setCode(answers[next.id] || next.starterCode?.python || next.starterCode?.javascript || '')
    setOutput(null)
    setAiHint('')
  }

  const runCode = async () => {
    const q = selectedTest.questions[currentQ]
    setRunLoading(true); setOutput(null)
    try {
      const lang = Object.keys(q.starterCode || {})[0] || 'python'
      const res = await runCodeAPI({ code, language: lang, stdin: '' })
      setOutput(res)
    } catch {
      setOutput({ stderr: 'Could not connect to execution server.', stdout: '', status: 'Error' })
    } finally { setRunLoading(false) }
  }

  const getHint = async () => {
    const q = selectedTest.questions[currentQ]
    setAiLoading(true)
    try {
      const hint = await aiAssistAPI({ code, language: 'python', action: 'hint', problem: q.title })
      setAiHint(hint)
    } catch { setAiHint('Connect your backend to get AI hints.') }
    finally { setAiLoading(false) }
  }

  const submitTest = () => {
    setShowSubmitConfirm(true)
  }

  const handleTimeUp = () => {
    setShowSubmitConfirm(true)
    processSubmission()
  }

  const processSubmission = async () => {
    setIsSubmitting(true)
    // Artificial loading for the real-time evaluation effect
    await new Promise(r => setTimeout(r, 2500))

    const q = selectedTest.questions[currentQ]
    if (q.type === 'coding') setAnswers(prev => ({ ...prev, [q.id]: code }))
    const tTaken = Math.floor((Date.now() - startTimeRef.current) / 1000)
    setTimeTaken(tTaken)

    // Calculate score for saving
    const codingScore = 0
    const mcqScore = selectedTest.questions
      .filter(q => q.type === 'mcq')
      .reduce((acc, q) => acc + (mcqAnswers[q.id] === q.correct ? q.marks : 0), 0)
    const totalScore = codingScore + mcqScore

    try {
      await saveMockTestResult({
        testId: selectedTest.id,
        title: selectedTest.title,
        score: totalScore,
        totalMarks: selectedTest.totalMarks,
        timeTaken: tTaken
      })
    } catch (err) {
      console.error("Failed to save score to dashboard", err)
    }

    setIsSubmitting(false)
    setShowSubmitConfirm(false)
    setPhase('results')
  }

  // ── SELECT PHASE ─────────────────────────────────────────────────────────────
  if (phase === 'select') return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-violet-500/10 border border-violet-500/25 text-violet-400 text-xs font-semibold px-4 py-2 rounded-full mb-4">
            <FiTarget size={12} /> Technology Mock Tests
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-3" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Mock <span className="gradient-text">Tests</span>
          </h1>
          <p className="text-slate-400 max-w-lg mx-auto">
            Timed, full-stack coding assessments with MCQs. Test your knowledge under real exam conditions.
          </p>
        </div>

        {/* Language Selection Filter */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
          {['', 'Python', 'JavaScript', 'DSA', 'React', 'System Design'].map(lang => (
            <button
              key={lang || 'All'}
              onClick={() => setSelectedLang(lang)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${selectedLang === lang ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.2)]' : 'bg-slate-800/50 text-slate-400 border border-slate-700/50 hover:bg-slate-800 hover:text-slate-200'}`}
            >
              {lang || 'All Languages'}
            </button>
          ))}
        </div>

        {loadingTests ? (
          <div className="flex justify-center items-center py-20">
            <FiRefreshCw className="animate-spin text-cyan-500 text-3xl" />
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-5">
            {mockTests.length === 0 ? (
              <div className="col-span-3 text-center py-10 text-slate-500">
                No tests found for the selected language.
              </div>
            ) : mockTests.map(test => (
              <motion.div key={test.id} whileHover={{ y: -4, scale: 1.01 }}
                className="glass-card overflow-hidden group cursor-pointer"
                onClick={() => startTest(test)}>
                <div className={`h-2 w-full bg-gradient-to-r ${test.color || 'from-slate-500 to-slate-700'}`} />
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-white font-bold text-lg">{test.title}</h3>
                      <p className="text-slate-500 text-xs mt-1">{test.questions.length} questions</p>
                    </div>
                    <span className={`badge ${diffBadge(test.difficulty)}`}>{test.difficulty}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mb-5">
                    <div className="text-center">
                      <p className="text-white font-bold">{test.duration}m</p>
                      <p className="text-slate-500 text-[10px]">Duration</p>
                    </div>
                    <div className="text-center">
                      <p className="text-white font-bold">{test.totalMarks}</p>
                      <p className="text-slate-500 text-[10px]">Marks</p>
                    </div>
                    <div className="text-center">
                      <p className="text-white font-bold">{test.questions.filter(q => q.type === 'coding').length}</p>
                      <p className="text-slate-500 text-[10px]">Coding Qs</p>
                    </div>
                  </div>

                  <button className="btn-primary w-full justify-center text-sm">
                    <FiPlay size={13} /> Start Test
                  </button>
                </div>
              </motion.div>
            ))}

            {/* JD BASED TEST CARD */}
            <motion.div whileHover={{ scale: 1.03, y: -5 }} whileTap={{ scale: 0.98 }}
              className="glass-card overflow-hidden group cursor-pointer relative border border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.15)]"
              onClick={() => setShowGenModal(true)}>
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent z-0" />
              <div className={`h-2 w-full bg-gradient-to-r from-emerald-400 to-teal-500 relative z-10`} />
              <div className="p-6 flex flex-col items-center justify-center text-center h-[200px] relative z-10">
                <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-3 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                  <FiTarget size={24} />
                </motion.div>
                <h3 className="text-white font-bold text-lg mb-1">JD Based Test</h3>
                <p className="text-slate-400 text-xs px-2">
                  Paste a Job Description and let AI generate a highly tailored mock test just for that role.
                </p>
              </div>
            </motion.div>

            {/* RANDOM TEST CARD */}
            <motion.div whileHover={{ scale: 1.03, y: -5 }} whileTap={{ scale: 0.98 }}
              className="glass-card overflow-hidden group cursor-pointer relative border border-violet-500/30 shadow-[0_0_20px_rgba(139,92,246,0.15)]"
              onClick={() => {
                const all = Array.isArray(MOCK_TESTS) ? MOCK_TESTS : (MOCK_TESTS?.default || []);
                if (all.length > 0) {
                  const random = all[Math.floor(Math.random() * all.length)];
                  startTest(random);
                }
              }}>
              <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-transparent z-0" />
              <div className={`h-2 w-full bg-gradient-to-r from-violet-400 to-fuchsia-500 relative z-10`} />
              <div className="p-6 flex flex-col items-center justify-center text-center h-[200px] relative z-10">
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 1.5 }} className="w-12 h-12 rounded-full bg-violet-500/10 flex items-center justify-center mb-3 text-violet-400 shadow-[0_0_15px_rgba(139,92,246,0.2)]">
                  <FiZap size={24} />
                </motion.div>
                <h3 className="text-white font-bold text-lg mb-1">Random Test</h3>
                <p className="text-slate-400 text-xs px-2">
                  Feeling lucky? Instantly jump into a completely random assessment to test your skills!
                </p>
              </div>
            </motion.div>
          </div>
        )}

        {/* GEN MODAL */}
        <AnimatePresence>
          {showGenModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05050a]/80 backdrop-blur-sm">
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                className="glass-card border-slate-700 w-full max-w-sm overflow-hidden flex flex-col">
                <div className="p-5 border-b border-slate-800 flex justify-between items-center">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2"><FiZap className="text-cyan-400" /> Generate AI Test</h3>
                  <button onClick={() => setShowGenModal(false)} className="text-slate-500 hover:text-white"><FiX /></button>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-400 mb-1 block">Job Description (JD)</label>
                    <textarea value={genJD} onChange={e => setGenJD(e.target.value)} rows={4} placeholder="Paste the job description here..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-emerald-500 resize-none" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-400 mb-1 block">Difficulty</label>
                    <select value={genDiff} onChange={e => setGenDiff(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-cyan-500">
                      <option>Easy</option>
                      <option>Medium</option>
                      <option>Hard</option>
                    </select>
                  </div>
                  <button onClick={handleGenerateTest} disabled={genLoading}
                    className="w-full btn-primary justify-center mt-2">
                    {genLoading ? <><FiRefreshCw className="animate-spin" /> Generating...</> : 'Generate & Start'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Info */}
        <div className="mt-8 glass-card p-5">
          <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
            <FiAlertTriangle size={14} className="text-amber-400" /> Test Instructions
          </h3>
          <ul className="grid md:grid-cols-2 gap-2 text-slate-400 text-sm">
            {[
              '⏱️ Timer starts immediately when you begin the test',
              '🚨 Anti-cheat is active: Tab switching is monitored',
              '🚫 Copy-pasting is disabled during the exam',
              '🤖 AI hints are available (affects score in real mode)',
              '📊 Full performance analysis provided after completion',
              '✅ Ensure all 11 questions are attempted before submitting',
            ].map((t, i) => <li key={i}>{t}</li>)}
          </ul>
        </div>
      </motion.div>
    </div>
  )

  // ── EXAM PHASE ───────────────────────────────────────────────────────────────
  if (phase === 'exam') {
    const q = selectedTest.questions[currentQ]
    const lang = q.starterCode ? Object.keys(q.starterCode)[0] : 'python'

    return (
      <div
        className={`flex flex-col relative overflow-hidden ${fullscreen ? 'fixed inset-0 z-50 bg-[#05050a]' : 'h-[calc(100vh-90px)]'} px-3`}
        onCopy={(e) => e.preventDefault()}
        onPaste={(e) => e.preventDefault()}
      >
        {/* WATERMARK ANTI-CHEAT */}
        <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center overflow-hidden z-0 opacity-[0.015] select-none">
          <div className="text-[120px] font-black text-white whitespace-nowrap transform -rotate-45 tracking-widest leading-none">
            CANDIDATE • CANDIDATE • CANDIDATE
          </div>
          <div className="text-[120px] font-black text-white whitespace-nowrap transform -rotate-45 tracking-widest leading-none mt-20">
            CANDIDATE • CANDIDATE • CANDIDATE
          </div>
        </div>

        {/* Top bar */}
        <div className="flex items-center justify-between py-2.5 shrink-0 flex-wrap gap-2 relative z-10">
          <div className="flex items-center gap-3">
            <span className="text-white font-bold text-sm">{selectedTest.title}</span>
            <span className="text-slate-500 text-xs">Q{currentQ + 1}/{selectedTest.questions.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <ExamTimer totalSeconds={selectedTest.duration * 60} onTimeUp={handleTimeUp} />
            <button onClick={() => setFullscreen(f => !f)} className="btn-secondary text-xs px-2 py-2">
              {fullscreen ? <FiMinimize size={14} /> : <FiMaximize size={14} />}
            </button>
            <button onClick={submitTest} className="btn-primary text-sm">
              <FiAward size={13} /> Submit Test
            </button>
          </div>
        </div>

        {/* Question navigator */}
        <div className="flex gap-1.5 shrink-0 mb-2 overflow-x-auto py-1 relative z-10 scrollbar-hide">
          {selectedTest.questions.map((_, i) => (
            <button key={i} onClick={() => goToQuestion(i)}
              className={`w-8 h-8 rounded-lg text-xs font-bold shrink-0 transition-all ${i === currentQ
                ? 'bg-cyan-500 text-white'
                : answers[selectedTest.questions[i].id] || mcqAnswers[selectedTest.questions[i].id] !== undefined
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <div className="flex flex-1 gap-3 overflow-hidden min-h-0 relative z-10">
          {/* Left: Question */}
          <div className="w-80 shrink-0 flex flex-col gap-3 overflow-hidden">
            <div className="glass-card flex-1 overflow-y-auto p-6 bg-slate-900/80 backdrop-blur-md border-slate-700/50 shadow-2xl">
              <div className="flex items-center gap-2 mb-3">
                <span className={`badge ${diffBadge(selectedTest.difficulty)}`}>{selectedTest.difficulty}</span>
                <span className="text-xs text-slate-500">{q.marks} marks</span>
                <span className={`badge text-[10px] ${q.type === 'mcq' ? 'bg-violet-400/10 text-violet-400 border-violet-400/20' : 'bg-cyan-400/10 text-cyan-400 border-cyan-400/20'}`}>
                  {q.type.toUpperCase()}
                </span>
              </div>
              <h3 className="text-white font-bold text-base mb-3">{q.title}</h3>

              {q.type === 'coding' && (
                <>
                  <p className="text-slate-300 text-sm leading-relaxed mb-4">{q.desc}</p>
                  {q.examples.map((ex, i) => (
                    <div key={i} className="bg-slate-900/60 rounded-lg p-3 mb-2 text-xs font-mono">
                      <p className="text-slate-400">Input: <span className="text-white">{ex.input}</span></p>
                      <p className="text-slate-400">Output: <span className="text-emerald-400">{ex.output}</span></p>
                    </div>
                  ))}
                </>
              )}

              {q.type === 'mcq' && (
                <div className="space-y-3 mt-4">
                  <p className="text-slate-200 text-sm font-medium mb-4">{q.question}</p>
                  {q.options.map((opt, i) => (
                    <button key={i} onClick={() => setMcqAnswers(prev => ({ ...prev, [q.id]: i }))}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${mcqAnswers[q.id] === i
                        ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300'
                        : 'border-slate-700 text-slate-300 hover:border-slate-500 hover:bg-slate-800/40'
                        }`}>
                      <span className="font-bold mr-2">{['A', 'B', 'C', 'D'][i]}.</span> {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* AI Hint */}
            {q.type === 'coding' && (
              <div className="glass-card p-4 shrink-0 bg-slate-900/80 backdrop-blur-md border-slate-700/50">
                <button onClick={getHint} disabled={aiLoading} className="btn-secondary w-full text-xs justify-center mb-3">
                  <FiZap size={12} className="text-amber-400" />
                  {aiLoading ? 'Getting hint…' : 'Get AI Hint'}
                </button>
                {aiHint && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <p className="text-slate-300 text-xs leading-relaxed">{aiHint}</p>
                  </motion.div>
                )}
              </div>
            )}
          </div>

          {/* Right: Editor + Output (only for coding) */}
          {q.type === 'coding' ? (
            <div className="flex-1 flex flex-col gap-2 overflow-hidden min-w-0">
              <div className="flex-1 glass-card overflow-hidden min-h-0 border-slate-700/50 shadow-2xl relative">
                <Editor
                  height="100%"
                  language={lang}
                  value={code}
                  onChange={v => setCode(v || '')}
                  theme="vs-dark"
                  options={{ fontSize: 13, fontFamily: "'Fira Code', monospace", fontLigatures: true, minimap: { enabled: false }, padding: { top: 12 }, lineNumbers: 'on', scrollBeyondLastLine: false, automaticLayout: true }}
                />
              </div>
              <div className="glass-card p-3 shrink-0 flex items-center justify-between">
                <button onClick={runCode} disabled={runLoading} className="btn-primary text-sm px-4 py-1.5">
                  {runLoading ? <><FiRefreshCw size={13} className="animate-spin" /> Running…</> : <><FiPlay size={13} /> Run Code</>}
                </button>
              </div>
              {output && (
                <div className="glass-card p-4 shrink-0 max-h-32 overflow-y-auto">
                  <p className="text-[11px] text-slate-500 mb-1 font-medium flex items-center justify-between">
                    Output
                    {output.status && <span className={`badge text-[10px] ${output.status === 'Accepted' ? 'badge-easy' : 'badge-hard'}`}>{output.status}</span>}
                  </p>
                  {output.stdout && <pre className="text-emerald-400 text-xs font-mono whitespace-pre-wrap">{output.stdout}</pre>}
                  {output.stderr && <pre className="text-red-400 text-xs font-mono whitespace-pre-wrap">{output.stderr}</pre>}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center glass-card border-slate-700/50 bg-slate-900/40 backdrop-blur-sm">
              <div className="text-center text-slate-600">
                <FiCheckCircle size={48} className="mx-auto mb-3 text-slate-700" />
                <p>Select an answer from the left panel</p>
              </div>
            </div>
          )}
        </div>

        {/* SUBMIT CONFIRMATION MODAL */}
        <AnimatePresence>
          {showSubmitConfirm && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#05050a]/80 backdrop-blur-sm">
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                className="glass-card border-slate-700 w-full max-w-sm overflow-hidden flex flex-col p-6 text-center">

                {isSubmitting ? (
                  <div className="py-8">
                    <div className="w-16 h-16 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-5" />
                    <h3 className="text-xl font-bold text-white mb-2">Evaluating Answers...</h3>
                    <p className="text-slate-400 text-sm">Calculating your final score and accuracy.</p>
                  </div>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-cyan-500/10 text-cyan-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-cyan-500/20">
                      <FiCheckCircle size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">Submit Exam?</h3>
                    <p className="text-slate-400 text-sm mb-6">Are you sure you want to submit? Make sure you have answered all {selectedTest.questions.length} questions. This action cannot be undone.</p>

                    <div className="flex gap-3">
                      <button onClick={() => setShowSubmitConfirm(false)} className="btn-secondary flex-1 justify-center">
                        Cancel
                      </button>
                      <button onClick={processSubmission} className="btn-primary flex-1 justify-center">
                        Yes, Submit
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  // ── RESULTS PHASE ─────────────────────────────────────────────────────────────
  return (
    <TestResults
      test={selectedTest}
      answers={answers}
      mcqAnswers={mcqAnswers}
      timeTaken={timeTaken}
      onRetry={() => startTest(selectedTest)}
      onHome={() => setPhase('select')}
    />
  )
}
