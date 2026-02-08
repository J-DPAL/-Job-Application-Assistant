function Input({
  id,
  label,
  placeholder,
  value,
  onChange,
  error,
  type = 'text',
  name,
  disabled = false,
}) {
  return (
    <div className="space-y-1">
      {label ? (
        <label className="text-sm font-medium text-slate-700" htmlFor={id}>
          {label}
        </label>
      ) : null}
      <input
        className={`w-full rounded-xl border bg-white/80 px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus-visible:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-200 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500 disabled:focus-visible:ring-0 ${
          error ? 'border-red-400 focus-visible:ring-red-200' : 'border-slate-200'
        }`}
        id={id}
        name={name}
        onChange={onChange}
        placeholder={placeholder}
        type={type}
        value={value}
        disabled={disabled}
      />
      {error ? <p className="text-xs text-red-500">{error}</p> : null}
    </div>
  )
}

export default Input
