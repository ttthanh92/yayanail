"use client";
export default function AdminToolbar({
  onAdd,
  onRefresh,
  search,
  onSearch,
  placeholder = "Tìm kiếm…",
  extra,
}) {
  return (
    <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
      <div className="flex items-center gap-2">
        {onAdd && (
          <button
            onClick={onAdd}
            className="px-3 py-2 rounded-lg text-sm text-white bg-gradient-to-r from-rose-500 to-fuchsia-600"
          >
            + Thêm mới
          </button>
        )}
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="px-3 py-2 rounded-lg text-sm border border-rose-200 hover:bg-rose-50"
          >
            Tải lại
          </button>
        )}
        {extra}
      </div>
      <div className="relative">
        <input
          value={search}
          onChange={(e) => onSearch?.(e.target.value)}
          placeholder={placeholder}
          className="w-72 max-w-full rounded-lg border border-rose-200 pl-10 pr-3 py-2.5 outline-none focus:ring-2 focus:ring-rose-200"
        />
        <svg className="w-5 h-5 text-slate-400 absolute left-3 top-2.5" viewBox="0 0 24 24" fill="none">
          <path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/>
        </svg>
      </div>
    </div>
  );