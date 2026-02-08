function Button({
  children,
  variant = 'primary',
  type = 'button',
  isLoading = false,
  disabled = false,
  onClick,
}) {
  const base =
    'inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 focus-visible:ring-offset-2'
  const variants = {
    primary:
      'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-500/20 hover:from-emerald-500 hover:to-teal-400',
    secondary:
      'border border-slate-200 bg-white/80 text-slate-700 shadow-sm hover:bg-white',
  }
  const state =
    disabled || isLoading ? 'opacity-60 cursor-not-allowed hover:from-emerald-600' : ''

  return (
    <button
      className={`${base} ${variants[variant] ?? variants.primary} ${state}`}
      disabled={disabled || isLoading}
      onClick={onClick}
      type={type}
    >
      {isLoading && (
        <span className="mr-2 inline-flex">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        </span>
      )}
      {children}
    </button>
  )
}

export default Button
