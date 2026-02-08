import { useEffect, useState } from 'react'
import { post } from '../../services/apiClient.js'
import TextArea from './TextArea.jsx'

function Feedback({ feature, referenceId, pendingText, placeholder, disabled = false }) {
  const [feedback, setFeedback] = useState(null)
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackError, setFeedbackError] = useState('')
  const [feedbackLoading, setFeedbackLoading] = useState(false)

  useEffect(() => {
    setFeedback(null)
    setFeedbackText('')
    setFeedbackError('')
    setFeedbackLoading(false)
  }, [referenceId])

  const handleFeedback = async (rating) => {
    if (!referenceId || feedbackLoading || feedback || disabled) return
    setFeedbackError('')
    setFeedbackLoading(true)

    try {
      await post('/api/feedback/ai', {
        ai_call_log_id: referenceId,
        rating,
        feature,
        comment: feedbackText.trim() || undefined,
      })
      setFeedback(rating)
    } catch {
      setFeedbackError('Unable to send feedback. Please try again.')
    } finally {
      setFeedbackLoading(false)
    }
  }

  const isDisabled = disabled || feedbackLoading || !referenceId || Boolean(feedback)
  const hint = pendingText || 'Feedback available once the AI response is ready.'
  const inputPlaceholder = placeholder || 'Share quick feedback about the AI output.'

  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      <p className="text-sm font-semibold text-slate-900">Feedback</p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          className={`rounded-md border px-3 py-2 text-sm font-semibold transition ${
            feedback === 'up'
              ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
          onClick={() => handleFeedback('up')}
          disabled={isDisabled}
          type="button"
        >
          👍
        </button>
        <button
          className={`rounded-md border px-3 py-2 text-sm font-semibold transition ${
            feedback === 'down'
              ? 'border-rose-400 bg-rose-50 text-rose-700'
              : 'border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
          onClick={() => handleFeedback('down')}
          disabled={isDisabled}
          type="button"
        >
          👎
        </button>
        {!referenceId ? <span className="text-xs text-slate-400">{hint}</span> : null}
      </div>
      <div className="space-y-1">
        <label className="text-xs font-medium text-slate-600" htmlFor="feedbackText">
          Optional feedback (not required)
        </label>
        <TextArea
          id="feedbackText"
          placeholder={inputPlaceholder}
          rows={3}
          value={feedbackText}
          onChange={(event) => setFeedbackText(event.target.value)}
          disabled={feedbackLoading || Boolean(feedback) || disabled}
        />
      </div>
      {feedbackError ? <p className="text-xs text-rose-600">{feedbackError}</p> : null}
      {feedback ? (
        <p className="text-xs text-emerald-600">Thanks for the feedback!</p>
      ) : null}
    </div>
  )
}

export default Feedback
