import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { FcGoogle } from 'react-icons/fc'
import { FiArrowRight } from 'react-icons/fi'

export const Login = () => {
  const [searchParams] = useSearchParams()
  const isSignUp = searchParams.get('signup') === 'true'
  
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [showOtp, setShowOtp] = useState(false)
  const [otp, setOtp] = useState('')
  
  const { signIn, signUp, verifyOtp, user } = useAuth()
  const navigate = useNavigate()

  // Redirect to dashboard if already authenticated
  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true })
    }
  }, [user, navigate])

  const validateForm = () => {
    if (isSignUp) {
      if (!firstName.trim()) return "First name is required."
      if (!lastName.trim()) return "Last name is required."
      if (password.length < 6) return "Password must be at least 6 characters long."
      if (password !== confirmPassword) return "Passwords do not match."
    }
    if (!email.trim()) return "Email address is required."
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) return "Please enter a valid email address."
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    
    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)
    
    try {
      if (isSignUp) {
        const { error } = await signUp(email, password, {
          data: { full_name: `${firstName} ${lastName}`.trim(), first_name: firstName, last_name: lastName },
          emailRedirectTo: `${window.location.origin}/dashboard`
        })
        if (error) throw error
        setSuccess('Account created! An OTP has been sent to your email.')
        setShowOtp(true)
      } else {
        const { error } = await signIn(email, password)
        if (error) throw error
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP.')
      return
    }

    setLoading(true)
    try {
      const { error } = await verifyOtp(email, otp, 'signup')
      if (error) throw error
      setSuccess('Email verified successfully! Redirecting...')
      setTimeout(() => navigate('/dashboard', { replace: true }), 1000)
    } catch (err) {
      setError(err.message || 'OTP Verification failed')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      const { supabase } = await import('../services/supabase')
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`
        }
      })
      if (error) throw error
    } catch (err) {
      setError(err.message || 'Google Sign-In failed')
    }
  }

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ background: '#05050a' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Title */}
        <div className="text-center mb-8">
          {/* Small top bar accent */}
          <div className="w-10 h-1 bg-slate-600 rounded-full mx-auto mb-6" />
          <h1 className="text-3xl font-bold text-white mb-2">Welcome to AI4</h1>
          <p className="text-slate-400 text-sm">Sign in or create an account to get started</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex mb-6 bg-[#111827] rounded-lg p-1 border border-slate-800">
          <Link
            to="/login"
            className={`flex-1 text-center py-2.5 text-sm font-semibold rounded-md transition-all duration-200 ${
              !isSignUp
                ? 'bg-[#0891b2] text-white shadow-lg shadow-cyan-900/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </Link>
          <Link
            to="/login?signup=true"
            className={`flex-1 text-center py-2.5 text-sm font-semibold rounded-md transition-all duration-200 ${
              isSignUp
                ? 'bg-[#0891b2] text-white shadow-lg shadow-cyan-900/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign Up
          </Link>
        </div>

        {/* Google Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          className="w-full flex items-center justify-center gap-3 bg-[#111827] hover:bg-[#1a2236] border border-slate-700 text-white text-sm font-medium py-3 rounded-lg transition-all duration-200 mb-5"
        >
          <FcGoogle size={20} />
          Continue with Google
        </button>

        {/* OR Divider */}
        <div className="flex items-center gap-3 mb-5">
          <div className="flex-1 h-px bg-slate-800" />
          <span className="text-slate-500 text-sm">or</span>
          <div className="flex-1 h-px bg-slate-800" />
        </div>

        {/* Error / Success */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-red-400 text-sm text-center bg-red-400/10 p-3 rounded-lg border border-red-400/20 mb-4"
            >
              {error}
            </motion.div>
          )}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-green-400 text-sm text-center bg-green-400/10 p-3 rounded-lg border border-green-400/20 mb-4"
            >
              {success}
            </motion.div>
          )}
        </AnimatePresence>

        {showOtp ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label htmlFor="otp" className="block text-sm text-slate-300 mb-1.5 text-center">
                Enter the 6-digit OTP sent to <span className="font-bold text-white">{email}</span>
              </label>
              <input
                id="otp"
                type="text"
                maxLength="6"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                required
                className="w-full bg-[#111827] border border-slate-700 rounded-lg px-4 py-4 text-center text-2xl tracking-[0.5em] font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-[#0891b2] focus:ring-1 focus:ring-[#0891b2]/50 transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full flex items-center justify-center gap-2 bg-[#0891b2] hover:bg-[#0e7490] text-white text-sm font-semibold py-3 rounded-lg transition-all duration-200 shadow-lg shadow-cyan-900/20 mt-4 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
              {!loading && <FiArrowRight size={16} />}
            </button>
            <button
              type="button"
              onClick={() => setShowOtp(false)}
              className="w-full text-center text-slate-400 text-sm hover:text-white mt-2"
            >
              Back to Sign Up
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Sign Up: First + Last Name */}
            <AnimatePresence>
              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex gap-3 overflow-hidden"
                >
                  <div className="flex-1">
                    <label htmlFor="first-name" className="block text-sm text-slate-300 mb-1.5">First name</label>
                    <input
                      id="first-name"
                      type="text"
                      placeholder="First name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full bg-[#111827] border border-slate-700 rounded-lg px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0891b2] focus:ring-1 focus:ring-[#0891b2]/50 transition-all text-sm"
                    />
                  </div>
                  <div className="flex-1">
                    <label htmlFor="last-name" className="block text-sm text-slate-300 mb-1.5">Last name</label>
                    <input
                      id="last-name"
                      type="text"
                      placeholder="Last name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full bg-[#111827] border border-slate-700 rounded-lg px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0891b2] focus:ring-1 focus:ring-[#0891b2]/50 transition-all text-sm"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm text-slate-300 mb-1.5">Email address</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-[#111827] border border-slate-700 rounded-lg px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0891b2] focus:ring-1 focus:ring-[#0891b2]/50 transition-all text-sm"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full bg-[#111827] border border-slate-700 rounded-lg px-4 py-3 pr-11 text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0891b2] focus:ring-1 focus:ring-[#0891b2]/50 transition-all text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                >
                  {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            {/* Confirm Password — only on signup */}
            <AnimatePresence>
              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <label htmlFor="confirm-password" className="block text-sm text-slate-300 mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required={isSignUp}
                      className="w-full bg-[#111827] border border-slate-700 rounded-lg px-4 py-3 pr-11 text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0891b2] focus:ring-1 focus:ring-[#0891b2]/50 transition-all text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                    >
                      {showConfirmPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-[#0891b2] hover:bg-[#0e7490] text-white text-sm font-semibold py-3 rounded-lg transition-all duration-200 shadow-lg shadow-cyan-900/20 mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing...' : 'Continue'}
              {!loading && <FiArrowRight size={16} />}
            </button>
          </form>
        )}

        {/* Footer Link */}
        {!showOtp && (
          <p className="text-center text-slate-400 text-sm mt-6">
            {isSignUp ? (
              <>Already have an account?{' '}
                <Link to="/login" className="text-[#0891b2] hover:text-[#38bdf8] font-medium transition-colors">Sign in</Link>
              </>
            ) : (
              <>Don't have an account?{' '}
                <Link to="/login?signup=true" className="text-[#0891b2] hover:text-[#38bdf8] font-medium transition-colors">Sign up</Link>
              </>
            )}
          </p>
        )}
      </motion.div>
    </div>
  )
}
