import axios from 'axios'
import { supabase } from './supabase'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001'

export const getAuthHeaders = async () => {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// ── Resume Analyzer ────────────────────────────────────────────────────────────
export const analyzeResume = async (file, jdText = '') => {
  const headers = await getAuthHeaders()
  const form = new FormData()
  form.append('file', file)
  if (jdText.trim()) form.append('jd_text', jdText.trim())
  const { data } = await axios.post(`${BASE_URL}/ai/analyze`, form, {
    headers: { ...headers, 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export const fetchResumeHistory = async () => {
  const headers = await getAuthHeaders()
  const { data } = await axios.get(`${BASE_URL}/ai/resume-history`, { headers })
  return data.history || []
}

// ── Coding Assistant ───────────────────────────────────────────────────────────
export const runCode = async ({ code, language, stdin = '' }) => {
  const headers = await getAuthHeaders()
  const { data } = await axios.post(`${BASE_URL}/ai/run`, { code, language, stdin }, { headers })
  return data
}

export const saveCode = async ({ code, language, title, problem, output, status }) => {
  const headers = await getAuthHeaders()
  const { data } = await axios.post(`${BASE_URL}/ai/save-code`, { code, language, title, problem, output, status }, { headers })
  return data
}

export const fetchCodeHistory = async () => {
  const headers = await getAuthHeaders()
  const { data } = await axios.get(`${BASE_URL}/ai/code-history`, { headers })
  return data.history || []
}

export const aiAssist = async ({ code, language, action, problem = '' }) => {
  const { data } = await axios.post(`${BASE_URL}/ai/ai-assist`, { code, language, action, problem })
  return data.response
}

// ── Interview ─────────────────────────────────────────────────────────────────
export const generateInterviewQuestion = async ({ track, difficulty }) => {
  const headers = await getAuthHeaders()
  const { data } = await axios.post(`${BASE_URL}/ai/generate-questions`, { track, difficulty }, { headers })
  return data
}

export const generateMockTest = async ({ jd, difficulty }) => {
  const headers = await getAuthHeaders()
  const { data } = await axios.post(`${BASE_URL}/ai/generate-mock-test`, { jd, difficulty }, { headers })
  return data
}

export const saveMockTestResult = async ({ testId, title, score, totalMarks, timeTaken }) => {
  const headers = await getAuthHeaders()
  const { data } = await axios.post(`${BASE_URL}/ai/save-test-result`, { testId, title, score, totalMarks, timeTaken }, { headers })
  return data
}

export const fetchMockTests = async (tag = '') => {
  const headers = await getAuthHeaders()
  const url = tag ? `${BASE_URL}/tests?tag=${tag}` : `${BASE_URL}/tests`
  const { data } = await axios.get(url, { headers })
  return data
}

export const evaluateAnswer = async ({ question, answer, track, difficulty }) => {
  const headers = await getAuthHeaders()
  const { data } = await axios.post(`${BASE_URL}/ai/evaluate-answer`, { question, answer, track, difficulty }, { headers })
  return data
}

export const fetchInterviewHistory = async () => {
  const headers = await getAuthHeaders()
  const { data } = await axios.get(`${BASE_URL}/interviews/history`, { headers })
  return data.sessions || []
}

// ── Analytics ─────────────────────────────────────────────────────────────────
export const fetchLeaderboard = async () => {
  const { data } = await axios.get(`${BASE_URL}/analytics/leaderboard`)
  return data.leaderboard || []
}

export const fetchUserStats = async () => {
  const headers = await getAuthHeaders()
  const { data } = await axios.get(`${BASE_URL}/analytics/stats`, { headers })
  return data
}

export const fetchActivity = async () => {
  const headers = await getAuthHeaders()
  const { data } = await axios.get(`${BASE_URL}/analytics/activity`, { headers })
  return data.activity || []
}

export const fetchNotifications = async () => {
  const headers = await getAuthHeaders()
  const { data } = await axios.get(`${BASE_URL}/analytics/notifications`, { headers })
  return data.notifications || []
}
