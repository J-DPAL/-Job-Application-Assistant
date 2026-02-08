import { useState } from 'react'
import AnswerComposer from '../components/answers/AnswerComposer.jsx'
import Button from '../components/common/Button.jsx'
import ErrorAlert from '../components/common/ErrorAlert.jsx'
import Feedback from '../components/common/Feedback.jsx'
import Input from '../components/common/Input.jsx'
import TextArea from '../components/common/TextArea.jsx'
import { post } from '../services/apiClient.js'
import { mockTailoredAnswer } from '../services/mockData.js'
import useApiRequest from '../services/useApiRequest.js'

function TailoredAnswerPage() {
  const [question, setQuestion] = useState(mockTailoredAnswer.question)
  const [jobDescription, setJobDescription] = useState('')
  const [answer, setAnswer] = useState('')
  const [copied, setCopied] = useState(false)
  const [aiCallLogId, setAiCallLogId] = useState(null)
  const generateRequest = useApiRequest()

  const handleGenerate = async () => {
    setCopied(false)
    setAiCallLogId(null)
    generateRequest.clearError()

    if (!question.trim() || !jobDescription.trim()) {
      generateRequest.setError('Question and job description are required.')
      return
    }

    const storedUserId = window.localStorage.getItem('user_id')
    const payload = {
      question,
      job_description: jobDescription,
      user_id: storedUserId ? Number(storedUserId) : undefined,
    }

    try {
      const response = await generateRequest.run(
        () => post('/api/generate/answer', payload),
        'Unable to generate an answer. Please try again.',
      )
      if (response?.ai_error?.message) {
        generateRequest.setError(response.ai_error.message)
      }
      setAnswer(response?.answer ?? '')
      setAiCallLogId(response?.ai_call_log_id ?? null)
    } catch {
      return
    }
  }

  const handleCopy = async () => {
    if (!answer) return
    await navigator.clipboard.writeText(answer)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="space-y-4">
      <h1 className="section-title">Tailored Answers</h1>
      <AnswerComposer
        description="Generate editable answers with AI assistance."
        title="Tailored Answers"
      />
      <div className="surface-card space-y-4 p-6">
        <Input
          label="Question"
          placeholder="Tell us about yourself."
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={generateRequest.isLoading}
        />
        <TextArea
          label="Job description"
          placeholder="Paste the job description here."
          rows={6}
          value={jobDescription}
          onChange={(event) => setJobDescription(event.target.value)}
          disabled={generateRequest.isLoading}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            isLoading={generateRequest.isLoading}
            onClick={handleGenerate}
            disabled={generateRequest.isLoading}
          >
            {generateRequest.isLoading ? 'Generating' : 'Generate answer'}
          </Button>
          {generateRequest.isLoading ? (
            <div className="space-y-1 text-xs text-slate-500">
              <p>Generating tailored answer...</p>
              <ul className="space-y-1">
                <li>1. Reviewing the job description</li>
                <li>2. Drafting a response</li>
                <li>3. Polishing for clarity</li>
              </ul>
            </div>
          ) : (
            <span className="text-xs text-slate-500">AI-generated draft</span>
          )}
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            AI-generated content
          </p>
          <TextArea
            label="Answer (editable)"
            placeholder="Generate an answer to edit here."
            rows={7}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            disabled={generateRequest.isLoading}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            onClick={handleCopy}
            disabled={!answer || generateRequest.isLoading}
          >
            {copied ? 'Copied' : 'Copy to clipboard'}
          </Button>
        </div>
        <Feedback
          feature="tailored_answer"
          referenceId={aiCallLogId}
          pendingText="Feedback available once the answer is generated."
          placeholder="Share quick feedback about the answer."
          disabled={generateRequest.isLoading}
        />
        <ErrorAlert message={generateRequest.error} />
      </div>
    </div>
  )
}

export default TailoredAnswerPage
