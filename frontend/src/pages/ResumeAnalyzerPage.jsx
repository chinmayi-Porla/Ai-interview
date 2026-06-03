import { useState, useCallback, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar'
import 'react-circular-progressbar/dist/styles.css'
import {
  FiUploadCloud, FiFile, FiCheckCircle, FiAlertTriangle, FiXCircle,
  FiZap, FiRefreshCw, FiChevronRight, FiBriefcase, FiTarget, FiAward,
  FiBookOpen, FiLayout, FiKey
} from 'react-icons/fi'
import { analyzeResume } from '../services/api'

const AnalysisLoadingScreen = () => {
  const [currentStep, setCurrentStep] = useState(0)
  const steps = [
    "Parsing your CV",
    "Analyzing your experience",
    "Extracting your skills",
    "Generating recommendations"
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep(prev => (prev < steps.length - 1 ? prev + 1 : prev))
    }, 1500)
    return () => clearInterval(interval)
  }, [])

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col md:flex-row gap-6 max-w-5xl mx-auto my-8">
      {/* Left panel simulating the score overview */}
      <div className="glass-card p-8 w-full md:w-[35%] flex flex-col bg-[#0f172a] border-slate-700/50 relative overflow-hidden">
        <h3 className="text-white font-semibold text-lg text-center mb-8">Your Score</h3>
        <div className="flex justify-center mb-8">
          <div className="w-28 h-28 rounded-full border-4 border-slate-700 border-t-indigo-500 animate-spin" />
        </div>
        <div className="w-full space-y-5">
          {['CONTENT', 'SECTION', 'ATS ESSENTIALS', 'TAILORING'].map(label => (
            <div key={label} className="flex justify-between items-center">
              <span className="text-[11px] text-slate-400 font-bold tracking-wider">{label}</span>
              <div className="w-10 h-4 bg-slate-800 rounded-full animate-pulse" />
            </div>
          ))}
        </div>
        <button className="btn-secondary w-full mt-8 opacity-50 cursor-not-allowed justify-center text-sm py-2">
          Unlock Full Report
        </button>
      </div>
      
      {/* Right panel simulating the steps */}
      <div className="glass-card p-10 w-full md:w-[65%] flex flex-col justify-center bg-[#f8fafc]/5 border-slate-700/50">
        <div className="space-y-10 pl-4 border-l-2 border-slate-800 ml-4 relative">
          {steps.map((step, index) => {
            const isCompleted = currentStep > index;
            const isCurrent = currentStep === index;
            return (
              <div key={step} className="flex items-center gap-6 relative">
                {/* Step circle overlapping the border */}
                <div className={`absolute -left-[29px] w-6 h-6 rounded-full flex items-center justify-center bg-[#05050a] 
                  ${isCompleted ? 'text-indigo-500' : isCurrent ? 'text-indigo-400' : 'text-slate-600'}`}>
                  {isCompleted ? (
                    <FiCheckCircle size={22} className="bg-white rounded-full text-indigo-600" />
                  ) : isCurrent ? (
                    <div className="w-5 h-5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-slate-700" />
                  )}
                </div>
                <span className={`text-xl font-medium transition-colors ${isCompleted || isCurrent ? 'text-slate-200' : 'text-slate-600'}`}>
                  {step}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}

const scoreColor = (s) =>
  s >= 80 ? '#10b981' : s >= 60 ? '#0891b2' : s >= 40 ? '#f59e0b' : '#ef4444'

const statusStyle = (s) => ({
  strong:  { bar: '#10b981', text: 'text-emerald-400', bg: 'bg-emerald-400/8 border-emerald-500/25' },
  good:    { bar: '#0891b2', text: 'text-cyan-400',    bg: 'bg-cyan-400/8 border-cyan-500/25' },
  weak:    { bar: '#f59e0b', text: 'text-amber-400',   bg: 'bg-amber-400/8 border-amber-500/25' },
  missing: { bar: '#ef4444', text: 'text-red-400',     bg: 'bg-red-400/8 border-red-500/25' },
}[s] || { bar: '#6366f1', text: 'text-violet-400', bg: 'bg-violet-400/8 border-violet-500/25' })

const StatusIcon = ({ s }) => ({
  strong:  <FiCheckCircle className="text-emerald-400" size={14} />,
  good:    <FiCheckCircle className="text-cyan-400" size={14} />,
  weak:    <FiAlertTriangle className="text-amber-400" size={14} />,
  missing: <FiXCircle className="text-red-400" size={14} />,
}[s] || null)

const SECTION_ICONS = {
  keywords: <FiKey size={14} />, skills: <FiZap size={14} />,
  experience: <FiBriefcase size={14} />, format: <FiLayout size={14} />,
  education: <FiBookOpen size={14} />,
}

const ScoreRing = ({ value, label, weight }) => (
  <div className="flex flex-col items-center gap-2">
    <div className="w-20 h-20">
      <CircularProgressbar value={value} text={`${value}`}
        styles={buildStyles({ textSize: '26px', pathColor: scoreColor(value), textColor: '#f1f5f9', trailColor: 'rgba(51,65,85,0.4)', pathTransitionDuration: 1.2 })} />
    </div>
    <div className="text-center">
      <p className="text-xs text-slate-300 font-medium capitalize">{label}</p>
      {weight && <p className="text-[10px] text-slate-600">{weight}</p>}
    </div>
  </div>
)

const SectionCard = ({ name, data }) => {
  const { bar, text, bg } = statusStyle(data.status)
  return (
    <div className={`rounded-xl border p-4 ${bg}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-white font-medium text-sm capitalize">
          <StatusIcon s={data.status} />
          <span className="flex items-center gap-1.5">{SECTION_ICONS[name]} {name}</span>
          {data.weight && <span className="text-[10px] text-slate-500 ml-1">({data.weight})</span>}
        </div>
        <span className={`text-sm font-bold ${text}`}>{data.score}/100</span>
      </div>
      <div className="w-full h-1.5 bg-slate-800 rounded-full mb-2">
        <motion.div initial={{ width: 0 }} animate={{ width: `${data.score}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="h-full rounded-full" style={{ background: bar }} />
      </div>
      <p className="text-xs text-slate-400 leading-relaxed">{data.feedback}</p>
    </div>
  )
}

const TABS = ['overview', 'keywords', 'suggestions']

export const ResumeAnalyzerPage = () => {
  const [step, setStep]       = useState('jd')   // jd → upload → result
  const [jdText, setJdText]   = useState('')
  const [file, setFile]       = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState('')
  const [activeTab, setActiveTab] = useState('overview')

  const onDrop = useCallback((accepted) => {
    if (accepted[0]) { setFile(accepted[0]); setError('') }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxFiles: 1, maxSize: 5 * 1024 * 1024,
  })

  const analyze = async () => {
    if (!file) return
    setLoading(true); setError('')
    try {
      const data = await analyzeResume(file, jdText)
      setResult(data); setActiveTab('overview')
    } catch (e) {
      setError(e?.response?.data?.detail || 'Analysis failed. Make sure the backend is running.')
    } finally { setLoading(false) }
  }

  const reset = () => { setFile(null); setResult(null); setError(''); setStep('jd'); setJdText('') }

  // ── STEP 1: JD Input ────────────────────────────────────────────────────────
  if (!result) return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold px-4 py-1.5 rounded-full mb-4">
            <FiZap size={11} /> JD-Aware ATS Scoring
          </div>
          <h1 className="text-4xl font-black mb-2" style={{ fontFamily: 'Outfit, sans-serif' }}>
            Resume <span className="gradient-text">Analyzer</span>
          </h1>
          <p className="text-slate-400 text-sm">Paste a job description → upload your resume → get scored against that specific JD.</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-0 mb-8 justify-center">
          {[['1', 'Paste JD', step !== 'jd' || result], ['2', 'Upload Resume', step === 'upload' || result], ['3', 'Get Results', !!result]].map(([n, label, done], i) => (
            <div key={n} className="flex items-center">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${done ? 'bg-emerald-500/20 text-emerald-400' : i === (step === 'jd' ? 0 : 1) ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-600'}`}>
                <span className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ background: done ? '#10b981' : i === (step === 'jd' ? 0 : 1) ? '#0891b2' : '#334155', color: '#fff' }}>{done ? '✓' : n}</span>
                {label}
              </div>
              {i < 2 && <div className="w-6 h-px bg-slate-700 mx-1" />}
            </div>
          ))}
        </div>

        {/* STEP 1 – JD Input */}
        <AnimatePresence mode="wait">
          {step === 'jd' && (
            <motion.div key="jd" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <div className="glass-card p-6 mb-4">
                <h2 className="text-white font-semibold mb-1 flex items-center gap-2"><FiBriefcase className="text-cyan-400" size={16} /> Paste Job Description</h2>
                <p className="text-slate-500 text-xs mb-4">The more detailed the JD, the more accurate your score will be. You can also skip this step for a general analysis.</p>
                <textarea
                  value={jdText}
                  onChange={e => setJdText(e.target.value)}
                  rows={8}
                  placeholder="Paste the full job description here…&#10;&#10;e.g. We are looking for a Senior React Developer with 3+ years experience in TypeScript, Node.js, AWS..."
                  className="w-full bg-slate-900/60 border border-slate-700 rounded-xl px-4 py-3 text-slate-300 text-sm resize-none outline-none focus:border-slate-500 placeholder:text-slate-700 leading-relaxed"
                />
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[11px] text-slate-600">{jdText.length} characters</span>
                  {jdText.length > 50 && <span className="text-[11px] text-emerald-500">✓ Good JD length</span>}
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep('upload')} disabled={!jdText.trim()} className="btn-primary flex-1 justify-center py-3">
                  <FiChevronRight size={15} /> Continue to Upload
                </button>
                <button onClick={() => setStep('upload')} className="btn-secondary text-sm px-4">
                  Skip JD
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2 – Upload */}
          {step === 'upload' && !loading && (
            <motion.div key="upload" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              {jdText.trim() && (
                <div className="glass-card p-4 mb-4 flex items-start gap-3">
                  <FiBriefcase className="text-emerald-400 shrink-0 mt-0.5" size={15} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-400 font-medium mb-1">Job Description ready ({jdText.length} chars)</p>
                    <p className="text-xs text-slate-600 truncate">{jdText.slice(0, 120)}…</p>
                  </div>
                  <button onClick={() => setStep('jd')} className="text-slate-600 hover:text-slate-400 text-xs shrink-0">Edit</button>
                </div>
              )}

              <div {...getRootProps()}
                className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200 ${isDragActive ? 'border-emerald-400 bg-emerald-400/8' : 'border-slate-700 hover:border-slate-500 glass-card'}`}>
                <input {...getInputProps()} />
                <FiUploadCloud size={48} className={`mx-auto mb-3 ${isDragActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                {isDragActive
                  ? <p className="text-emerald-400 font-medium">Drop your resume here…</p>
                  : <>
                      <p className="text-white font-semibold mb-1">Drag & drop your resume</p>
                      <p className="text-slate-500 text-sm mb-3">or click to browse</p>
                      <span className="text-xs bg-slate-800 border border-slate-700 text-slate-400 px-3 py-1 rounded-full">PDF or DOCX · Max 5 MB</span>
                    </>
                }
              </div>

              <AnimatePresence>
                {file && (
                  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="mt-3 flex items-center gap-3 glass-card p-4">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
                      <FiFile className="text-emerald-400" size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{file.name}</p>
                      <p className="text-slate-500 text-xs">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button onClick={() => setFile(null)} className="text-slate-500 hover:text-red-400 transition-colors"><FiXCircle size={16} /></button>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && <div className="mt-3 bg-red-400/10 border border-red-400/25 text-red-400 text-sm p-3 rounded-xl">{error}</div>}

              <div className="flex gap-3 mt-4">
                <button onClick={() => setStep('jd')} className="btn-secondary text-sm px-4">← Back</button>
                <button onClick={analyze} disabled={!file || loading} className="btn-primary flex-1 justify-center py-3">
                  <FiZap size={15} /> {jdText.trim() ? 'Analyze against JD' : 'Analyze Resume'}
                </button>
              </div>
            </motion.div>
          )}

          {/* LOADING SCREEN */}
          {loading && <AnalysisLoadingScreen key="loading" />}
        </AnimatePresence>
      </motion.div>
    </div>
  )

  // ── RESULTS VIEW ──────────────────────────────────────────────────────────────
  const overall = result.overall_score ?? result.ats_score ?? 0
  const atsColor = scoreColor(overall)

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>

        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-black text-white" style={{ fontFamily: 'Outfit, sans-serif' }}>
              Analysis Report
            </h1>
            <p className="text-slate-400 text-sm mt-0.5 flex items-center gap-2">
              <FiFile size={12} /> {result.filename}
              {result.jd_provided && <span className="text-emerald-400 text-xs bg-emerald-400/10 border border-emerald-400/20 px-2 py-0.5 rounded-full">✓ JD-matched</span>}
            </p>
          </div>
          <button onClick={reset} className="btn-secondary text-sm">
            <FiRefreshCw size={13} /> New Analysis
          </button>
        </div>

        {/* Score circles row */}
        <div className="glass-card p-6 mb-5">
          <div className="flex flex-wrap gap-6 items-center justify-around">
            {/* Big overall */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-28 h-28">
                <CircularProgressbar value={overall} text={`${overall}`}
                  styles={buildStyles({ textSize: '24px', pathColor: atsColor, textColor: '#f1f5f9', trailColor: 'rgba(51,65,85,0.4)', pathTransitionDuration: 1.4 })} />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-white">Overall ATS Score</p>
                <p className="text-xs" style={{ color: atsColor }}>
                  {overall >= 80 ? 'Excellent' : overall >= 65 ? 'Good' : overall >= 45 ? 'Fair' : 'Needs Work'}
                </p>
              </div>
            </div>
            {/* Individual */}
            <ScoreRing value={result.keyword_score ?? 0} label="Keywords" weight="35%" />
            <ScoreRing value={result.skills_score ?? 0} label="Skills" weight="25%" />
            <ScoreRing value={result.experience_score ?? 0} label="Experience" weight="20%" />
            <ScoreRing value={result.format_score ?? 0} label="Format" weight="10%" />
            <ScoreRing value={result.education_score ?? 0} label="Education" weight="10%" />
          </div>

          {/* AI feedback bar */}
          {result.ai_feedback && (
            <div className="mt-5 bg-slate-800/40 border border-slate-700 rounded-xl p-3">
              <p className="text-slate-300 text-sm leading-relaxed">💡 {result.ai_feedback}</p>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-5 p-1 glass-card rounded-xl w-fit">
          {TABS.map(t => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${activeTab === t ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
              {t === 'overview' ? '📊 Overview' : t === 'keywords' ? '🔑 Keywords' : '💡 Suggestions'}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>

            {/* OVERVIEW – Section cards with WHY */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(result.sections || {}).map(([name, data]) => (
                  <SectionCard key={name} name={name} data={data} />
                ))}
              </div>
            )}

            {/* KEYWORDS */}
            {activeTab === 'keywords' && (
              <div className="grid md:grid-cols-2 gap-5">
                <div className="glass-card p-5">
                  <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                    <FiCheckCircle className="text-emerald-400" size={15} /> Matched Keywords
                    <span className="text-xs text-slate-600 font-normal ml-auto">{(result.matched_keywords || []).length} found</span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(result.matched_keywords || []).length === 0
                      ? <p className="text-slate-600 text-sm">No JD provided — submit with a JD for keyword matching.</p>
                      : (result.matched_keywords || []).map(k => (
                          <span key={k} className="text-xs bg-emerald-400/10 border border-emerald-400/25 text-emerald-300 px-2.5 py-1 rounded-full">{k}</span>
                        ))
                    }
                  </div>
                </div>
                <div className="glass-card p-5">
                  <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                    <FiXCircle className="text-red-400" size={15} /> Missing Keywords
                    <span className="text-xs text-slate-600 font-normal ml-auto">{(result.missing_keywords || []).length} gaps</span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(result.missing_keywords || []).length === 0
                      ? <p className="text-slate-600 text-sm">Great — no missing keywords detected!</p>
                      : (result.missing_keywords || []).map(k => (
                          <span key={k} className="text-xs bg-red-400/10 border border-red-400/25 text-red-300 px-2.5 py-1 rounded-full">{k}</span>
                        ))
                    }
                  </div>
                </div>
                <div className="glass-card p-5">
                  <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                    <FiTarget className="text-cyan-400" size={15} /> Matched Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(result.matched_skills || []).map(k => (
                      <span key={k} className="text-xs bg-cyan-400/10 border border-cyan-400/25 text-cyan-300 px-2.5 py-1 rounded-full">{k}</span>
                    ))}
                  </div>
                </div>
                <div className="glass-card p-5">
                  <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                    <FiAward className="text-amber-400" size={15} /> Skills to Add
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(result.missing_skills || result.skill_suggestions || []).map(k => (
                      <span key={k} className="text-xs bg-amber-400/10 border border-amber-400/25 text-amber-300 px-2.5 py-1 rounded-full">{k}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SUGGESTIONS */}
            {activeTab === 'suggestions' && (
              <div className="grid md:grid-cols-2 gap-5">
                <div className="glass-card p-5">
                  <h3 className="text-white font-semibold mb-4">🎯 AI Improvement Suggestions</h3>
                  <ul className="space-y-3">
                    {(result.ai_suggestions || []).map((s, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-slate-300">
                        <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">{i + 1}</span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-4">
                  <div className="glass-card p-5">
                    <h3 className="text-white font-semibold mb-3">✨ Tailored Professional Summary</h3>
                    <p className="text-slate-300 text-sm leading-relaxed bg-slate-800/40 border border-slate-700 rounded-xl p-3 italic">
                      "{result.professional_summary}"
                    </p>
                  </div>
                  <div className="glass-card p-5">
                    <h3 className="text-white font-semibold mb-3">🎤 Interview Tips</h3>
                    <ul className="space-y-2">
                      {(result.interview_tips || []).map((t, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                          <FiChevronRight className="text-violet-400 mt-0.5 shrink-0" size={13} /> {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
