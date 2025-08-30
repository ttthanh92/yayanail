"use client";

import AdminToolbar from "../_components/AdminToolbar";
import AdminTable from "../_components/AdminTable";

const MOCK = [
  { time: "2025-08-28 09:12", actor: "admin@yaya", action: "Tạo đơn hàng HD2025-011" },
  { time: "2025-08-28 09:35", actor: "admin@yaya", action: "Xác nhận lịch hẹn appt-02" },
];

export default function HistoryPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Lịch sử</h1>
      <AdminToolbar placeholder="Lọc theo người dùng / hành động…" onSearch={() => {}} />
      <AdminTable
        cols={["Thời gian", "Người thực hiện", "Hành động"]}
        rows={MOCK.map((h) => [h.time, h.actor, h.action])}
        empty="Chưa có lịch sử."
      />
    </div>
  );
}