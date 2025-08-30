"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  doc,
  updateDoc,
  getDoc,
  query,
  orderBy,
  where,
  startAt,
  endAt,
  limit as fbLimit,
} from "firebase/firestore";
import {
  Search,
  PlusCircle,
  Trash2,
  Edit,
  SendHorizonal,
  Eye,
  CheckCircle2,
  X,
  CalendarClock,
  FileSpreadsheet,
  UserPlus,
  AlertCircle,
} from "lucide-react";

/* ----------------------------- Helpers ----------------------------- */

const STATUS_OPTS = [
  { value: "pending", label: "Đang chờ" },
  { value: "done", label: "Hoàn tất" },
  { value: "cancelled", label: "Đã huỷ" },
];

function formatDateTime(v) {
  if (!v) return "—";
  try {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "—";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
  } catch {
    return "—";
  }
}

function pillClass(status) {
  switch (status) {
    case "done":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300";
    case "cancelled":
      return "bg-rose-50 text-rose-700 ring-1 ring-rose-300";
    default:
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-300";
  }
}

const useDebounce = (value, delay = 250) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
};

/* ------------------------------- Modal ------------------------------ */

function InfoItem({ label, value }) {
  return (
    <div>
      <div className="text-sm text-slate-600 font-semibold mb-1">{label}</div>
      <div className="font-semibold text-slate-900">{value}</div>
    </div>
  );
}

function DetailModal({ open, onClose, appt, onSendEmail, onMarkDone, onCancel }) {
  const router = useRouter();
  if (!open || !appt) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-x-0 top-12 mx-auto w-[95vw] max-w-3xl bg-white rounded-2xl shadow-2xl border border-rose-100 overflow-hidden">
        <div className="p-4 border-b border-rose-100 bg-gradient-to-r from-rose-50 to-pink-50 flex items-center justify-between">
          <div className="font-extrabold text-slate-900 text-xl flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-rose-600" />
            Chi tiết lịch hẹn
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-rose-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-slate-900">
          <div className="grid sm:grid-cols-2 gap-3">
            <InfoItem label="Khách hàng" value={appt.customerName || "—"} />
            <InfoItem label="SĐT" value={appt.customerPhone || "—"} />
            <InfoItem label="Email" value={appt.customerEmail || "—"} />
            <InfoItem label="Dịch vụ" value={appt.service || "—"} />
            <InfoItem label="Thời gian" value={formatDateTime(appt.dateTime)} />
            <div>
              <div className="text-sm text-slate-600 font-semibold mb-1">Trạng thái</div>
              <div className={`inline-flex px-2.5 py-1 rounded-full text-sm font-bold ${pillClass(appt.status)}`}>
                {STATUS_OPTS.find((s) => s.value === appt.status)?.label || "—"}
              </div>
            </div>
            <div className="sm:col-span-2">
              <div className="text-sm text-slate-600 font-semibold mb-1">Ghi chú</div>
              <div className="p-3 rounded-lg border bg-slate-50 min-h-[48px]">{appt.note || "—"}</div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-2">
            <button
              onClick={() => onSendEmail?.(appt)}
              className="inline-flex items-center gap-2 px-3 h-11 rounded-lg border border-rose-300 hover:bg-rose-50"
            >
              <SendHorizonal className="w-4 h-4" /> Gửi email
            </button>
            <button
              onClick={() => onMarkDone?.(appt)}
              className="inline-flex items-center gap-2 px-3 h-11 rounded-lg bg-emerald-600 text-white hover:opacity-90"
            >
              <CheckCircle2 className="w-4 h-4" /> Hoàn tất
            </button>
            <button
              onClick={() => onCancel?.(appt)}
              className="inline-flex items-center gap-2 px-3 h-11 rounded-lg bg-rose-600 text-white hover:opacity-90"
            >
              <X className="w-4 h-4" /> Huỷ
            </button>
            <button
              onClick={() => router.push(`/dashboard/sales?fromAppt=${appt.id}`)}
              className="inline-flex items-center gap-2 px-3 h-11 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white hover:opacity-90"
            >
              <FileSpreadsheet className="w-4 h-4" /> Tạo hoá đơn
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Edit Modal ------------------------------ */

function EditModal({ open, onClose, appt, onSaved }) {
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    service: "",
    dateTime: "",
    note: "",
    status: "pending",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !appt) return;
    setForm({
      customerName: appt.customerName || "",
      customerPhone: appt.customerPhone || "",
      customerEmail: appt.customerEmail || "",
      service: appt.service || "",
      dateTime: appt.dateTime ? toLocal(appt.dateTime) : "",
      note: appt.note || "",
      status: appt.status || "pending",
    });
  }, [open, appt]);

  const toLocal = (v) => {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "";
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
  };

  const save = async () => {
    if (!appt?.id) return;
    try {
      setSaving(true);
      const payload = {
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        customerEmail: form.customerEmail.trim(),
        service: form.service.trim(),
        dateTime: form.dateTime ? new Date(form.dateTime).toISOString() : "",
        note: form.note.trim(),
        status: form.status,
      };
      await updateDoc(doc(db, "appointments", appt.id), payload);
      onSaved?.({ ...appt, ...payload });
      alert("Đã cập nhật lịch hẹn.");
      onClose?.();
    } catch (e) {
      console.warn(e);
      alert("Lỗi cập nhật lịch hẹn.");
    } finally {
      setSaving(false);
    }
  };

  if (!open || !appt) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-x-0 top-12 mx-auto w-[95vw] max-w-3xl bg-white rounded-2xl shadow-2xl border border-rose-100 overflow-hidden">
        <div className="p-4 border-b border-rose-100 bg-gradient-to-r from-rose-50 to-pink-50 flex items-center justify-between">
          <div className="font-extrabold text-slate-900 text-xl">Sửa lịch hẹn</div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-rose-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid sm:grid-cols-12 gap-3">
            <input
              className="border rounded-lg px-3 h-11 text-slate-900 sm:col-span-4"
              placeholder="Họ tên"
              value={form.customerName}
              onChange={(e) => setForm((s) => ({ ...s, customerName: e.target.value }))}
            />
            <input
              className="border rounded-lg px-3 h-11 text-slate-900 sm:col-span-4"
              placeholder="Số điện thoại"
              value={form.customerPhone}
              onChange={(e) => setForm((s) => ({ ...s, customerPhone: e.target.value }))}
            />
            <input
              className="border rounded-lg px-3 h-11 text-slate-900 sm:col-span-4"
              placeholder="Email"
              type="email"
              value={form.customerEmail}
              onChange={(e) => setForm((s) => ({ ...s, customerEmail: e.target.value }))}
            />
            <input
              className="border rounded-lg px-3 h-11 text-slate-900 sm:col-span-4"
              placeholder="Dịch vụ"
              value={form.service}
              onChange={(e) => setForm((s) => ({ ...s, service: e.target.value }))}
            />
            <input
              type="datetime-local"
              className="border rounded-lg px-3 h-11 text-slate-900 sm:col-span-5"
              value={form.dateTime}
              onChange={(e) => setForm((s) => ({ ...s, dateTime: e.target.value }))}
            />
            <select
              className="border rounded-lg px-3 h-11 text-slate-900 sm:col-span-3"
              value={form.status}
              onChange={(e) => setForm((s) => ({ ...s, status: e.target.value }))}
            >
              {STATUS_OPTS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <input
              className="border rounded-lg px-3 h-11 text-slate-900 sm:col-span-9"
              placeholder="Ghi chú"
              value={form.note}
              onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
            />
            <div className="sm:col-span-3 flex justify-end">
              <button
                onClick={save}
                disabled={saving}
                className="w-full h-11 px-4 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white disabled:opacity-60"
              >
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Page ------------------------------- */

export default function AppointmentsPage() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // form add
  const [newAppt, setNewAppt] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    service: "",
    dateTime: "",
    note: "",
  });

  // suggest create customer
  const [phoneChecked, setPhoneChecked] = useState("");
  const [customerExists, setCustomerExists] = useState(true);
  const [checking, setChecking] = useState(false);

  // autocomplete
  const [suggestions, setSuggestions] = useState([]);
  const [openSuggest, setOpenSuggest] = useState(false);
  const phoneDebounced = useDebounce(newAppt.customerPhone, 200);
  const phoneBoxRef = useRef(null);

  // modals
  const [detailOpen, setDetailOpen] = useState(false);
  const [current, setCurrent] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  // init emailjs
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

  // fetch
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const col = collection(db, "appointments");
        const snap = await getDocs(query(col, orderBy("createdAt", "desc")));
        setList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (e) {
        console.warn(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // phone autocomplete (prefix AND suffix)
  useEffect(() => {
    const run = async () => {
      const term = (phoneDebounced || "").trim();
      if (term.length < 3) {
        setSuggestions([]);
        setOpenSuggest(false);
        return;
      }

      try {
        // Ưu tiên tìm theo tiền tố (prefix) để dùng index
        const prefQ = query(
          collection(db, "customers"),
          orderBy("phone"),
          startAt(term),
          endAt(term + "\uf8ff"),
          fbLimit(8)
        );
        const prefSnap = await getDocs(prefQ);
        let arr = prefSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        // Nếu người dùng gõ 3 số cuối -> lọc client side theo hậu tố
        if (arr.length === 0 && term.length >= 3) {
          const sampleSnap = await getDocs(query(collection(db, "customers"), orderBy("createdAt", "desc"), fbLimit(50)));
          const sfx = term.slice(-3);
          arr = sampleSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((c) => (c.phone || "").endsWith(sfx))
            .slice(0, 8);
        }

        setSuggestions(arr);
        setOpenSuggest(arr.length > 0);
      } catch (e) {
        console.warn(e);
        setSuggestions([]);
        setOpenSuggest(false);
      }
    };
    run();
  }, [phoneDebounced]);

  // outside click to close suggest
  useEffect(() => {
    const onDoc = (e) => {
      if (!phoneBoxRef.current) return;
      if (!phoneBoxRef.current.contains(e.target)) setOpenSuggest(false);
    };
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return list.filter((a) => {
      const matchQ =
        (a.customerName || "").toLowerCase().includes(q) ||
        (a.customerPhone || "").includes(search) ||
        (a.customerEmail || "").toLowerCase().includes(q) ||
        (a.service || "").toLowerCase().includes(q);
      const matchS = statusFilter === "all" ? true : a.status === statusFilter;
      return matchQ && matchS;
    });
  }, [list, search, statusFilter]);

  /* ------------ CRUD + actions ------------ */

  const addAppt = async () => {
    const name = newAppt.customerName.trim();
    const phone = newAppt.customerPhone.trim();
    const email = newAppt.customerEmail.trim();
    const service = newAppt.service.trim();
    const dateTime = newAppt.dateTime.trim();
    const note = newAppt.note.trim();

    if (!name || !phone || !service || !dateTime) {
      alert("Vui lòng nhập Họ tên, SĐT, Dịch vụ và Thời gian!");
      return;
    }

    try {
      const id = `APPT-${Date.now()}`;
      await setDoc(doc(db, "appointments", id), {
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
        service,
        dateTime: new Date(dateTime).toISOString(),
        note,
        status: "pending",
        createdAt: new Date(),
      });
      setList((prev) => [
        { id, customerName: name, customerPhone: phone, customerEmail: email, service, dateTime, note, status: "pending", createdAt: new Date() },
        ...prev,
      ]);
      setNewAppt({
        customerName: "",
        customerPhone: "",
        customerEmail: "",
        service: "",
        dateTime: "",
        note: "",
      });
      setPhoneChecked("");
      setCustomerExists(true);
      setSuggestions([]);
      setOpenSuggest(false);
      alert("Đã thêm lịch hẹn.");
    } catch (e) {
      console.warn(e);
      alert("Lỗi thêm lịch hẹn.");
    }
  };

  const removeAppt = async (id) => {
    if (!confirm("Xoá lịch hẹn này?")) return;
    try {
      await deleteDoc(doc(db, "appointments", id));
      setList((s) => s.filter((x) => x.id !== id));
    } catch (e) {
      console.warn(e);
      alert("Lỗi xoá lịch hẹn.");
    }
  };

  const sendEmail = async (a) => {
    const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
    const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID_APPT;
    const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      alert("Thiếu cấu hình EmailJS (.env.local).");
      return;
    }
    if (!a?.customerEmail) {
      alert("Lịch hẹn chưa có email khách.");
      return;
    }

    const params = {
      to_email: a.customerEmail,
      to_name: a.customerName || "Bạn",
      customer_name: a.customerName || "Bạn",
      phone: a.customerPhone || "",
      service: a.service || "",
      time_display: formatDateTime(a.dateTime),
      note: a.note || "",
    };

    try {
      await emailjs.send(serviceId, templateId, params);
      alert("Đã gửi email xác nhận lịch hẹn.");
    } catch (e) {
      console.warn(e);
      alert("Gửi email thất bại.");
    }
  };

  const markDone = async (a) => {
    try {
      await updateDoc(doc(db, "appointments", a.id), { status: "done" });
      setList((s) => s.map((x) => (x.id === a.id ? { ...x, status: "done" } : x)));
      alert("Đã đánh dấu hoàn tất.");
    } catch (e) {
      console.warn(e);
      alert("Lỗi cập nhật trạng thái.");
    }
  };

  const cancelAppt = async (a) => {
    if (!confirm("Huỷ lịch hẹn này?")) return;
    try {
      await updateDoc(doc(db, "appointments", a.id), { status: "cancelled" });
      setList((s) => s.map((x) => (x.id === a.id ? { ...x, status: "cancelled" } : x)));
      alert("Đã huỷ lịch.");
    } catch (e) {
      console.warn(e);
      alert("Lỗi cập nhật trạng thái.");
    }
  };

  /* ---------- Suggest create Customer from phone ---------- */

  const checkPhoneExists = async () => {
    const phone = newAppt.customerPhone.trim();
    if (!phone || phone === phoneChecked) return;
    try {
      setChecking(true);
      setPhoneChecked(phone);
      const ref = doc(db, "customers", phone);
      const has = await getDoc(ref);
      setCustomerExists(has.exists());
    } catch (e) {
      console.warn(e);
      setCustomerExists(true);
    } finally {
      setChecking(false);
    }
  };

  const createCustomerQuick = async () => {
    const name = newAppt.customerName.trim() || "Khách lẻ";
    const phone = newAppt.customerPhone.trim();
    const email = newAppt.customerEmail.trim();
    if (!phone) return;

    try {
      const ref = doc(db, "customers", phone);
      const has = await getDoc(ref);
      if (has.exists()) {
        alert("Khách hàng đã tồn tại.");
        setCustomerExists(true);
        return;
      }
      await setDoc(ref, {
        name,
        phone,
        email,
        birthday: "",
        address: "",
        createdAt: new Date(),
      });
      setCustomerExists(true);
      alert("Đã tạo khách hàng mới.");
    } catch (e) {
      console.warn(e);
      alert("Lỗi tạo khách hàng.");
    }
  };

  const pickSuggestion = (c) => {
    setNewAppt((s) => ({
      ...s,
      customerName: c.name || s.customerName,
      customerPhone: c.phone || s.customerPhone,
      customerEmail: c.email || s.customerEmail,
    }));
    setOpenSuggest(false);
  };

  /* ------------------------------- UI ------------------------------- */

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-extrabold bg-gradient-to-r from-rose-600 to-fuchsia-600 bg-clip-text text-transparent mb-6 flex items-center gap-2">
        <CalendarClock className="w-7 h-7" /> Đặt hẹn
      </h1>

      {/* Bộ lọc / tìm kiếm */}
      <div className="bg-white border border-rose-100 rounded-xl p-4 mb-8 shadow-sm">
        <h2 className="font-bold text-lg mb-3 text-slate-900">Bộ lọc</h2>
        <div className="grid sm:grid-cols-12 gap-3">
          <div className="flex items-center gap-2 border rounded-lg px-3 h-11 sm:col-span-8">
            <Search className="w-4 h-4 text-slate-600" />
            <input
              placeholder="Tìm tên KH, SĐT, Email, dịch vụ…"
              className="flex-1 outline-none text-sm text-slate-900 placeholder:text-slate-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="border rounded-lg px-3 h-11 sm:col-span-4 text-slate-900 font-semibold"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            {STATUS_OPTS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Thêm lịch hẹn mới */}
      <div className="bg-white border border-rose-100 rounded-xl p-4 mb-8 shadow-sm">
        <h2 className="font-bold text-lg mb-3 flex items-center gap-2 text-slate-900">
          <PlusCircle className="w-5 h-5 text-rose-600" /> Thêm lịch hẹn
        </h2>
        <div className="grid sm:grid-cols-12 gap-3">
          <input
            className="border rounded-lg px-3 h-11 text-slate-900 placeholder:text-slate-500 sm:col-span-3"
            placeholder="Tên khách hàng"
            value={newAppt.customerName}
            onChange={(e) => setNewAppt({ ...newAppt, customerName: e.target.value })}
          />

          {/* Ô SĐT + gợi ý */}
          <div className="relative sm:col-span-3" ref={phoneBoxRef}>
            <input
              className="w-full border rounded-lg px-3 h-11 text-slate-900 placeholder:text-slate-500"
              placeholder="Số điện thoại"
              value={newAppt.customerPhone}
              onChange={(e) => setNewAppt({ ...newAppt, customerPhone: e.target.value })}
              onBlur={checkPhoneExists}
              onFocus={() => suggestions.length > 0 && setOpenSuggest(true)}
            />
            {openSuggest && suggestions.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-rose-200 rounded-lg shadow-lg overflow-hidden">
                {suggestions.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => pickSuggestion(c)}
                    className="w-full text-left px-3 py-2 hover:bg-rose-50 flex items-center justify-between"
                  >
                    <div className="font-semibold text-slate-900">{c.name || "—"}</div>
                    <div className="text-sm text-slate-600">{c.phone}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <input
            className="border rounded-lg px-3 h-11 text-slate-900 placeholder:text-slate-500 sm:col-span-3"
            placeholder="Email"
            type="email"
            value={newAppt.customerEmail}
            onChange={(e) => setNewAppt({ ...newAppt, customerEmail: e.target.value })}
          />
          <input
            className="border rounded-lg px-3 h-11 text-slate-900 placeholder:text-slate-500 sm:col-span-3"
            placeholder="Dịch vụ"
            value={newAppt.service}
            onChange={(e) => setNewAppt({ ...newAppt, service: e.target.value })}
          />
          <input
            type="datetime-local"
            className="border rounded-lg px-3 h-11 text-slate-900 placeholder:text-slate-500 sm:col-span-6"
            value={newAppt.dateTime}
            onChange={(e) => setNewAppt({ ...newAppt, dateTime: e.target.value })}
          />
          <input
            className="border rounded-lg px-3 h-11 text-slate-900 placeholder:text-slate-500 sm:col-span-4"
            placeholder="Ghi chú"
            value={newAppt.note}
            onChange={(e) => setNewAppt({ ...newAppt, note: e.target.value })}
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              onClick={addAppt}
              className="w-full h-11 px-4 bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white rounded-lg hover:opacity-90 whitespace-nowrap font-semibold"
            >
              ➕ Lưu lịch hẹn
            </button>
          </div>
        </div>

        {/* Gợi ý tạo khách nếu chưa tồn tại */}
        {!customerExists && newAppt.customerPhone.trim() && (
          <div className="mt-3 flex items-center gap-3 p-3 rounded-lg border bg-amber-50 text-amber-800">
            <AlertCircle className="w-5 h-5" />
            <div className="flex-1">
              SĐT <b className="font-bold">{newAppt.customerPhone}</b> chưa có trong danh sách khách hàng.
            </div>
            <button
              onClick={createCustomerQuick}
              disabled={checking}
              className="inline-flex items-center gap-2 px-3 h-10 rounded-lg bg-amber-600 text-white hover:opacity-90"
            >
              <UserPlus className="w-4 h-4" /> {checking ? "Đang tạo..." : "Tạo khách hàng"}
            </button>
          </div>
        )}
      </div>

      {/* Danh sách lịch hẹn */}
      <div className="bg-white border border-rose-100 rounded-xl p-4 shadow-sm">
        <h2 className="font-extrabold text-xl mb-4 text-slate-900">Danh sách lịch hẹn</h2>
        {loading ? (
          <p className="text-slate-900">Đang tải…</p>
        ) : filtered.length === 0 ? (
          <p className="text-slate-700">Chưa có lịch hẹn.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-rose-50 text-slate-900 text-center font-bold">
                  <th className="p-2">Khách hàng</th>
                  <th className="p-2">SĐT</th>
                  <th className="p-2">Email</th>
                  <th className="p-2">Dịch vụ</th>
                  <th className="p-2">Thời gian</th>
                  <th className="p-2">Trạng thái</th>
                  <th className="p-2">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className="border-t">
                    <td className="p-2 font-semibold text-slate-900">
                      <button
                        className="underline decoration-rose-400 underline-offset-2 hover:text-rose-600"
                        onClick={() => {
                          setCurrent(a);
                          setDetailOpen(true);
                        }}
                        title="Xem chi tiết"
                      >
                        {a.customerName || "—"}
                      </button>
                    </td>
                    <td className="p-2 text-slate-900">{a.customerPhone || "—"}</td>
                    <td className="p-2 text-slate-900">{a.customerEmail || "—"}</td>
                    <td className="p-2 text-slate-900">{a.service || "—"}</td>
                    <td className="p-2 text-slate-900">{formatDateTime(a.dateTime)}</td>
                    <td className="p-2 text-center">
                      <span className={`inline-flex px-2.5 py-1 rounded-full font-bold ${pillClass(a.status)}`}>
                        {STATUS_OPTS.find((s) => s.value === a.status)?.label || "—"}
                      </span>
                    </td>
                    <td className="p-2">
                      <div className="flex gap-2 justify-center">
                        <button
                          onClick={() => {
                            setCurrent(a);
                            setDetailOpen(true);
                          }}
                          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200"
                          title="Xem"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setCurrent(a);
                            setEditOpen(true);
                          }}
                          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200"
                          title="Sửa"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => sendEmail(a)}
                          className="p-2 rounded-lg border border-rose-300 hover:bg-rose-50"
                          title="Gửi email"
                        >
                          <SendHorizonal className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => markDone(a)}
                          className="p-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-700"
                          title="Hoàn tất"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => cancelAppt(a)}
                          className="p-2 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-700"
                          title="Huỷ"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => removeAppt(a.id)}
                          className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700"
                          title="Xoá"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <DetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        appt={current}
        onSendEmail={sendEmail}
        onMarkDone={markDone}
        onCancel={cancelAppt}
      />
      <EditModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        appt={current}
        onSaved={(u) => setList((s) => s.map((x) => (x.id === u.id ? u : x)))}
      />
    </div>
  );
}