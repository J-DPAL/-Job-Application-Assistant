function LoadingSpinner({ size = 20 }) {
  const dimension = `${size}px`

  return (
    <span
      aria-hidden="true"
      className="inline-flex animate-spin rounded-full border-2 border-slate-300 border-t-transparent"
      style={{ width: dimension, height: dimension }}
    />
  )
}

export default LoadingSpinner
