"use client";

export default function AdminTable({ cols = [], rows = [], empty = "Không có dữ liệu." }) {
  if (!rows?.length) {
    return <div className="card bg-white p-4 text-slate-500">{empty}</div>;
  }
  return (
    <div className="card bg-white p-0 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-500 border-b border-rose-100">
            {cols.map((c) => (
              <th key={c} className="py-2.5 px-3">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-rose-50">
              {r.map((cell, j) => (
                <td key={j} className="py-2.5 px-3 text-slate-800">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}