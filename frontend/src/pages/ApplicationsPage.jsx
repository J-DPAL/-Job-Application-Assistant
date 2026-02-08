import { useEffect, useMemo, useState } from 'react'
import Button from '../components/common/Button.jsx'
import ErrorAlert from '../components/common/ErrorAlert.jsx'
import Input from '../components/common/Input.jsx'
import LoadingSpinner from '../components/common/LoadingSpinner.jsx'
import { get, patch, post } from '../services/apiClient.js'
import useApiRequest from '../services/useApiRequest.js'

const STATUS_OPTIONS = [
  'Not Submitted',
  'Applied',
  'Submitted',
  'In Review',
  'Interview Scheduled',
  'Interviewing',
  'Offer',
  'Offer Accepted',
  'Rejected',
  'Withdrawn',
  'On Hold',
]

const buildStatusCounts = (applications) => {
  const counts = STATUS_OPTIONS.reduce((acc, status) => {
    acc[status] = 0
    return acc
  }, {})

  applications.forEach((application) => {
    if (counts[application.status] !== undefined) {
      counts[application.status] += 1
    } else {
      counts[application.status] = 1
    }
  })

  return counts
}

function ApplicationsPage() {
  const [applications, setApplications] = useState([])
  const [statusById, setStatusById] = useState({})
  const [formData, setFormData] = useState({
    company: '',
    role: '',
    status: STATUS_OPTIONS[0],
  })

  const loadRequest = useApiRequest({ initialLoading: true })
  const { run: runLoad, isLoading, error: loadError } = loadRequest
  const actionRequest = useApiRequest()

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const response = await runLoad(
          () => get('/api/applications'),
          'Unable to load applications. Please try again.',
        )
        const list = Array.isArray(response) ? response : []
        setApplications(list)
        setStatusById(
          list.reduce((acc, item) => {
            acc[item.id] = item.status
            return acc
          }, {}),
        )
      } catch {
        return
      }
    }

    fetchApplications()
  }, [runLoad])

  const statusCounts = useMemo(() => buildStatusCounts(applications), [applications])

  const handleFormChange = (field) => (event) => {
    setFormData((current) => ({ ...current, [field]: event.target.value }))
  }

  const handleAdd = async () => {
    actionRequest.clearError()

    if (!formData.company.trim() || !formData.role.trim()) {
      actionRequest.setError('Company and role are required.')
      return
    }

    try {
      const created = await actionRequest.run(
        () => post('/api/applications', formData),
        'Unable to add application. Please try again.',
      )
      setApplications((current) => [...current, created])
      setStatusById((current) => ({ ...current, [created.id]: created.status }))
      setFormData({ company: '', role: '', status: STATUS_OPTIONS[0] })
    } catch {
      return
    }
  }

  const handleStatusChange = (applicationId, value) => {
    setStatusById((current) => ({ ...current, [applicationId]: value }))
  }

  const handleUpdate = async (applicationId) => {
    actionRequest.clearError()

    const status = statusById[applicationId]
    if (!status) {
      actionRequest.setError('Status is required.')
      return
    }

    try {
      const updated = await actionRequest.run(
        () => patch(`/api/applications/${applicationId}`, { status }),
        'Unable to update application. Please try again.',
      )
      setApplications((current) =>
        current.map((item) => (item.id === applicationId ? updated : item)),
      )
    } catch {
      return
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="section-title">Applications</h1>
        <p className="text-sm text-muted">
          Track application status changes and stay organized.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="eyebrow">Status summary</h2>
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <LoadingSpinner size={16} />
            <span>Loading applications...</span>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(statusCounts).map(([status, count]) => (
              <div key={status} className="surface-card px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {status}
                </p>
                <p className="text-2xl font-semibold text-slate-900">{count}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card space-y-4 p-6">
        <h2 className="text-lg font-semibold text-slate-900">Add application</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Input
            label="Company"
            placeholder="Acme Co."
            value={formData.company}
            onChange={handleFormChange('company')}
            disabled={actionRequest.isLoading}
          />
          <Input
            label="Role"
            placeholder="Frontend Engineer"
            value={formData.role}
            onChange={handleFormChange('role')}
            disabled={actionRequest.isLoading}
          />
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700" htmlFor="status">
              Status
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm text-slate-900 focus-visible:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-200"
              id="status"
              value={formData.status}
              onChange={handleFormChange('status')}
              disabled={actionRequest.isLoading}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="primary"
            onClick={handleAdd}
            isLoading={actionRequest.isLoading}
            disabled={actionRequest.isLoading}
          >
            {actionRequest.isLoading ? 'Saving' : 'Add application'}
          </Button>
        </div>
        <ErrorAlert message={actionRequest.error} />
      </section>

      <section className="space-y-3">
        <h2 className="eyebrow">Your applications</h2>
        {applications.length === 0 && !isLoading ? (
          <div className="surface-soft px-4 py-6 text-sm text-slate-500">
            No applications yet. Add your first one above.
          </div>
        ) : (
          <div className="space-y-3">
            {applications.map((application) => (
              <div
                key={application.id}
                className="surface-card flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {application.company}
                  </p>
                  <p className="text-sm text-slate-600">{application.role}</p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <select
                    className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm text-slate-900 focus-visible:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-200"
                    value={statusById[application.id] || application.status}
                    onChange={(event) =>
                      handleStatusChange(application.id, event.target.value)
                    }
                    disabled={actionRequest.isLoading}
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="secondary"
                    onClick={() => handleUpdate(application.id)}
                    disabled={actionRequest.isLoading}
                  >
                    Update status
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <ErrorAlert message={loadError} />
    </div>
  )
}

export default ApplicationsPage
