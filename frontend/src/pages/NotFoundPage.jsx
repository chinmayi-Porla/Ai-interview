import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { FiHome, FiAlertCircle } from 'react-icons/fi'

export const NotFoundPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-12 text-center max-w-md w-full relative overflow-hidden">
        <div className="absolute inset-0 hero-gradient pointer-events-none" />
        <div className="relative z-10">
          <FiAlertCircle size={48} className="text-amber-400 mx-auto mb-6" />
          <h1 className="text-6xl font-black gradient-text mb-2" style={{ fontFamily: 'Outfit, sans-serif' }}>404</h1>
          <h2 className="text-xl font-bold text-white mb-4">Page Not Found</h2>
          <p className="text-slate-400 text-sm mb-8">
            The page you're looking for doesn't exist or has been moved.
          </p>
          <Link to="/" className="btn-primary w-full justify-center">
            <FiHome size={16} /> Back to Home
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
