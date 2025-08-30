"use client";

export default function AdminCard({ title, value, sub, right }) {
  return (
    <div className="card bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-slate-500 text-sm">{title}</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{value}</div>
          {sub ? <div className="text-xs text-slate-500 mt-1">{sub}</div> : null}
        </div>
        {right}
      </div>
    </div>
  );
}