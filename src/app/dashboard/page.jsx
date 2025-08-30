"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  TrendingUp,
  CreditCard,
  Users,
  CalendarClock,
  Gift,
  AlertTriangle,
  DollarSign,
  Filter,
} from "lucide-react";

import {
  ResponsiveContainer,
  CartesianGrid,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// ===== Helpers ================================================================
const fmtMoney = (n) =>
  (Number(n) || 0).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + "đ";

const COLORS = ["#ef4444", "#06b6d4", "#8b5cf6", "#22c55e", "#f97316"];

const RANGE_PRESETS = [
  { k: "today", label: "Hôm nay" },
  { k: "7d", label: "7 ngày" },
  { k: "30d", label: "30 ngày" },
  { k: "custom", label: "Tùy chọn" },
];

// ===== Demo data (an toàn). Bật Firestore theo TODO nếu muốn live ============
function makeDemo() {
  // 12 ngày gần nhất
  const days = Array.from({ length: 12 }, (_, i) => `Ngày ${i + 1}`);
  const chart = days.map((d, i) => ({
    day: d,
    revenue: 200000 + Math.round(Math.random() * 400000),
    appointments: 3 + Math.round(Math.random() * 7),
    expenses: 120000 + Math.round(Math.random() * 160000),
  }));

  const payments = [
    { name: "Tiền mặt", value: 12 },
    { name: "Thẻ", value: 8 },
    { name: "Chuyển khoản", value: 5 },
  ];

  const recentOrders = Array.from({ length: 5 }, (_, i) => ({
    id: `HD202508-0${i + 1}`,
    customer: i % 2 ? "Mai Anh" : "Trần Trung Thành",
    method: i % 3 === 0 ? "cash" : i % 3 === 1 ? "card" : "bank",
    total: 250000 + Math.round(Math.random() * 450000),
    time: `0${9 + i}:1${i} • Hôm nay`,
    status: ["mới", "đang xử lý", "hoàn tất"][i % 3],
  }));

  const upcomingAppts = [
    { name: "Thành", phone: "0907***660", service: "Sơn gel", time: "10:30" },
    { name: "Mai Anh", phone: "09***", service: "Cắt – dưỡng", time: "11:15" },
    { name: "Hà My", phone: "093***", service: "Gỡ gel", time: "14:00" },
  ];

  const birthdays = [
    { name: "Thành", when: "02/09", email: "abc@x.com" },
    { name: "Lan", when: "03/09", email: "lan@x.com" },
    { name: "Hà", when: "06/09", email: "ha@x.com" },
  ];

  const lowStocks = [
    { name: "Nước rửa cọ 250ml", qty: 2 },
    { name: "Bông tẩy #A12", qty: 5 },
  ];

  return { chart, payments, recentOrders, upcomingAppts, birthdays, lowStocks };
}

// ===== Page ==================================================================
export default function DashboardPage() {
  const [range, setRange] = useState("today"); // today | 7d | 30d | custom
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [notifyOpen, setNotifyOpen] = useState(false);

  // TODO: thay bằng fetch Firestore theo khoảng thời gian `range`
  const { chart, payments, recentOrders, upcomingAppts, birthdays, lowStocks } =
    useMemo(() => makeDemo(), [range, customFrom, customTo]);

  // KPI quick numbers
  const kpi = useMemo(() => {
    const revenue = chart.reduce((s, d) => s + d.revenue, 0);
    const expenses = chart.reduce((s, d) => s + d.expenses, 0);
    const appts = chart.reduce((s, d) => s + d.appointments, 0);
    const newCustomers = 12; // TODO: thay bằng count khách mới theo range
    return { revenue, expenses, appts, newCustomers };
  }, [chart]);

  // Thông báo quan trọng trong ngày
  const notifications = useMemo(() => {
    const list = [];
    if (birthdays?.length) {
      list.push({
        type: "birthday",
        icon: <Gift className="w-4 h-4 text-rose-500" />,
        text: `Có ${birthdays.length} khách sắp sinh nhật (7 ngày).`,
        actions: "Gửi email chúc mừng",
      });
    }
    if (upcomingAppts?.length) {
      list.push({
        type: "appts",
        icon: <CalendarClock className="w-4 h-4 text-sky-600" />,
        text: `Hôm nay còn ${upcomingAppts.length} lịch hẹn chưa đến.`,
        actions: "Xem lịch tiếp theo",
      });
    }
    if (recentOrders?.length) {
      const newOrders = recentOrders.filter((o) => o.status === "mới").length;
      if (newOrders > 0) {
        list.push({
          type: "orders",
          icon: <CreditCard className="w-4 h-4 text-fuchsia-600" />,
          text: `Có ${newOrders} đơn online mới.`,
          actions: "Xem đơn",
        });
      }
    }
    if (lowStocks?.length) {
      list.push({
        type: "stock",
        icon: <AlertTriangle className="w-4 h-4 text-amber-500" />,
        text: `${lowStocks.length} mặt hàng gần hết.`,
        actions: "Kiểm tra tồn kho",
      });
    }
    return list;
  }, [birthdays, upcomingAppts, lowStocks, recentOrders]);

  const notifyCount = notifications.length;

  return (
    <div className="p-6 max-w-[1450px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-extrabold text-slate-900">Dashboard</h1>
          <span className="hidden sm:inline-flex items-center gap-2 text-sm font-semibold text-slate-700 bg-white border rounded-full px-3 py-1">
            <Filter className="w-4 h-4" />
            Bộ lọc
          </span>
        </div>

        {/* Range + Bell */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {RANGE_PRESETS.map((r) => (
              <button
                key={r.k}
                onClick={() => setRange(r.k)}
                className={
                  range === r.k
                    ? "px-3 h-10 rounded-full bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white font-semibold"
                    : "px-3 h-10 rounded-full border text-slate-800 font-semibold hover:bg-slate-50"
                }
              >
                {r.label}
              </button>
            ))}
            {range === "custom" && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="h-10 rounded-lg border px-3 font-semibold text-slate-800"
                />
                <span className="text-slate-500">→</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="h-10 rounded-lg border px-3 font-semibold text-slate-800"
                />
              </div>
            )}
          </div>

          <button
            onClick={() => setNotifyOpen(true)}
            className="relative p-2 rounded-full border hover:bg-rose-50"
            title="Thông báo"
          >
            <Bell className="w-5 h-5 text-slate-800" />
            {notifyCount > 0 && (
              <span className="absolute -top-1 -right-1 text-xs font-bold bg-rose-600 text-white rounded-full px-1.5">
                {notifyCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid md:grid-cols-4 gap-4 mb-5">
        <KpiCard
          title="Khách mới"
          value={kpi.newCustomers}
          suffix=""
          icon={<Users className="w-5 h-5" />}
          trend="+5.8%"
          color="from-sky-500 to-cyan-500"
        />
        <KpiCard
          title="Chi phí"
          value={fmtMoney(kpi.expenses)}
          icon={<CreditCard className="w-5 h-5" />}
          trend="+3.2%"
          color="from-rose-500 to-pink-500"
        />
        <KpiCard
          title="Doanh thu"
          value={fmtMoney(kpi.revenue)}
          icon={<DollarSign className="w-5 h-5" />}
          trend="+6.2%"
          color="from-amber-500 to-orange-500"
        />
        <KpiCard
          title="Lịch hẹn mới"
          value={kpi.appts}
          suffix=""
          icon={<CalendarClock className="w-5 h-5" />}
          trend="+8.1%"
          color="from-violet-500 to-fuchsia-500"
        />
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-4 mb-5">
        <div className="lg:col-span-2 bg-white rounded-xl border p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="font-bold text-slate-900">Nguồn doanh thu</div>
            <div className="text-sm text-slate-600">Theo ngày</div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chart} />
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="font-bold text-slate-900">Cơ cấu thanh toán</div>
            <div className="text-sm text-slate-600">Tổng quan</div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PaymentPie data={payments} />
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Mini KPI */}
      <div className="grid md:grid-cols-4 gap-4 mb-5">
        <MiniMetric label="Income" value={fmtMoney(kpi.revenue)} trend="+1.4%" />
        <MiniMetric label="Expenses" value={fmtMoney(kpi.expenses)} trend="-0.8%" down />
        <MiniMetric label="Spending" value={"1.500.000đ"} trend="+1.5%" />
        <MiniMetric label="Totals" value={"31.564.000đ"} trend="+7.6%" />
      </div>

      {/* Bottom tables */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Orders */}
        <div className="lg:col-span-2 bg-white rounded-xl border p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="font-bold text-slate-900">Đơn gần đây</div>
            <button className="text-sm font-semibold text-slate-700 underline underline-offset-4">
              Xem tất cả
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left bg-rose-50 text-slate-800">
                  <th className="p-2">Mã HĐ</th>
                  <th className="p-2">Khách</th>
                  <th className="p-2">PTTT</th>
                  <th className="p-2">Tổng</th>
                  <th className="p-2">Giờ</th>
                  <th className="p-2">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o, i) => (
                  <tr key={o.id} className="border-t">
                    <td className="p-2">
                      <button className="font-semibold text-rose-600 underline underline-offset-2">
                        {o.id}
                      </button>
                      {i === 0 && (
                        <span className="ml-2 text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                          Mới
                        </span>
                      )}
                    </td>
                    <td className="p-2 font-semibold text-slate-900">{o.customer}</td>
                    <td className="p-2">
                      <PaymentBadge method={o.method} />
                    </td>
                    <td className="p-2 font-semibold text-slate-900">{fmtMoney(o.total)}</td>
                    <td className="p-2 text-slate-700">{o.time}</td>
                    <td className="p-2">
                      <span
                        className={
                          "px-2 py-0.5 rounded-full text-xs font-bold " +
                          (o.status === "mới"
                            ? "bg-amber-100 text-amber-700"
                            : o.status === "đang xử lý"
                            ? "bg-sky-100 text-sky-700"
                            : "bg-emerald-100 text-emerald-700")
                        }
                      >
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right column: next appts + birthdays */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border p-4">
            <div className="font-bold text-slate-900 mb-2">Lịch hẹn sắp tới</div>
            {upcomingAppts.length === 0 ? (
              <div className="text-slate-600">Không có lịch hẹn.</div>
            ) : (
              <ul className="space-y-2">
                {upcomingAppts.map((a, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between border rounded-lg px-3 py-2"
                  >
                    <div className="font-semibold text-slate-900">
                      {a.name} <span className="text-slate-600">• {a.service}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-800">{a.time}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-xl border p-4">
            <div className="font-bold text-slate-900 mb-2">
              Sinh nhật 7 ngày tới ({birthdays.length})
            </div>
            {birthdays.length === 0 ? (
              <div className="text-slate-600">Không có sinh nhật sắp tới.</div>
            ) : (
              <ul className="space-y-2">
                {birthdays.map((b, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between rounded-lg border px-3 py-2"
                  >
                    <div className="font-semibold text-slate-900">
                      {b.name}
                      <span className="ml-2 text-slate-600">{b.when}</span>
                    </div>
                    <button className="text-sm font-semibold underline underline-offset-4">
                      Gửi email
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-xl border p-4">
            <div className="font-bold text-slate-900 mb-2">Cảnh báo tồn kho</div>
            {lowStocks.length === 0 ? (
              <div className="text-slate-600">Không có cảnh báo.</div>
            ) : (
              <ul className="space-y-2">
                {lowStocks.map((s, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between rounded-lg border px-3 py-2"
                  >
                    <div className="font-semibold text-slate-900">{s.name}</div>
                    <span className="text-xs font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">
                      {s.qty} cái
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Notifications Modal */}
      {notifyOpen && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setNotifyOpen(false)}
          />
          <div className="absolute right-4 top-4 w-[420px] bg-white rounded-2xl shadow-2xl border overflow-hidden">
            <div className="p-4 border-b bg-gradient-to-r from-rose-50 to-pink-50">
              <div className="font-bold text-slate-900">
                Bạn có {notifyCount} thông báo
              </div>
              <div className="text-sm text-slate-600">
                Những việc quan trọng cần xử lý trong ngày
              </div>
            </div>
            <div className="p-3 space-y-2 max-h-[60vh] overflow-auto">
              {notifications.length === 0 ? (
                <div className="text-slate-600 px-2 py-3">Không có thông báo.</div>
              ) : (
                notifications.map((n, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-3 border rounded-xl px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      {n.icon}
                      <div className="font-semibold text-slate-900">{n.text}</div>
                    </div>
                    <button className="text-sm font-semibold underline underline-offset-4">
                      {n.actions}
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="p-3 border-t flex justify-end">
              <button
                onClick={() => setNotifyOpen(false)}
                className="px-4 h-10 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white font-semibold"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== Subcomponents ==========================================================
function KpiCard({ title, value, suffix = "", icon, trend, color = "from-rose-500 to-fuchsia-600" }) {
  return (
    <div className="bg-white border rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-bold text-slate-700">{title}</div>
        <div
          className={`w-8 h-8 rounded-full grid place-items-center text-white bg-gradient-to-br ${color}`}
        >
          {icon}
        </div>
      </div>
      <div className="mt-2 text-2xl font-extrabold text-slate-900">
        {value}
        {suffix}
      </div>
      <div className="mt-1 text-sm font-semibold text-emerald-600">{trend}</div>
    </div>
  );
}

function MiniMetric({ label, value, trend, down = false }) {
  return (
    <div className="bg-white rounded-xl border p-4">
      <div className="text-sm font-bold text-slate-700">{label}</div>
      <div className="text-2xl font-extrabold text-slate-900 mt-1">{value}</div>
      <div
        className={
          "text-sm font-semibold mt-1 " +
          (down ? "text-rose-600" : "text-emerald-600")
        }
      >
        {trend}
      </div>
    </div>
  );
}

function ComposedChart({ data }) {
  return (
    <BarChart data={data}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="day" />
      <YAxis />
      <Tooltip />
      <Legend />
      <Bar dataKey="revenue" name="Doanh thu" fill="#fb7185" radius={[6, 6, 0, 0]} />
      <Line
        type="monotone"
        dataKey="appointments"
        name="Lịch hẹn"
        stroke="#06b6d4"
        strokeWidth={2}
        dot={false}
      />
    </BarChart>
  );
}

function PaymentPie({ data }) {
  return (
    <PieChart>
      <Tooltip />
      <Legend />
      <Pie
        data={data}
        dataKey="value"
        nameKey="name"
        innerRadius={50}
        outerRadius={80}
        paddingAngle={4}
        stroke="#fff"
      >
        {data.map((_, i) => (
          <Cell key={i} fill={COLORS[i % COLORS.length]} />
        ))}
      </Pie>
    </PieChart>
  );
}

function PaymentBadge({ method }) {
  const map = {
    cash: { label: "Tiền mặt", cls: "bg-emerald-100 text-emerald-700" },
    card: { label: "Thẻ", cls: "bg-sky-100 text-sky-700" },
    bank: { label: "Chuyển khoản", cls: "bg-fuchsia-100 text-fuchsia-700" },
  };
  const m = map[method] || { label: method, cls: "bg-slate-100 text-slate-700" };
  return (
    <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${m.cls}`}>
      {m.label}
    </span>
  );
}