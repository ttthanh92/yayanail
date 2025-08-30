"use client";
export default function AdminCard({ title, actions, children, className = "" }) {
  return (
    <div className={`bg-white border border-rose-100 rounded-xl overflow-hidden card ${className}`}>
      <div className="px-4 py-3 border-b border-rose-100 flex items-center justify-between">
        <div className="font-semibold text-slate-900">{title}</div>
        <div className="flex items-center gap-2">{actions}</div>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}