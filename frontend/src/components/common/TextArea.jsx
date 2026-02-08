function TextArea({
  id,
  label,
  placeholder,
  value,
  onChange,
  name,
  rows = 5,
  disabled = false,
}) {
  return (
    <div className="space-y-1">
      {label ? (
        <label className="text-sm font-medium text-slate-700" htmlFor={id}>
          {label}
        </label>
      ) : null}
      <textarea
        className="w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus-visible:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-200 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 disabled:focus-visible:ring-0"
        id={id}
        name={name}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        value={value}
        disabled={disabled}
      />
    </div>
  )
}

export default TextArea
