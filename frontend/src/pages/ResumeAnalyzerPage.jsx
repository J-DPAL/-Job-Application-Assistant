import { useState } from 'react'
import Button from '../components/common/Button.jsx'
import ErrorAlert from '../components/common/ErrorAlert.jsx'
import Feedback from '../components/common/Feedback.jsx'
import LoadingSpinner from '../components/common/LoadingSpinner.jsx'
import TextArea from '../components/common/TextArea.jsx'
import ResumeAnalyzerPanel from '../components/resume/ResumeAnalyzerPanel.jsx'
import { post } from '../services/apiClient.js'
import useApiRequest from '../services/useApiRequest.js'

function ResumeAnalyzerPage() {
  const [jobDescription, setJobDescription] = useState('')
  const [resumeName, setResumeName] = useState('')
  const [results, setResults] = useState(null)
  const [resumeFile, setResumeFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [jobDescriptionError, setJobDescriptionError] = useState('')
  const [resumeError, setResumeError] = useState('')
  const [aiCallLogId, setAiCallLogId] = useState(null)
  const analyzeRequest = useApiRequest()

  const allowedExtensions = ['.pdf', '.docx']
  const allowedMimeTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ]
  const maxResumeSizeBytes = 5 * 1024 * 1024

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) {
      setResumeFile(null)
      setResumeName('')
      setFileError('')
      setResumeError('Resume file is required.')
      return
    }

    const fileName = file.name || ''
    const lastDotIndex = fileName.lastIndexOf('.')
    const fileExtension =
      lastDotIndex >= 0 ? fileName.slice(lastDotIndex).toLowerCase() : ''
    const hasValidType =
      allowedMimeTypes.includes(file.type) || allowedExtensions.includes(fileExtension)

    if (!hasValidType) {
      setResumeFile(null)
      setResumeName(fileName)
      setFileError('Only PDF and DOCX resumes are supported.')
      setResumeError('')
      return
    }

    if (file.size > maxResumeSizeBytes) {
      setResumeFile(null)
      setResumeName(fileName)
      setFileError('Resume file exceeds the size limit.')
      setResumeError('')
      return
    }

    setFileError('')
    setResumeError('')
    setResumeFile(file)
    setResumeName(fileName)
  }

  const handleAnalyze = async () => {
    setResults(null)
    setAiCallLogId(null)
    analyzeRequest.clearError()
    setJobDescriptionError('')
    setResumeError('')

    if (!resumeFile) {
      setResumeError('Resume file is required.')
    }

    if (!jobDescription.trim()) {
      setJobDescriptionError('Job description is required.')
    }

    if (!resumeFile || !jobDescription.trim() || fileError) {
      return
    }

    const storedUserId = window.localStorage.getItem('user_id')
    if (!storedUserId) {
      analyzeRequest.setError('Missing user_id in localStorage.')
      return
    }

    const formData = new FormData()
    formData.append('user_id', storedUserId)
    formData.append('job_description', jobDescription)
    if (resumeFile) {
      formData.append('resume', resumeFile)
    }

    try {
      const response = await analyzeRequest.run(
        () => post('/api/resume/analyze', formData),
        'Unable to analyze resume. Please try again.',
      )
      if (response?.ai_error?.message) {
        analyzeRequest.setError(response.ai_error.message)
      }
      setAiCallLogId(response?.ai_call_log_id ?? null)
      setResults({
        matchScore: response?.matchScore ?? response?.match_score ?? 0,
        strengths: Array.isArray(response?.strengths) ? response.strengths : [],
        missingSkills: Array.isArray(response?.missingSkills)
          ? response.missingSkills
          : Array.isArray(response?.missing_skills)
            ? response.missing_skills
            : [],
        suggestions: Array.isArray(response?.suggestions) ? response.suggestions : [],
      })
    } catch {
      return
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="section-title">Resume Analyzer</h1>
      <ResumeAnalyzerPanel
        description="Upload a resume and job description to get AI feedback."
        title="Resume Analyzer"
      />
      <div className="surface-card space-y-4 p-6">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="resumeFile">
            Resume file
          </label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm text-slate-700 focus-visible:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-200"
            id="resumeFile"
            onChange={handleFileChange}
            accept={allowedExtensions.join(',')}
            type="file"
            disabled={analyzeRequest.isLoading}
          />
          <p className="text-xs text-slate-500">Accepted: PDF or DOCX. Max 5 MB.</p>
          {resumeName ? (
            <p className="text-xs text-slate-500">Selected: {resumeName}</p>
          ) : null}
          {fileError ? <p className="text-xs text-rose-600">{fileError}</p> : null}
        </div>
        <TextArea
          label="Job description"
          placeholder="Paste the job description."
          rows={6}
          value={jobDescription}
          onChange={(event) => {
            setJobDescription(event.target.value)
            if (jobDescriptionError) {
              setJobDescriptionError('')
            }
          }}
          disabled={analyzeRequest.isLoading}
        />
        {jobDescriptionError ? (
          <p className="text-xs text-rose-600">{jobDescriptionError}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            isLoading={analyzeRequest.isLoading}
            onClick={handleAnalyze}
            disabled={
              analyzeRequest.isLoading ||
              Boolean(fileError) ||
              !resumeFile ||
              !jobDescription.trim()
            }
          >
            {analyzeRequest.isLoading ? 'Analyzing' : 'Analyze'}
          </Button>
          {analyzeRequest.isLoading ? (
            <div className="flex flex-col gap-2 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <LoadingSpinner size={16} />
                <span>Analyzing resume...</span>
              </div>
              <ul className="space-y-1 text-xs text-slate-500">
                <li>1. Validating the upload</li>
                <li>2. Extracting resume text</li>
                <li>3. Matching skills to the role</li>
              </ul>
            </div>
          ) : (
            <span className="text-xs text-slate-500">AI-generated insights</span>
          )}
        </div>
        {resumeError ? <p className="text-xs text-rose-600">{resumeError}</p> : null}
        <ErrorAlert message={analyzeRequest.error} />
      </div>
      {results ? (
        <div className="surface-card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              AI-generated analysis
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Match score</p>
            <p className="text-2xl font-semibold text-slate-900">{results.matchScore}%</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Strengths</h2>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                {results.strengths.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Missing skills</h2>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                {results.missingSkills.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Suggestions</h2>
            <ul className="mt-2 space-y-1 text-sm text-slate-600">
              {results.suggestions.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
          <Feedback
            feature="resume_analysis"
            referenceId={aiCallLogId}
            pendingText="Feedback available once analysis completes."
            placeholder="Share quick feedback about the analysis."
            disabled={analyzeRequest.isLoading}
          />
        </div>
      ) : null}
    </div>
  )
}

export default ResumeAnalyzerPage
