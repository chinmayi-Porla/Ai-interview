import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuthModal } from '../context/AuthModalContext'
import { FiX, FiLock } from 'react-icons/fi'
import { BrainCircuit } from 'lucide-react'

export const AuthModal = () => {
  const { isOpen, closeModal } = useAuthModal()
  const navigate = useNavigate()

  const handleLogin = () => {
    closeModal()
    navigate('/login')
  }

  const handleSignUp = () => {
    closeModal()
    navigate('/login?signup=true')
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md"
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.88, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none px-4"
          >
            <div className="pointer-events-auto w-full max-w-md bg-[#0b101e] border border-slate-700/60 rounded-2xl shadow-2xl overflow-hidden">
              
              {/* Header Gradient Bar */}
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0891b2] via-[#6366f1] to-[#8b5cf6]" />

              <div className="p-8">
                {/* Close Button */}
                <button
                  onClick={closeModal}
                  className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors p-1.5 hover:bg-slate-800 rounded-full"
                >
                  <FiX size={20} />
                </button>

                {/* Icon */}
                <div className="flex items-center justify-center mb-6">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0891b2]/20 to-[#6366f1]/20 border border-slate-700 flex items-center justify-center">
                      <BrainCircuit className="w-8 h-8 text-[#0891b2]" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center shadow-lg">
                      <FiLock size={12} className="text-white" />
                    </div>
                  </div>
                </div>

                {/* Text */}
                <h2 className="text-2xl font-bold text-white text-center mb-3">
                  Feature Locked
                </h2>
                <p className="text-slate-400 text-center text-sm leading-relaxed mb-8">
                  Please login or create an account to access <br />
                  <span className="text-[#0891b2] font-medium">AI-powered features.</span>
                </p>

                {/* Feature Pills */}
                <div className="flex flex-wrap justify-center gap-2 mb-8">
                  {['Mock Interview', 'Resume Analyzer', 'Coding Assistant'].map(f => (
                    <span
                      key={f}
                      className="px-3 py-1 text-xs font-medium bg-slate-800 border border-slate-700 text-slate-300 rounded-full"
                    >
                      {f}
                    </span>
                  ))}
                </div>

                {/* Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={handleLogin}
                    className="flex-1 py-3 text-sm font-semibold rounded-lg border border-slate-600 text-slate-200 hover:bg-slate-800 hover:border-slate-500 transition-all duration-200"
                  >
                    Login
                  </button>
                  <button
                    onClick={handleSignUp}
                    className="flex-1 py-3 text-sm font-semibold rounded-lg text-white transition-all duration-200 shadow-lg shadow-cyan-900/30"
                    style={{
                      background: 'linear-gradient(135deg, #0891b2, #6366f1)'
                    }}
                    onMouseEnter={e => e.target.style.opacity = '0.9'}
                    onMouseLeave={e => e.target.style.opacity = '1'}
                  >
                    Get Started Free
                  </button>
                </div>

                <p className="text-center text-xs text-slate-500 mt-4">
                  No credit card required · Free plan available
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
