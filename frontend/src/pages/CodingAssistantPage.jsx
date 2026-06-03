import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import { motion, AnimatePresence } from 'framer-motion'
import { runCode as runCodeAPI, aiAssist as aiAssistAPI } from '../services/api'
import { FiPlay, FiCopy, FiDownload, FiZap, FiCode, FiBook, FiClock, FiRefreshCw, FiChevronDown, FiCheck, FiSave, FiArrowLeft } from 'react-icons/fi'
import { FaPython, FaJsSquare, FaJava } from 'react-icons/fa'
import { SiCplusplus, SiC } from 'react-icons/si'

const LANGUAGES = [
  { id: 'python',     label: 'Python',     icon: <FaPython className="text-blue-400" />, defaultCode: '# Python\nprint("Hello, World!")\n\ndef two_sum(nums, target):\n    seen = {}\n    for i, n in enumerate(nums):\n        diff = target - n\n        if diff in seen:\n            return [seen[diff], i]\n        seen[n] = i\n\nprint(two_sum([2,7,11,15], 9))\n' },
  { id: 'javascript', label: 'JavaScript', icon: <FaJsSquare className="text-yellow-400" />, defaultCode: '// JavaScript\nconsole.log("Hello, World!");\n\nconst twoSum = (nums, target) => {\n  const map = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const diff = target - nums[i];\n    if (map.has(diff)) return [map.get(diff), i];\n    map.set(nums[i], i);\n  }\n};\n\nconsole.log(twoSum([2,7,11,15], 9));\n' },
  { id: 'java',       label: 'Java',       icon: <FaJava className="text-orange-400" />, defaultCode: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}\n' },
  { id: 'cpp',        label: 'C++',        icon: <SiCplusplus className="text-blue-500" />, defaultCode: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}\n' },
  { id: 'c',          label: 'C',          icon: <SiC className="text-blue-400" />, defaultCode: '#include <stdio.h>\n\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}\n' },
]

const PROBLEMS = [
  { id: 1,  title: 'Two Sum',              difficulty: 'Easy',   tag: 'Array',  acceptance: '49%', desc: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.', examples: ['Input: nums = [2,7,11,15], target = 9\nOutput: [0,1]'] },
  { id: 2,  title: 'Valid Parentheses',    difficulty: 'Easy',   tag: 'Stack',  acceptance: '41%', desc: 'Given a string s containing just the characters \'(\', \')\', \'{\', \'}\', \'[\' and \']\', determine if the input string is valid.', examples: ['Input: s = "()"\nOutput: true', 'Input: s = "()[]{}" \nOutput: true'] },
  { id: 3,  title: 'Reverse Linked List',  difficulty: 'Easy',   tag: 'LinkedList', acceptance: '73%', desc: 'Given the head of a singly linked list, reverse the list, and return the reversed list.', examples: ['Input: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]'] },
  { id: 4,  title: 'Binary Search',        difficulty: 'Easy',   tag: 'Search', acceptance: '55%', desc: 'Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums.', examples: ['Input: nums = [-1,0,3,5,9,12], target = 9\nOutput: 4'] },
  { id: 5,  title: 'Merge Two Sorted Lists', difficulty: 'Easy', tag: 'LinkedList', acceptance: '61%', desc: 'Merge two sorted linked lists and return it as a sorted list.', examples: ['Input: l1 = [1,2,4], l2 = [1,3,4]\nOutput: [1,1,2,3,4,4]'] },
  { id: 6,  title: 'Longest Substring',    difficulty: 'Medium', tag: 'String', acceptance: '34%', desc: 'Given a string s, find the length of the longest substring without repeating characters.', examples: ['Input: s = "abcabcbb"\nOutput: 3'] },
  { id: 7,  title: 'Binary Tree Inorder',  difficulty: 'Medium', tag: 'Tree',   acceptance: '73%', desc: 'Given the root of a binary tree, return the inorder traversal of its nodes\' values.', examples: ['Input: root = [1,null,2,3]\nOutput: [1,3,2]'] },
  { id: 8,  title: 'Coin Change',          difficulty: 'Medium', tag: 'DP',     acceptance: '41%', desc: 'Given an integer array coins representing coins of different denominations and an integer amount, return the fewest number of coins needed.', examples: ['Input: coins = [1,5,11], amount = 11\nOutput: 3'] },
  { id: 9,  title: 'Number of Islands',    difficulty: 'Medium', tag: 'Graph',  acceptance: '56%', desc: 'Given an m x n 2D binary grid which represents a map of \'1\'s (land) and \'0\'s (water), return the number of islands.', examples: ['Input: grid = [["1","1","0"],["0","1","0"]]\nOutput: 1'] },
  { id: 10, title: 'LRU Cache',            difficulty: 'Hard',   tag: 'Design', acceptance: '41%', desc: 'Design a data structure that follows the constraints of a Least Recently Used (LRU) cache.', examples: ['LRUCache lRUCache = new LRUCache(2);\nlRUCache.put(1,1); // {1=1}\nlRUCache.get(1); // 1'] },
  { id: 11, title: 'Merge K Sorted Lists', difficulty: 'Hard',   tag: 'Heap',   acceptance: '47%', desc: 'You are given an array of k linked-lists lists, each linked-list is sorted in ascending order. Merge all the linked-lists into one sorted linked-list.', examples: ['Input: lists = [[1,4,5],[1,3,4],[2,6]]\nOutput: [1,1,2,3,4,4,5,6]'] },
  { id: 12, title: 'Trapping Rain Water',  difficulty: 'Hard',   tag: 'Array',  acceptance: '58%', desc: 'Given n non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.', examples: ['Input: height = [0,1,0,2,1,0,1,3,2,1,2,1]\nOutput: 6'] },
]

const diffStyle = { Easy: 'badge-easy', Medium: 'badge-medium', Hard: 'badge-hard' }

const Timer = () => {
  const [running, setRunning] = useState(false)
  const [secs, setSecs] = useState(0)
  const ref = useRef(null)
  const toggle = () => {
    if (running) { clearInterval(ref.current); setRunning(false) }
    else { ref.current = setInterval(() => setSecs(s => s + 1), 1000); setRunning(true) }
  }
  const reset = () => { clearInterval(ref.current); setRunning(false); setSecs(0) }
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  return (
    <div className="flex items-center gap-2 glass-card px-3 py-1.5">
      <FiClock size={13} className="text-slate-400" />
      <span className="text-white font-mono text-sm w-12">{fmt(secs)}</span>
      <button onClick={toggle} className={`text-xs px-2 py-0.5 rounded font-medium transition-colors ${running ? 'text-red-400' : 'text-cyan-400'}`}>{running ? 'Pause' : 'Start'}</button>
      <button onClick={reset} className="text-slate-500 hover:text-slate-300"><FiRefreshCw size={11} /></button>
    </div>
  )
}

export const CodingAssistantPage = () => {
  const [lang, setLang]           = useState(LANGUAGES[0])
  const [code, setCode]           = useState(LANGUAGES[0].defaultCode)
  const [stdin, setStdin]         = useState('')
  const [output, setOutput]       = useState(null)
  const [runLoading, setRunLoading] = useState(false)
  const [aiPanel, setAiPanel]     = useState('explain')
  const [aiResult, setAiResult]   = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [copied, setCopied]       = useState(false)
  const [selectedProblem, setSelectedProblem] = useState(null)
  const [filterDiff, setFilterDiff] = useState('All')
  const [searchQ, setSearchQ]     = useState('')
  const [leftTab, setLeftTab]     = useState('problems') // problems | description
  const [langOpen, setLangOpen]   = useState(false)

  const switchLang = l => { setLang(l); setCode(l.defaultCode); setOutput(null); setAiResult(''); setLangOpen(false) }

  const runCode = async () => {
    setRunLoading(true); setOutput(null)
    try { setOutput(await runCodeAPI({ code, language: lang.id, stdin })) }
    catch { setOutput({ stderr: 'Could not connect to execution server.', stdout: '', status: 'Error' }) }
    finally { setRunLoading(false) }
  }

  const handleAI = async (action) => {
    setAiPanel(action); setAiResult(''); setAiLoading(true)
    try { setAiResult(await aiAssistAPI({ code, language: lang.id, action, problem: selectedProblem?.title || '' })) }
    catch { setAiResult('Could not reach AI service. Make sure the backend is running.') }
    finally { setAiLoading(false) }
  }

  const copyCode = () => { navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000) }
  const downloadCode = () => {
    const ext = { python: 'py', javascript: 'js', java: 'java', cpp: 'cpp', c: 'c' }[lang.id]
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([code], { type: 'text/plain' })), download: `solution.${ext}` })
    a.click()
  }

  const filteredProblems = PROBLEMS.filter(p => {
    const matchDiff = filterDiff === 'All' || p.difficulty === filterDiff
    const matchSearch = !searchQ || p.title.toLowerCase().includes(searchQ.toLowerCase()) || p.tag.toLowerCase().includes(searchQ.toLowerCase())
    return matchDiff && matchSearch
  })

  return (
    <div className="flex flex-col h-full w-full px-3 max-w-[1700px] mx-auto min-h-0">
      {/* Top bar */}
      <div className="flex items-center justify-between py-2.5 flex-wrap gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <FiCode className="text-cyan-400" size={20} />
          <h1 className="text-lg font-bold text-white">Coding Assistant</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Timer />
          {/* Language dropdown */}
          <div className="relative">
            <button onClick={() => setLangOpen(o => !o)}
              className="flex items-center gap-2 glass-card border-slate-700 text-white text-sm px-3 py-1.5 rounded-lg hover:border-slate-500 transition-all">
              <span>{lang.icon}</span> {lang.label} <FiChevronDown size={13} className="text-slate-400" />
            </button>
            {langOpen && (
              <div className="absolute top-9 left-0 z-30 flex flex-col glass-card border-slate-700 rounded-xl shadow-2xl overflow-hidden w-40">
                {LANGUAGES.map(l => (
                  <button key={l.id} onClick={() => switchLang(l)}
                    className={`flex items-center gap-2 px-4 py-2.5 text-sm transition-colors hover:bg-slate-800 ${lang.id === l.id ? 'text-cyan-400' : 'text-slate-300'}`}>
                    {l.icon} {l.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={copyCode} className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white glass-card border-slate-700 px-3 py-1.5 rounded-lg transition-all">
            {copied ? <FiCheck size={12} className="text-emerald-400" /> : <FiCopy size={12} />} {copied ? 'Copied!' : 'Copy'}
          </button>
          <button onClick={downloadCode} className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white glass-card border-slate-700 px-3 py-1.5 rounded-lg transition-all">
            <FiDownload size={12} /> Download
          </button>
          <button onClick={runCode} disabled={runLoading}
            className="btn-primary text-sm px-4 py-1.5 rounded-lg">
            {runLoading ? <><FiRefreshCw size={13} className="animate-spin" /> Running…</> : <><FiPlay size={13} /> Run</>}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 gap-3 overflow-hidden min-h-0">

        {/* LEFT: Problems / Description */}
        <div className="w-64 shrink-0 glass-card flex flex-col overflow-hidden">
          {/* Tab */}
          <div className="flex border-b border-slate-800 shrink-0">
            {[['problems', <FiBook size={12} />, 'Problems'], ['description', <FiCode size={12} />, 'Detail']].map(([id, icon, label]) => (
              <button key={id} onClick={() => setLeftTab(id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors ${leftTab === id ? 'text-cyan-400 border-b-2 border-cyan-500' : 'text-slate-500 hover:text-slate-300'}`}>
                {icon} {label}
              </button>
            ))}
          </div>

          {leftTab === 'problems' && (
            <div className="flex flex-col flex-1 overflow-hidden">
              {/* Search & filter */}
              <div className="p-2 space-y-2 shrink-0 border-b border-slate-800">
                <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search…"
                  className="w-full text-xs bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-300 outline-none focus:border-slate-500" />
                <div className="flex gap-1">
                  {['All', 'Easy', 'Medium', 'Hard'].map(d => (
                    <button key={d} onClick={() => setFilterDiff(d)}
                      className={`flex-1 text-[10px] py-1 rounded-md transition-colors ${filterDiff === d ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-600 hover:text-slate-400'}`}>{d}</button>
                  ))}
                </div>
              </div>
              {/* List */}
              <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
                {filteredProblems.map(p => (
                  <button key={p.id} onClick={() => { setSelectedProblem(p); setLeftTab('description') }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors group ${selectedProblem?.id === p.id ? 'bg-cyan-500/10 border border-cyan-500/25' : 'hover:bg-slate-800/50'}`}>
                    <p className="text-xs font-medium text-slate-200 group-hover:text-white leading-tight mb-1 truncate">{p.id}. {p.title}</p>
                    <div className="flex items-center gap-1.5">
                      <span className={`badge ${diffStyle[p.difficulty]} text-[9px]`}>{p.difficulty}</span>
                      <span className="text-[10px] text-slate-600">{p.tag}</span>
                      <span className="text-[10px] text-slate-700 ml-auto">{p.acceptance}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {leftTab === 'description' && (
            <div className="flex-1 overflow-y-auto p-4">
              {selectedProblem ? (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-white font-bold text-sm">{selectedProblem.id}. {selectedProblem.title}</h3>
                    <span className={`badge ${diffStyle[selectedProblem.difficulty]}`}>{selectedProblem.difficulty}</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{selectedProblem.desc}</p>
                  <div>
                    <p className="text-slate-400 font-semibold mb-2">Examples:</p>
                    {selectedProblem.examples.map((ex, i) => (
                      <pre key={i} className="bg-slate-900 border border-slate-700 rounded-lg p-3 text-slate-300 whitespace-pre-wrap font-mono text-[10px] mb-2">{ex}</pre>
                    ))}
                  </div>
                  <div className="text-slate-500">
                    <span className="text-slate-400 font-semibold">Tag:</span> {selectedProblem.tag}<br />
                    <span className="text-slate-400 font-semibold">Acceptance:</span> {selectedProblem.acceptance}
                  </div>
                </div>
              ) : (
                <div className="text-center pt-12">
                  <FiBook size={28} className="text-slate-700 mx-auto mb-2" />
                  <p className="text-slate-600 text-xs">Select a problem to view details.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* CENTER: Editor + IO */}
        <div className="flex-1 flex flex-col gap-2 overflow-hidden min-w-0">
          <div className="flex-1 glass-card overflow-hidden min-h-0">
            <Editor
              height="100%"
              language={lang.id === 'cpp' ? 'cpp' : lang.id}
              value={code}
              onChange={v => setCode(v || '')}
              theme="vs-dark"
              options={{ fontSize: 13, fontFamily: "'Fira Code', monospace", fontLigatures: true, minimap: { enabled: false }, padding: { top: 12, bottom: 12 }, lineNumbers: 'on', scrollBeyondLastLine: false, tabSize: 2, automaticLayout: true }}
            />
          </div>
          <div className="glass-card p-3 shrink-0">
            <p className="text-[11px] text-slate-500 mb-1 font-medium">stdin</p>
            <textarea value={stdin} onChange={e => setStdin(e.target.value)} rows={2}
              placeholder="Input for your program…"
              className="w-full bg-slate-900/50 text-slate-300 text-xs font-mono resize-none outline-none placeholder:text-slate-700" />
          </div>
          <div className="glass-card p-3 shrink-0 min-h-[80px]">
            <p className="text-[11px] text-slate-500 mb-2 font-medium flex items-center justify-between">
              Output
              {output?.status && (
                <span className={`badge text-[10px] ${output.status === 'Accepted' ? 'badge-easy' : 'badge-hard'}`}>{output.status}</span>
              )}
            </p>
            {runLoading
              ? <div className="flex items-center gap-2 text-slate-500 text-xs"><FiRefreshCw size={13} className="animate-spin" /> Executing…</div>
              : output
                ? <>
                    {output.stdout && <pre className="text-emerald-400 text-xs font-mono whitespace-pre-wrap">{output.stdout}</pre>}
                    {output.stderr && <pre className="text-red-400 text-xs font-mono whitespace-pre-wrap">{output.stderr}</pre>}
                    {output.time && <p className="text-[10px] text-slate-600 mt-1">Time: {output.time}s · Memory: {output.memory ?? '—'} KB</p>}
                  </>
                : <p className="text-slate-700 text-xs">Run your code to see output here.</p>
            }
          </div>
        </div>

        {/* RIGHT: AI Assistant */}
        <div className="w-72 shrink-0 glass-card flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 shrink-0">
            <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <FiZap size={12} className="text-cyan-400" /> AI Assistant
            </p>
          </div>
          <div className="p-3 grid grid-cols-2 gap-2 border-b border-slate-800 shrink-0">
            {[
              { id: 'explain', label: '💡 Explain',  color: '#0891b2' },
              { id: 'review',  label: '⭐ Review',   color: '#6366f1' },
              { id: 'debug',   label: '🐛 Debug',    color: '#f59e0b' },
              { id: 'hint',    label: '🎯 Hint',     color: '#10b981' },
            ].map(({ id, label, color }) => (
              <button key={id} onClick={() => handleAI(id)} disabled={aiLoading}
                className={`text-xs font-medium py-2 rounded-lg border transition-all disabled:opacity-50 ${aiPanel === id && aiResult ? 'text-white border-transparent' : 'text-slate-300 border-slate-700 hover:border-slate-500 bg-slate-900/50'}`}
                style={aiPanel === id && aiResult ? { background: color } : {}}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex-1 p-4 overflow-y-auto">
            <AnimatePresence mode="wait">
              {aiLoading && (
                <motion.div key="l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center h-32 gap-3">
                  <div className="w-7 h-7 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
                  <p className="text-slate-500 text-xs">AI is thinking…</p>
                </motion.div>
              )}
              {!aiLoading && aiResult && (
                <motion.pre key="r" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="text-slate-300 text-xs whitespace-pre-wrap leading-relaxed font-mono">
                  {aiResult}
                </motion.pre>
              )}
              {!aiLoading && !aiResult && (
                <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center pt-8">
                  <FiZap size={28} className="text-slate-700 mx-auto mb-2" />
                  <p className="text-slate-600 text-xs">Click an action to get AI assistance with your code.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {/* Roadmap */}
          <div className="border-t border-slate-800 p-4 shrink-0">
            <p className="text-xs font-semibold text-slate-400 mb-3">📍 Learning Path</p>
            <div className="space-y-2">
              {['Arrays & Strings', 'Recursion & DP', 'Trees & Graphs', 'System Design'].map((topic, i) => (
                <div key={topic} className="flex items-center gap-2">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${i < 2 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500 border border-slate-700'}`}>
                    {i < 2 ? '✓' : i + 1}
                  </div>
                  <span className={`text-xs ${i < 2 ? 'text-emerald-400' : 'text-slate-500'}`}>{topic}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
