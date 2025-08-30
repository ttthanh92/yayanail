"use client";

import { useState } from "react";

export default function AdminToolbar({ onSearch, actions, placeholder = "Tìm kiếm..." }) {
  const [q, setQ] = useState("");
  return (
    <div className="card bg-white p-3 mb-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSearch?.(q)}
            placeholder={placeholder}
            className="w-full rounded-full pl-10 pr-3 py-2.5 bg-white border border-rose-100 outline-none focus:ring-2 focus:ring-rose-200 text-slate-700"
          />
          <svg className="w-5 h-5 text-slate-400 absolute left-3.5 top-2.5" viewBox="0 0 24 24" fill="none">
            <path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
          </svg>
        </div>
        <div className="flex gap-2">{actions}</div>
      </div>
    </div>
  );
}