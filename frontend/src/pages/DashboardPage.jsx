import { useEffect, useMemo, useState } from 'react'
import ErrorAlert from '../components/common/ErrorAlert.jsx'
import LoadingSpinner from '../components/common/LoadingSpinner.jsx'
import RecentActivity from '../components/dashboard/RecentActivity.jsx'
import { get } from '../services/apiClient.js'
import useApiRequest from '../services/useApiRequest.js'

const fallbackOrder = [
  'Not Submitted',
  'Submitted',
  'Interview Requested',
  'Onsite / Video Interview',
  'Rejected',
  'Offer',
]

const buildRecentActivity = (pipeline) => {
  const items = pipeline
    .flatMap((stage) =>
      (stage.applications || []).map((application) => ({
        id: `${stage.status}-${application.id}`,
        title: `${application.company} - ${application.role}`,
        timestamp: stage.status,
      })),
    )
    .sort((a, b) => b.id.localeCompare(a.id))
    .slice(0, 5)

  return items
}

function DashboardPage() {
  const [dashboardData, setDashboardData] = useState(null)
  const summaryRequest = useApiRequest({ initialLoading: true })
  const { run: runSummary, isLoading, error } = summaryRequest

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await runSummary(
          () => get('/api/dashboard/summary'),
          'Unable to load dashboard data. Please try again.',
        )
        setDashboardData(response)
      } catch {
        return
      }
    }

    fetchSummary()
  }, [runSummary])

  const statusOrder = useMemo(() => {
    return dashboardData?.status_order?.length
      ? dashboardData.status_order
      : fallbackOrder
  }, [dashboardData])

  const pipeline = useMemo(() => {
    const stages = Array.isArray(dashboardData?.pipeline) ? dashboardData.pipeline : []
    if (!stages.length) return []

    const stagedByStatus = stages.reduce((acc, stage) => {
      acc[stage.status] = stage
      return acc
    }, {})

    const ordered = statusOrder.map(
      (status) => stagedByStatus[status] || { status, count: 0, applications: [] },
    )

    const extras = stages.filter(
      (stage) => !statusOrder.includes(stage.status) && stage.applications?.length,
    )

    return [...ordered, ...extras]
  }, [dashboardData, statusOrder])

  const recentActivity = useMemo(() => buildRecentActivity(pipeline), [pipeline])

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="section-title">Dashboard</h1>
        <p className="text-sm text-muted">
          Track your applications across each stage of your job search.
        </p>
      </header>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="eyebrow">Application pipeline</h2>
          <span className="text-xs text-slate-500">
            {dashboardData?.total_applications ?? 0} applications
          </span>
        </div>
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <LoadingSpinner size={16} />
            <span>Loading pipeline...</span>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pipeline.map((stage) => (
              <div key={stage.status} className="surface-card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {stage.status}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-900">
                      {stage.count ?? 0}
                    </p>
                  </div>
                  <span className="text-2xl">📌</span>
                </div>
                {stage.applications?.length ? (
                  <ul className="mt-4 space-y-2">
                    {stage.applications.map((application) => (
                      <li key={application.id} className="surface-soft px-3 py-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {application.company}
                        </p>
                        <p className="text-xs text-slate-600">{application.role}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">No applications yet.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="eyebrow">Recent activity</h2>
        <div className="surface-card">
          <RecentActivity items={recentActivity} isLoading={isLoading} />
        </div>
      </section>
      <ErrorAlert message={error} />
    </div>
  )
}

export default DashboardPage
