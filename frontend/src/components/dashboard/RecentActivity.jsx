import EmptyState from '../common/EmptyState.jsx'
import LoadingSpinner from '../common/LoadingSpinner.jsx'

function RecentActivity({ items, isLoading }) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-4 py-6 text-sm text-slate-500">
        <LoadingSpinner size={16} />
        <span>Loading activity...</span>
      </div>
    )
  }

  if (!items?.length) {
    return <EmptyState message="No recent activity yet." />
  }

  return (
    <ul className="divide-y divide-slate-100">
      {items.map((activity) => (
        <li key={activity.id} className="px-4 py-4 sm:px-6">
          <p className="text-sm font-medium text-slate-900">{activity.title}</p>
          <p className="mt-1 text-xs text-slate-500">{activity.timestamp}</p>
        </li>
      ))}
    </ul>
  )
}

export default RecentActivity
