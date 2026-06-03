import { motion } from 'framer-motion'
import { FiMic, FiCode } from 'react-icons/fi'
import { FileText, BrainCircuit } from 'lucide-react'

// Reusable stub for protected feature pages
const FeaturePage = ({ icon, title, description, gradient }) => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-lg"
    >
      <div
        className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl"
        style={{ background: gradient }}
      >
        {icon}
      </div>
      <h1 className="text-4xl font-bold text-white mb-4">{title}</h1>
      <p className="text-slate-400 text-lg mb-8">{description}</p>
      <div className="inline-flex items-center gap-2 bg-slate-800 border border-slate-700 text-slate-300 text-sm px-4 py-2 rounded-full">
        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        Coming Soon — Building in Progress
      </div>
    </motion.div>
  </div>
)


export const ResumeAnalyzerPage = () => (
  <FeaturePage
    icon={<FileText size={36} className="text-white" />}
    title="Resume Analyzer"
    description="Upload your resume and get instant AI feedback. Discover missing keywords, skill gaps, and optimization tips."
    gradient="linear-gradient(135deg, #059669, #0891b2)"
  />
)

export const CodingAssistantPage = () => (
  <FeaturePage
    icon={<FiCode size={36} className="text-white" />}
    title="Coding Assistant"
    description="Sharpen your coding skills with AI-curated challenges, instant code review, and step-by-step explanations."
    gradient="linear-gradient(135deg, #7c3aed, #ec4899)"
  />
)
