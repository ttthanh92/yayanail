"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/firebase";
import {
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
  Timestamp,
} from "firebase/firestore";
import {
  ArrowLeft,
  Printer,
  Mail,
  Pencil,
  Trash2,
  CreditCard,
  Banknote,
  Bike,
} from "lucide-react";
import emailjs from "@emailjs/browser";

/** ---------------- Utilities ---------------- */
function toDate(v) {
  if (!v) return null;
  if (v?.toDate) return v.toDate();
  try {
    return new Date(v);
  } catch {
    return null;
  }
}
function formatDateTime(v) {
  const d = toDate(v);
  if (!d || isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
function money(n) {
  const x = Number(n || 0);
  return x.toLocaleString("vi-VN") + " đ";
}
const methodBadge = (m) => {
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
};

/** ---------------- Edit Modal ---------------- */
function EditInvoiceModal({ open, onClose, invoice, onSave }) {
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    items: [],
    note: "",
    discount: 0,
    couponCode: "",
    method: "Tiền mặt",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !invoice) return;
    setForm({
      customerName: invoice.customerName || "",
      customerPhone: invoice.customerPhone || "",
      customerEmail: invoice.customerEmail || "",
      items: Array.isArray(invoice.items) ? [...invoice.items] : [],
      note: invoice.note || "",
      discount: Number(invoice.discount || 0),
      couponCode: invoice.couponCode || "",
      method: invoice.method || "Tiền mặt",
    });
  }, [open, invoice]);

  const setItem = (idx, patch) => {
    setForm((s) => {
      const next = [...s.items];
      next[idx] = { ...next[idx], ...patch };
      return { ...s, items: next };
    });
  };
  const addItem = () => {
    setForm((s) => ({
      ...s,
      items: [
        ...s.items,
        { name: "", type: "service", qty: 1, price: 0 }, // type: service|product
      ],
    }));
  };
  const removeItem = (idx) => {
    setForm((s) => ({
      ...s,
      items: s.items.filter((_, i) => i !== idx),
    }));
  };

  const subtotal = useMemo(
    () =>
      (form.items || []).reduce(
        (sum, it) => sum + Number(it.qty || 0) * Number(it.price || 0),
        0
      ),
    [form.items]
  );
  const total = Math.max(0, subtotal - Number(form.discount || 0));

  const save = async () => {
    if (!invoice?.id) return;
    try {
      setSaving(true);
      await onSave?.({
        ...form,
        subtotal,
        total,
        updatedAt: new Date(),
      });
      onClose?.();
    } catch (e) {
      alert("Lỗi lưu hoá đơn.");
      console.warn(e);
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-x-0 top-8 mx-auto w-[95vw] max-w-4xl bg-white rounded-2xl shadow-2xl border border-rose-100 overflow-hidden">
        <div className="p-4 border-b bg-gradient-to-r from-rose-50 to-pink-50 flex items-center justify-between">
          <div className="font-bold text-slate-900">Sửa hoá đơn</div>
          <button onClick={onClose} className="px-3 py-2 rounded-lg hover:bg-rose-100">
            Đóng
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              className="border rounded-lg px-3 h-11 text-slate-900"
              placeholder="Tên khách hàng"
              value={form.customerName}
              onChange={(e) => setForm((s) => ({ ...s, customerName: e.target.value }))}
            />
            <input
              className="border rounded-lg px-3 h-11 text-slate-900"
              placeholder="SĐT"
              value={form.customerPhone}
              onChange={(e) => setForm((s) => ({ ...s, customerPhone: e.target.value }))}
            />
            <input
              className="border rounded-lg px-3 h-11 text-slate-900"
              placeholder="Email"
              type="email"
              value={form.customerEmail}
              onChange={(e) => setForm((s) => ({ ...s, customerEmail: e.target.value }))}
            />
          </div>

          <div>
            <div className="font-semibold text-slate-900 mb-2">Dòng hàng</div>
            <div className="grid grid-cols-12 gap-2 text-sm font-semibold text-slate-700">
              <div className="col-span-5">Tên</div>
              <div className="col-span-2">Loại</div>
              <div className="col-span-2">SL</div>
              <div className="col-span-2">Đơn giá</div>
              <div className="col-span-1 text-center">Xoá</div>
            </div>
            {(form.items || []).map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 mt-2">
                <input
                  className="col-span-5 border rounded-lg px-3 h-10"
                  value={it.name}
                  onChange={(e) => setItem(idx, { name: e.target.value })}
                  placeholder="Tên dịch vụ / sản phẩm"
                />
                <select
                  className="col-span-2 border rounded-lg px-3 h-10"
                  value={it.type || "service"}
                  onChange={(e) => setItem(idx, { type: e.target.value })}
                >
                  <option value="service">Dịch vụ</option>
                  <option value="product">Sản phẩm</option>
                </select>
                <input
                  type="number"
                  className="col-span-2 border rounded-lg px-3 h-10"
                  value={it.qty}
                  min={1}
                  onChange={(e) => setItem(idx, { qty: Number(e.target.value) })}
                />
                <input
                  type="number"
                  className="col-span-2 border rounded-lg px-3 h-10"
                  value={it.price}
                  min={0}
                  onChange={(e) => setItem(idx, { price: Number(e.target.value) })}
                />
                <button
                  onClick={() => removeItem(idx)}
                  className="col-span-1 px-3 h-10 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700"
                  title="Xoá dòng"
                >
                  <Trash2 className="w-4 h-4 mx-auto" />
                </button>
              </div>
            ))}
            <button
              onClick={addItem}
              className="mt-3 px-4 h-10 rounded-lg border border-rose-200 hover:bg-rose-50 text-slate-800"
            >
              + Thêm dòng hàng
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <input
              className="border rounded-lg px-3 h-11"
              placeholder="Mã ưu đãi"
              value={form.couponCode}
              onChange={(e) => setForm((s) => ({ ...s, couponCode: e.target.value }))}
            />
            <input
              type="number"
              className="border rounded-lg px-3 h-11"
              placeholder="Giảm giá (đ)"
              value={form.discount}
              min={0}
              onChange={(e) => setForm((s) => ({ ...s, discount: Number(e.target.value) }))}
            />
            <select
              className="border rounded-lg px-3 h-11"
              value={form.method}
              onChange={(e) => setForm((s) => ({ ...s, method: e.target.value }))}
            >
              <option>Tiền mặt</option>
              <option>Chuyển khoản</option>
              <option>COD</option>
            </select>
          </div>

          <textarea
            className="w-full border rounded-lg px-3 py-2 min-h-[80px]"
            placeholder="Ghi chú"
            value={form.note}
            onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
          />

          <div className="flex items-center justify-between pt-2">
            <div className="text-slate-700">
              Tạm tính: <b className="text-slate-900">{money(subtotal)}</b> •
              Giảm: <b className="text-slate-900">{money(form.discount)}</b>
            </div>
            <div className="text-lg font-extrabold text-slate-900">
              Tổng: {money(total)}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button onClick={onClose} className="px-4 h-11 rounded-lg border hover:bg-slate-50">
              Huỷ
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="px-4 h-11 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white disabled:opacity-60"
            >
              {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** ---------------- Page ---------------- */
export default function InvoiceDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [inv, setInv] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  // EmailJS init
  useEffect(() => {
    const pub = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;
    if (pub) {
      try {
        emailjs.init(pub);
      } catch (e) {
        console.warn("EmailJS init error:", e);
      }
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, "invoices", id));
        if (!snap.exists()) {
          alert("Không tìm thấy hoá đơn.");
          router.replace("/dashboard/invoices");
          return;
        }
        setInv({ id: snap.id, ...snap.data() });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const totals = useMemo(() => {
    if (!inv) return { subtotal: 0, discount: 0, total: 0 };
    const subtotal = (inv.items || []).reduce(
      (s, it) => s + Number(it.qty || 0) * Number(it.price || 0),
      0
    );
    const discount = Number(inv.discount || 0);
    return { subtotal, discount, total: Math.max(0, subtotal - discount) };
  }, [inv]);

  const printInvoice = () => window.print();

  const emailInvoice = async () => {
    if (!inv?.customerEmail) {
      alert("Hoá đơn không có email khách hàng.");
      return;
    }
    const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
    const templateId =
      process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID_ORDER ||
      process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID_APPT; // fallback nếu bạn dùng chung template
    const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      alert("Thiếu cấu hình EmailJS (.env.local).");
      return;
    }

    const itemsHtml =
      (inv.items || [])
        .map(
          (it) =>
            `<tr>
              <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb">${it.name || ""}</td>
              <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:center">${it.qty || 0
            }</td>
              <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${Number(
                it.price || 0
              ).toLocaleString()} đ</td>
            </tr>`
        )
        .join("") || "<tr><td colspan='3'>—</td></tr>";

    const params = {
      to_email: inv.customerEmail,
      to_name: inv.customerName || "Bạn",
      invoice_id: inv.id,
      method: inv.method || "—",
      created_at: formatDateTime(inv.createdAt),
      items_html: itemsHtml,
      subtotal: totals.subtotal.toLocaleString() + " đ",
      discount: totals.discount.toLocaleString() + " đ",
      total: totals.total.toLocaleString() + " đ",
      note: inv.note || "",
    };

    try {
      await emailjs.send(serviceId, templateId, params);
      alert("Đã gửi email hoá đơn cho khách.");
    } catch (e) {
      console.warn(e);
      alert("Gửi email thất bại.");
    }
  };

  const removeInvoice = async () => {
    if (!inv?.id) return;
    if (!confirm("Bạn có chắc muốn xoá hoá đơn này?")) return;
    try {
      await deleteDoc(doc(db, "invoices", inv.id));
      alert("Đã xoá hoá đơn.");
      router.replace("/dashboard/invoices");
    } catch (e) {
      console.warn(e);
      alert("Lỗi xoá hoá đơn.");
    }
  };

  const saveInvoice = async (patch) => {
    if (!inv?.id) return;
    await updateDoc(doc(db, "invoices", inv.id), patch);
    setInv((s) => ({ ...s, ...patch }));
  };

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">Đang tải hoá đơn…</div>
    );
  }
  if (!inv) return null;

  return (
    <div className="p-6 max-w-4xl mx-auto print:max-w-full">
      {/* Print stylesheet */}
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: white !important;
          }
          .print-card {
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}</style>

      {/* Top bar */}
      <div className="no-print flex items-center justify-between mb-4">
        <Link
          href="/dashboard/invoices"
          className="inline-flex items-center gap-2 px-3 h-10 rounded-lg border hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại
        </Link>

        <div className="flex gap-2">
          <button
            onClick={() => setEditOpen(true)}
            className="px-3 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 inline-flex items-center gap-2"
            title="Sửa hoá đơn"
          >
            <Pencil className="w-4 h-4" /> Sửa
          </button>
          <button
            onClick={emailInvoice}
            className="px-3 h-10 rounded-lg border border-rose-200 hover:bg-rose-50 text-slate-800 inline-flex items-center gap-2"
            title="Gửi email hoá đơn"
          >
            <Mail className="w-4 h-4" /> Gửi email
          </button>
          <button
            onClick={printInvoice}
            className="px-3 h-10 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white inline-flex items-center gap-2"
            title="In hoá đơn"
          >
            <Printer className="w-4 h-4" /> In
          </button>
          <button
            onClick={removeInvoice}
            className="px-3 h-10 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 inline-flex items-center gap-2"
            title="Xoá hoá đơn"
          >
            <Trash2 className="w-4 h-4" /> Xoá
          </button>
        </div>
      </div>

      {/* Invoice Card */}
      <div className="print-card bg-white border border-rose-100 rounded-2xl shadow-sm p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-2xl font-extrabold text-slate-900">
              YAYA NAIL – HOÁ ĐƠN
            </div>
            <div className="text-sm text-slate-600">
              Mã HĐ: <b className="text-slate-900">{inv.id}</b>
            </div>
            <div className="text-sm text-slate-600">
              Ngày tạo: <b className="text-slate-900">{formatDateTime(inv.createdAt)}</b>
            </div>
            <div className="mt-2">{methodBadge(inv.method)}</div>
          </div>

          <div className="text-sm">
            <div className="text-slate-600">Khách hàng</div>
            <div className="text-slate-900 font-semibold">
              {inv.customerName || "—"}
            </div>
            <div className="text-slate-800">{inv.customerPhone || "—"}</div>
            <div className="text-slate-800">{inv.customerEmail || "—"}</div>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left bg-rose-50 text-slate-800">
                <th className="p-2">Tên</th>
                <th className="p-2 w-24">Loại</th>
                <th className="p-2 w-20">SL</th>
                <th className="p-2 w-36 text-right">Đơn giá</th>
                <th className="p-2 w-36 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {(inv.items || []).map((it, idx) => {
                const line = Number(it.qty || 0) * Number(it.price || 0);
                return (
                  <tr key={idx} className="border-t">
                    <td className="p-2 text-slate-900">{it.name || "—"}</td>
                    <td className="p-2">{it.type === "product" ? "Sản phẩm" : "Dịch vụ"}</td>
                    <td className="p-2">{it.qty || 0}</td>
                    <td className="p-2 text-right">{money(it.price)}</td>
                    <td className="p-2 text-right">{money(line)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid sm:grid-cols-2 gap-4 items-start">
          <div className="text-sm">
            <div className="text-slate-600">Ghi chú</div>
            <div className="text-slate-900">{inv.note || "—"}</div>

            {/* Chuyển khoản: VietQR + Bank info */}
            {inv.method === "Chuyển khoản" && (
              <div className="mt-4 p-3 rounded-xl border bg-blue-50">
                <div className="font-semibold text-blue-800 mb-2">Thanh toán chuyển khoản</div>
                <div className="text-slate-800">
                  Ngân hàng: <b>Techcombank</b><br />
                  STK: <b>19070002035013</b><br />
                  Chủ TK: <b>Trương Thị Thanh Nhã</b>
                </div>
                <div className="mt-2 text-xs text-slate-600">
                  Nội dung chuyển khoản gợi ý: <b>{`INV-${inv.id}`}</b>
                </div>
                {/* VietQR (tham khảo, chỉ là ảnh nhúng) */}
                <div className="mt-3">
                  <img
                    alt="VietQR"
                    className="w-52 h-52 rounded-lg border"
                    // Bạn có thể thay đường dẫn QR theo dịch vụ bạn dùng.
                    src={`https://img.vietqr.io/image/techcombank-19070002035013-compact2.png?amount=${totals.total}&addInfo=INV-${encodeURIComponent(
                      inv.id
                    )}`}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col items-end gap-1 text-sm">
            <div className="w-full sm:w-80 flex justify-between">
              <span className="text-slate-600">Tạm tính</span>
              <span className="font-semibold text-slate-900">{money(totals.subtotal)}</span>
            </div>
            <div className="w-full sm:w-80 flex justify-between">
              <span className="text-slate-600">
                Giảm giá {inv.couponCode ? `(${inv.couponCode})` : ""}
              </span>
              <span className="font-semibold text-slate-900">- {money(totals.discount)}</span>
            </div>
            <div className="w-full sm:w-80 h-px bg-rose-100 my-1" />
            <div className="w-full sm:w-80 flex justify-between text-base">
              <span className="font-bold text-slate-900">Tổng cộng</span>
              <span className="font-extrabold text-slate-900">{money(totals.total)}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 text-xs text-slate-500">
          Cảm ơn bạn đã ủng hộ Yaya Nail! Hẹn gặp lại 💅
        </div>
      </div>

      {/* Edit Modal */}
      <EditInvoiceModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        invoice={inv}
        onSave={saveInvoice}
      />
    </div>
  );
}