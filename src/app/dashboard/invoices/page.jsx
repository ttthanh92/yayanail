"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  query as fsQuery,
  orderBy,
} from "firebase/firestore";
import {
  Search,
  RotateCcw,
  XCircle,
  CreditCard,
  Banknote,
  Bike,
} from "lucide-react";

/* =============== Helpers =============== */

function toDate(v) {
  if (!v) return null;
  if (v?.toDate) return v.toDate();
  try {
    return new Date(v);
  } catch {
    return null;
  }
}
function fmtDate(d) {
  if (!d) return "—";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
function fmtMoney(n) {
  return Number(n || 0).toLocaleString("vi-VN") + "đ";
}

/** Mã hiển thị: HDddMMyyyy-stt (stt theo thứ tự trong cùng 1 ngày) */
function displayCode(inv, indexInDay) {
  const d = toDate(inv?.createdAt);
  if (!d) return `HD----${String(indexInDay + 1).padStart(2, "0")}`;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `HD${dd}${mm}${yyyy}-${indexInDay + 1}`;
}

function methodBadge(m) {
  if (m === "COD")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-green-100 text-green-700 font-semibold text-xs">
        <Bike className="w-3 h-3" /> COD
      </span>
    );
  if (m === "Tiền mặt")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-200 text-slate-800 font-semibold text-xs">
        <Banknote className="w-3 h-3" /> Tiền mặt
      </span>
    );
  if (m === "Chuyển khoản")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-100 text-blue-700 font-semibold text-xs">
        <CreditCard className="w-3 h-3" /> Chuyển khoản
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-600 font-semibold text-xs">
      {m || "—"}
    </span>
  );
}

/* =============== Page =============== */

export default function InvoicesPage() {
  const router = useRouter();

  const [raw, setRaw] = useState([]); // tất cả hoá đơn
  const [loading, setLoading] = useState(true);

  // Bộ lọc
  const [q, setQ] = useState("");
  const [from, setFrom] = useState(""); // yyyy-mm-dd
  const [to, setTo] = useState(""); // yyyy-mm-dd
  const [method, setMethod] = useState("ALL");
  const [status, setStatus] = useState("ALL");

  // Tải dữ liệu, sort mới nhất lên đầu
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const snap = await getDocs(
          fsQuery(collection(db, "invoices"), orderBy("createdAt", "desc"))
        );
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setRaw(rows);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Tính stt trong ngày để hiển thị code
  const rowsWithCode = useMemo(() => {
    // group by yyyy-mm-dd
    const groups = new Map();
    for (const inv of raw) {
      const d = toDate(inv.createdAt);
      const key = d
        ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
            d.getDate()
          ).padStart(2, "0")}`
        : "unknown";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(inv);
    }
    // trong mỗi ngày, giữ theo thứ tự đang có (đã là desc)
    const out = [];
    for (const [, list] of groups) {
      list.forEach((inv, idx) => {
        out.push({ ...inv, _code: displayCode(inv, idx), _indexInDay: idx });
      });
    }
    // Toàn bộ vẫn giữ thứ tự desc theo createdAt
    out.sort((a, b) => {
      const da = toDate(a.createdAt)?.getTime() || 0;
      const db = toDate(b.createdAt)?.getTime() || 0;
      return db - da;
    });
    return out;
  }, [raw]);

  // Hoá đơn mới nhất (đầu danh sách)
  const newestId = rowsWithCode[0]?.id;

  // Tổng tiền theo items/discount
  const calcTotal = (inv) => {
    const subtotal = (inv?.items || []).reduce(
      (s, it) => s + Number(it.qty || 0) * Number(it.price || 0),
      0
    );
    return Math.max(0, subtotal - Number(inv?.discount || 0));
  };

  // Áp dụng bộ lọc
  const filtered = rowsWithCode.filter((inv) => {
    // search text
    const text = q.trim().toLowerCase();
    if (text) {
      const hay =
        (inv._code || "").toLowerCase() +
        " " +
        (inv.id || "").toLowerCase() +
        " " +
        (inv.customerName || "").toLowerCase() +
        " " +
        (inv.customerPhone || "") +
        " " +
        (inv.customerEmail || "").toLowerCase();
      if (!hay.includes(text)) return false;
    }

    // date range
    const d = toDate(inv.createdAt);
    if (from) {
      const f = new Date(from + "T00:00:00");
      if (d < f) return false;
    }
    if (to) {
      const t = new Date(to + "T23:59:59");
      if (d > t) return false;
    }

    // method
    if (method !== "ALL") {
      if ((inv.method || "").toLowerCase() !== method.toLowerCase()) return false;
    }

    // status (nếu chưa dùng có thể để ALL)
    if (status !== "ALL") {
      if ((inv.status || "done") !== status) return false;
    }

    return true;
  });

  const resetFilters = () => {
    setQ("");
    setFrom("");
    setTo("");
    setMethod("ALL");
    setStatus("ALL");
  };

  return (
    <div className="p-6">
      {/* Heading */}
      <h1 className="text-3xl font-extrabold bg-gradient-to-r from-rose-600 to-fuchsia-600 bg-clip-text text-transparent mb-4">
        Hoá đơn
      </h1>

      {/* Bộ lọc (giữ layout như hiện tại) */}
      <div className="bg-white border border-rose-100 rounded-2xl p-4 mb-4 shadow-sm">
        <div className="font-semibold text-slate-900 mb-3">Bộ lọc</div>

        <div className="grid gap-3 sm:grid-cols-12">
          {/* Search */}
          <div className="sm:col-span-4">
            <div className="flex items-center gap-2 border rounded-lg px-3 h-11">
              <Search className="w-4 h-4 text-slate-500" />
              <input
                className="flex-1 outline-none text-slate-900 placeholder:text-slate-500"
                placeholder="Tìm mã HĐ, Tên KH, Email, SĐT… (gõ 3 ký tự)"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>

          {/* From */}
          <div className="sm:col-span-2">
            <input
              type="date"
              className="border rounded-lg px-3 h-11 w-full text-slate-900"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>

          {/* To */}
          <div className="sm:col-span-2">
            <input
              type="date"
              className="border rounded-lg px-3 h-11 w-full text-slate-900"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>

          {/* Method */}
          <div className="sm:col-span-2">
            <select
              className="border rounded-lg px-3 h-11 w-full text-slate-900"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="ALL">Phương thức</option>
              <option>Tiền mặt</option>
              <option>Chuyển khoản</option>
              <option>COD</option>
            </select>
          </div>

          {/* Status */}
          <div className="sm:col-span-2">
            <select
              className="border rounded-lg px-3 h-11 w-full text-slate-900"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="ALL">Trạng thái (tuỳ chọn)</option>
              <option value="done">Hoàn tất</option>
              <option value="cancel">Huỷ</option>
              <option value="pending">Tạm giữ</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-lg border hover:bg-slate-50"
          >
            <RotateCcw className="w-4 h-4" />
            Làm mới
          </button>
          <button
            onClick={() => {
              setQ("");
              setFrom("");
              setTo("");
              setMethod("ALL");
              setStatus("ALL");
            }}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
          >
            <XCircle className="w-4 h-4" />
            Xoá bộ lọc
          </button>
        </div>
      </div>

      {/* Danh sách */}
      <div className="bg-white border border-rose-100 rounded-2xl p-4 shadow-sm">
        <div className="font-bold text-xl mb-3 text-slate-900">Danh sách hoá đơn</div>

        {loading ? (
          <div className="text-slate-600">Đang tải dữ liệu…</div>
        ) : filtered.length === 0 ? (
          <div className="text-slate-600">Chưa có hoá đơn nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-rose-50 text-slate-800 text-left">
                  <th className="p-2">Mã HĐ</th>
                  <th className="p-2">Khách hàng</th>
                  <th className="p-2">Tổng cộng</th>
                  <th className="p-2">Phương thức</th>
                  <th className="p-2">Ngày tạo</th>
                  <th className="p-2">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const total = calcTotal(inv);
                  const d = toDate(inv.createdAt);
                  const isNewest = inv.id === newestId;
                  return (
                    <tr
                      key={inv.id}
                      className={`border-t ${
                        isNewest ? "bg-yellow-50/60" : ""
                      }`}
                    >
                      <td className="p-2 font-semibold">
                        <button
                          className={`underline underline-offset-2 ${
                            isNewest
                              ? "text-amber-700 decoration-amber-400"
                              : "text-rose-700 decoration-rose-300"
                          } hover:opacity-80`}
                          title="Xem hoá đơn chi tiết"
                          onClick={() =>
                            router.push(`/dashboard/invoices/${inv.id}`)
                          }
                        >
                          {inv._code}
                        </button>
                        {isNewest && (
                          <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-200 text-amber-900">
                            Mới
                          </span>
                        )}
                      </td>
                      <td className="p-2 text-slate-900">
                        <div className="font-semibold">
                          {inv.customerName || "—"}
                        </div>
                        <div className="text-slate-600 text-xs">
                          {inv.customerPhone || "—"} • {inv.customerEmail || "—"}
                        </div>
                      </td>
                      <td className="p-2 font-semibold text-slate-900">
                        {fmtMoney(total)}
                      </td>
                      <td className="p-2">{methodBadge(inv.method)}</td>
                      <td className="p-2 text-slate-900">{fmtDate(d)}</td>
                      <td className="p-2 text-slate-900">{inv.status || "done"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}