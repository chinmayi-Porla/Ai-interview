import { Navbar } from '../components/Navbar'
import { AuthModal } from '../components/AuthModal'
import { Link, useLocation } from 'react-router-dom'
import { BrainCircuit } from 'lucide-react'
import { FiGithub, FiTwitter, FiLinkedin } from 'react-icons/fi'

const Footer = () => (
  <footer className="border-t mt-auto shrink-0" style={{ borderColor: 'rgba(51,65,85,0.4)', background: 'rgba(5,5,10,0.8)' }}>
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        {/* Brand */}
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex flex-col items-start -mt-1">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100" className="h-6 mb-1">
                <text x="0" y="75" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="80" letterSpacing="-2">
                  <tspan fill="#00b4d8">m</tspan>
                  <tspan fill="#ffffff">roads</tspan>
                </text>
              </svg>
              <span className="font-bold text-white text-[15px] tracking-widest uppercase leading-none" style={{ fontFamily: 'Outfit, sans-serif' }}>AI4</span>
            </div>
          </div>
          <p className="text-slate-500 text-sm leading-relaxed max-w-xs">
            The all-in-one AI-powered career preparation platform. Master interviews, coding, and resume writing.
          </p>
          <div className="flex gap-3 mt-4">
            {[
              { icon: <FiGithub size={16} />, href: 'https://github.com' },
              { icon: <FiTwitter size={16} />, href: 'https://twitter.com' },
              { icon: <FiLinkedin size={16} />, href: 'https://linkedin.com' },
            ].map((s, i) => (
              <a key={i} href={s.href} target="_blank" rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-white transition-colors"
                style={{ background: 'rgba(30,41,59,0.6)', border: '1px solid rgba(51,65,85,0.5)' }}>
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        {/* Platform */}
        <div>
          <p className="text-white text-sm font-semibold mb-3">Platform</p>
          <ul className="space-y-2">
            {[
              { label: 'Mock Interview',    to: '/mock-interview'   },
              { label: 'Coding Assistant',  to: '/coding-assistant' },
              { label: 'Mock Tests',        to: '/mock-test'        },
              { label: 'Resume Analyzer',   to: '/resume-analyzer'  },
              { label: 'Leaderboard',       to: '/leaderboard'      },
              { label: 'Dashboard',         to: '/dashboard'        },
            ].map(l => (
              <li key={l.to}>
                <Link to={l.to} className="text-slate-500 text-sm hover:text-slate-300 transition-colors">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Resources */}
        <div>
          <p className="text-white text-sm font-semibold mb-3">Resources</p>
          <ul className="space-y-2">
            {[
              { label: 'LinkedIn Jobs', href: 'https://linkedin.com/jobs' },
              { label: 'Indeed', href: 'https://indeed.com' },
              { label: 'Naukri', href: 'https://naukri.com' },
              { label: 'LeetCode', href: 'https://leetcode.com' },
            ].map(l => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener noreferrer"
                  className="text-slate-500 text-sm hover:text-slate-300 transition-colors">
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-3"
        style={{ borderTop: '1px solid rgba(51,65,85,0.4)' }}>
        <p className="text-slate-600 text-xs">© 2026 AI4. All rights reserved.</p>
        <p className="text-slate-700 text-xs">Built with FastAPI · React · Supabase · Gemini AI</p>
      </div>
    </div>
  </footer>
)

export const MainLayout = ({ children }) => {
  const location = useLocation();
  const isHome = location.pathname === '/';
  
  return (
    <div className="w-full flex flex-col min-h-screen">
      <Navbar />
      <AuthModal />
      <main className={`flex-grow flex flex-col pb-0 overflow-hidden ${isHome ? '' : 'pt-24'}`}>
        {children}
      </main>
      <Footer />
    </div>
  )
}
