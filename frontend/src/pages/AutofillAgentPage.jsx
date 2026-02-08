import { useState } from 'react'
import Button from '../components/common/Button.jsx'
import ErrorAlert from '../components/common/ErrorAlert.jsx'
import Feedback from '../components/common/Feedback.jsx'
import Input from '../components/common/Input.jsx'
import TextArea from '../components/common/TextArea.jsx'
import { post } from '../services/apiClient.js'
import useApiRequest from '../services/useApiRequest.js'

const buildAutofillState = (payload) => {
  const skills = Array.isArray(payload?.skills) ? payload.skills : []
  const experience = Array.isArray(payload?.experience_highlights)
    ? payload.experience_highlights
    : []

  return {
    full_name: payload?.full_name ?? '',
    email: payload?.email ?? '',
    phone: payload?.phone ?? '',
    location: payload?.location ?? '',
    linkedin: payload?.linkedin ?? '',
    portfolio: payload?.portfolio ?? '',
    summary: payload?.summary ?? '',
    skills_text: skills.join(', '),
    experience_text: experience.join('\n'),
    motivation: payload?.motivation ?? '',
  }
}

const buildCopyText = (data) => {
  if (!data) return ''
  return [
    `Full name: ${data.full_name}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone}`,
    `Location: ${data.location}`,
    `LinkedIn: ${data.linkedin}`,
    `Portfolio: ${data.portfolio}`,
    `Summary: ${data.summary}`,
    `Skills: ${data.skills_text}`,
    `Experience highlights:\n${data.experience_text}`,
    `Motivation: ${data.motivation}`,
  ].join('\n')
}

function AutofillAgentPage() {
  const [jobTitle, setJobTitle] = useState('')
  const [company, setCompany] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [autofill, setAutofill] = useState(null)
  const [copied, setCopied] = useState(false)
  const [copiedField, setCopiedField] = useState('')
  const [syncStatus, setSyncStatus] = useState({ message: '', isError: false })
  const [aiCallLogId, setAiCallLogId] = useState(null)
  const generateRequest = useApiRequest()

  const handleGenerate = async () => {
    setCopied(false)
    setCopiedField('')
    setSyncStatus({ message: '', isError: false })
    setAiCallLogId(null)
    generateRequest.clearError()

    if (!jobDescription.trim()) {
      generateRequest.setError('Job description is required.')
      return
    }

    const storedUserId = window.localStorage.getItem('user_id')
    const payload = {
      role: jobTitle,
      company,
      job_description: jobDescription,
      user_id: storedUserId ? Number(storedUserId) : undefined,
    }

    try {
      const response = await generateRequest.run(
        () => post('/api/generate/autofill', payload),
        'Unable to generate autofill suggestions. Please try again.',
      )
      if (response?.ai_error?.message) {
        generateRequest.setError(response.ai_error.message)
      }
      setAiCallLogId(response?.ai_call_log_id ?? null)
      setAutofill(buildAutofillState(response))
    } catch {
      return
    }
  }

  const handleCopy = async () => {
    if (!autofill) return
    await navigator.clipboard.writeText(buildCopyText(autofill))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleSyncExtension = () => {
    const token = window.localStorage.getItem('auth_token')
    if (!token) {
      setSyncStatus({
        message: 'Missing auth token. Please log in again.',
        isError: true,
      })
      return
    }
    if (!jobDescription.trim()) {
      setSyncStatus({ message: 'Add a job description before syncing.', isError: true })
      return
    }

    window.postMessage(
      {
        type: 'JAA_EXTENSION_SYNC',
        payload: {
          auth_token: token,
          job_description: jobDescription.trim(),
        },
      },
      window.location.origin,
    )

    setSyncStatus({ message: 'Sent settings to the extension.', isError: false })
  }

  const handleFieldCopy = async (fieldKey, value) => {
    if (!value) return
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
    } else {
      const temp = document.createElement('textarea')
      temp.value = value
      document.body.appendChild(temp)
      temp.select()
      document.execCommand('copy')
      document.body.removeChild(temp)
    }
    setCopiedField(fieldKey)
    setTimeout(() => setCopiedField(''), 1500)
  }

  const previewFields = autofill
    ? [
        { key: 'full_name', label: 'Full Name', value: autofill.full_name },
        { key: 'email', label: 'Email', value: autofill.email },
        { key: 'phone', label: 'Phone', value: autofill.phone },
        { key: 'location', label: 'Location', value: autofill.location },
        { key: 'linkedin', label: 'LinkedIn', value: autofill.linkedin },
        { key: 'portfolio', label: 'Portfolio', value: autofill.portfolio },
        { key: 'summary', label: 'Summary', value: autofill.summary, multiline: true },
        { key: 'skills', label: 'Skills', value: autofill.skills_text },
        {
          key: 'experience',
          label: 'Experience Highlights',
          value: autofill.experience_text,
          multiline: true,
        },
        {
          key: 'motivation',
          label: 'Motivation Statement',
          value: autofill.motivation,
          multiline: true,
        },
      ]
    : []

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="section-title">Autofill Agent</h1>
        <p className="text-sm text-muted">
          Generate autofill-ready job application content using your profile.
        </p>
      </header>

      <section className="surface-card space-y-2 p-6">
        <h2 className="text-lg font-semibold text-slate-900">Live form automation</h2>
        <p className="text-sm text-slate-600">
          A companion Chrome extension performs live form filling on job application
          pages. This page generates the autofill data that the extension uses.
        </p>
        <div className="space-y-1 text-sm text-slate-600">
          <p className="font-semibold text-slate-700">Install (developer mode):</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Open chrome://extensions and enable Developer mode.</li>
            <li>Click “Load unpacked” and select the extension folder.</li>
            <li>Open a job application page and click “Autofill This Page”.</li>
          </ol>
        </div>
      </section>

      <section className="surface-card space-y-4 p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Role"
            placeholder="Product Engineer"
            value={jobTitle}
            onChange={(event) => setJobTitle(event.target.value)}
            disabled={generateRequest.isLoading}
          />
          <Input
            label="Company"
            placeholder="Northwind Labs"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            disabled={generateRequest.isLoading}
          />
        </div>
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
            onClick={handleGenerate}
            isLoading={generateRequest.isLoading}
            disabled={generateRequest.isLoading}
          >
            {generateRequest.isLoading ? 'Generating' : 'Generate autofill'}
          </Button>
          <Button
            variant="secondary"
            onClick={handleSyncExtension}
            disabled={generateRequest.isLoading}
          >
            Send to extension
          </Button>
          {generateRequest.isLoading ? (
            <div className="space-y-1 text-xs text-slate-500">
              <p>Generating autofill suggestions...</p>
              <ul className="space-y-1">
                <li>1. Reviewing your profile</li>
                <li>2. Matching job requirements</li>
                <li>3. Filling application fields</li>
              </ul>
            </div>
          ) : (
            <span className="text-xs text-slate-500">AI-generated draft</span>
          )}
        </div>
        {syncStatus.message ? (
          <p
            className={`text-xs ${
              syncStatus.isError ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {syncStatus.message}
          </p>
        ) : null}
        <ErrorAlert message={generateRequest.error} />
      </section>

      {autofill ? (
        <section className="surface-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Preview (fallback)</h2>
            <Button
              variant="secondary"
              onClick={handleCopy}
              disabled={generateRequest.isLoading}
            >
              {copied ? 'Copied' : 'Copy all'}
            </Button>
          </div>
          <p className="text-sm text-slate-600">
            If the extension cannot run, you can still copy each field and paste it
            manually into an application form.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {previewFields.map((field) => (
              <div key={field.key} className="surface-soft space-y-2 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {field.label}
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => handleFieldCopy(field.key, field.value)}
                    disabled={!field.value}
                  >
                    {copiedField === field.key ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                {field.value ? (
                  <p
                    className={`text-sm text-slate-900 ${
                      field.multiline ? 'whitespace-pre-line' : ''
                    }`}
                  >
                    {field.value}
                  </p>
                ) : (
                  <p className="text-sm text-slate-400">Not provided.</p>
                )}
              </div>
            ))}
          </div>
          <Feedback
            feature="autofill_agent"
            referenceId={aiCallLogId}
            pendingText="Feedback available once autofill is generated."
            placeholder="Share quick feedback about the autofill output."
            disabled={generateRequest.isLoading}
          />
        </section>
      ) : null}
    </div>
  )
}

export default AutofillAgentPage
