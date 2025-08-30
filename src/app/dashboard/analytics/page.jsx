"use client";

import AdminCard from "../_components/AdminCard";

export default function AnalyticsPage() {
  const kpis = [
    { title: "Doanh thu hôm nay", value: "4,250,000đ", sub: "↑ 12% vs hôm qua" },
    { title: "Đơn hôm nay", value: "18", sub: "↑ 3 đơn" },
    { title: "Khách mới", value: "6", sub: "↓ 1 khách" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Thống kê</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
        {kpis.map((k) => (
          <AdminCard key={k.title} title={k.title} value={k.value} sub={k.sub} />
        ))}
      </div>

      <div className="card bg-white p-6 text-slate-600">
        Khu vực biểu đồ (đường/cột/pie) — Có thể thêm recharts sau.  
        Tạm thời là placeholder để chạy ổn định.
      </div>
    </div>
  );
}