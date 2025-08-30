"use client";
export default function AdminTable({ cols = [], rows = [], empty = "Chưa có dữ liệu." }) {
  if (!rows?.length) {
    return <div className="text-slate-500">{empty}</div>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-500">
            {cols.map((c) => (
              <th key={c} className="py-2 pr-4">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-rose-50">
              {r.map((cell, j) => (
                <td key={j} className="py-2 pr-4 text-slate-800">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}