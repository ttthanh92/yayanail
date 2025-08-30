"use client";
import { buildBdayParams } from "@/lib/birthday";
import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  doc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  getDoc,
  addDoc,
} from "firebase/firestore";
import {
  Cake,
  Search,
  PlusCircle,
  Trash2,
  Edit,
  X,
  MapPin,
  Mail,
  SendHorizonal,
  MailCheck,
  MailX,
} from "lucide-react";
import emailjs from "@emailjs/browser";

/* ============================== Helpers ============================== */

function formatDate(v) {
  if (!v) return "—";
  try {
    if (/^\d{4}-\d{2}-\d{2}/.test(v)) {
      const [y, m, d] = v.split("-").map(Number);
      return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
    }
    if (/^\d{2}\/\d{2}\/\d{4}/.test(v)) return v;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "—";
    return `${String(d.getDate()).padStart(2, "0")}/${String(
      d.getMonth() + 1
    ).padStart(2, "0")}/${d.getFullYear()}`;
  } catch {
    return "—";
  }
}

function daysUntilBirthday0to3(value) {
  if (!value) return null;
  let d;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, day] = value.split("-").map(Number);
    d = new Date(y, m - 1, day);
  } else {
    const t = new Date(value);
    if (Number.isNaN(t.getTime())) return null;
    d = t;
  }
  const today = new Date();
  const birthThisYear = new Date(today.getFullYear(), d.getMonth(), d.getDate());
  if (birthThisYear < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
    birthThisYear.setFullYear(today.getFullYear() + 1);
  }
  const diff = (birthThisYear - today) / (1000 * 60 * 60 * 24);
  if (diff >= 0 && diff <= 3) return Math.floor(diff);
  return null;
}
const isBirthdaySoon = (v) => daysUntilBirthday0to3(v) !== null;

/* ====================== Modal SỬA THÔNG TIN KHÁCH ===================== */

function EditCustomerModal({ open, onClose, customer, onSaved }) {
  const [form, setForm] = useState({ name: "", email: "", birthday: "", address: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !customer) return;
    setForm({
      name: customer.name || "",
      email: customer.email || "",
      birthday: customer.birthday || "",
      address: customer.address || "",
    });
  }, [open, customer]);

  const save = async () => {
    if (!customer?.id) return;
    try {
      setSaving(true);
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        birthday: form.birthday.trim(),
        address: form.address.trim(),
      };
      await updateDoc(doc(db, "customers", customer.id), payload);
      onSaved?.({ ...customer, ...payload });
      alert("Đã cập nhật thông tin khách hàng.");
      onClose?.();
    } catch (e) {
      console.warn(e);
      alert("Lỗi cập nhật.");
    } finally {
      setSaving(false);
    }
  };

  if (!open || !customer) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-x-0 top-16 mx-auto w-[95vw] max-w-xl bg-white rounded-2xl shadow-2xl border border-rose-100 overflow-hidden">
        <div className="p-4 border-b bg-gradient-to-r from-rose-50 to-pink-50 flex items-center justify-between">
          <div className="font-bold text-slate-900">Sửa khách hàng</div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-rose-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="text-sm text-slate-600">
            <b>Mã KH (SĐT):</b> <span className="text-slate-900">{customer.id}</span> (không cho phép sửa)
          </div>
          <div className="grid gap-3">
            <input
              className="border rounded-lg px-3 h-11 text-slate-900"
              placeholder="Họ tên"
              value={form.name}
              onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
            />
            <input
              className="border rounded-lg px-3 h-11 text-slate-900"
              placeholder="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
            />
            <input
              type="date"
              className="border rounded-lg px-3 h-11 text-slate-900"
              value={form.birthday}
              onChange={(e) => setForm((s) => ({ ...s, birthday: e.target.value }))}
            />
            <input
              className="border rounded-lg px-3 h-11 text-slate-900"
              placeholder="Địa chỉ"
              value={form.address}
              onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button onClick={onClose} className="px-4 h-11 rounded-lg border hover:bg-slate-50">
              Hủy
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

/* ============================== Modal XEM ============================== */

function CustomerModal({ open, onClose, customer, onSendBdayEmail }) {
  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [appts, setAppts] = useState([]);
  const [note, setNote] = useState(customer?.note || "");
  const [savingNote, setSavingNote] = useState(false);
  const [granting, setGranting] = useState(false);
  const soonDays = daysUntilBirthday0to3(customer?.birthday);

  useEffect(() => {
    if (!open || !customer) return;

    (async () => {
      try {
        const col = collection(db, "orders");
        let got = [];
        if (customer?.uid) {
          const snap = await getDocs(
            query(col, where("customerUid", "==", customer.uid), orderBy("createdAt", "desc"), limit(20))
          );
          got = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        }
        if ((!got || got.length === 0) && customer?.phone) {
          const snap = await getDocs(
            query(
              col,
              where("customerInfo.phone", "==", customer.phone),
              orderBy("createdAt", "desc"),
              limit(20)
            )
          );
          got = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        }
        setOrders(got);
      } catch (e) {
        console.warn("load orders err:", e);
      }
    })();

    (async () => {
      try {
        const col = collection(db, "appointments");
        let snap;
        if (customer?.phone) {
          snap = await getDocs(
            query(col, where("phone", "==", customer.phone), orderBy("createdAt", "desc"), limit(20))
          );
        } else if (customer?.uid) {
          snap = await getDocs(
            query(col, where("customerUid", "==", customer.uid), orderBy("createdAt", "desc"), limit(20))
          );
        }
        setAppts((snap?.docs || []).map((d) => ({ id: d.id, ...d.data() })));
      } catch (e) {
        console.warn("load appts err:", e);
      }
    })();

    setNote(customer?.note || "");
    setTab("orders");
  }, [open, customer]);

  const totals = useMemo(() => {
    let totalOrders = orders.length;
    let total = 0;
    orders.forEach((o) => (total += Number(o?.total || 0)));
    return { totalOrders, total };
  }, [orders]);

  const saveNote = async () => {
    if (!customer?.id) return;
    try {
      setSavingNote(true);
      await updateDoc(doc(db, "customers", customer.id), { note });
      alert("Đã lưu ghi chú.");
    } catch (e) {
      alert("Lỗi lưu ghi chú.");
      console.warn(e);
    } finally {
      setSavingNote(false);
    }
  };

  const grantVoucher = async () => {
    if (!customer?.id) return;
    try {
      setGranting(true);
      await addDoc(collection(db, "customers", customer.id, "coupons"), {
        code: `YAYA-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        type: "percent",
        value: 10,
        createdAt: new Date(),
        note: "Voucher 10% cho khách thân thiết",
      });
      alert("Đã cấp voucher 10%!");
    } catch (e) {
      alert("Lỗi cấp voucher.");
      console.warn(e);
    } finally {
      setGranting(false);
    }
  };

  if (!open || !customer) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-x-0 top-10 mx-auto w-[95vw] max-w-4xl bg-white rounded-2xl shadow-2xl border border-rose-100 overflow-hidden">
        <div className="p-4 border-b border-rose-100 bg-gradient-to-r from-rose-50 to-pink-50 flex items-center justify-between">
          <div>
            <div className="text-xl font-bold text-slate-900">
              Khách: {customer?.name || "—"}{" "}
              {soonDays !== null && (
                <span className="inline-flex items-center text-rose-600 ml-2">
                  <Cake className="w-4 h-4 mr-1" />
                  Sắp sinh nhật (còn {soonDays} ngày) 🎁
                </span>
              )}
            </div>
            <div className="text-sm text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
              <span>
                SĐT: <b className="text-slate-800">{customer?.phone || "—"}</b>
              </span>
              <span className="flex items-center gap-1">
                <Mail className="w-3 h-3" />
                <b className="text-slate-800">{customer?.email || "—"}</b>
              </span>
              <span>
                Sinh nhật: <b className="text-slate-800">{formatDate(customer?.birthday)}</b>
              </span>
              {customer?.address && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <b className="text-slate-800">{customer.address}</b>
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={!customer?.email}
              onClick={() => onSendBdayEmail?.(customer)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-slate-800 disabled:opacity-50"
              title="Gửi email chúc mừng SN"
            >
              <SendHorizonal className="w-4 h-4" /> Gửi email SN
            </button>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-rose-100">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 pt-3">
          <div className="flex gap-2">
            {[
              { k: "orders", label: "Lịch sử mua" },
              { k: "appts", label: "Lịch hẹn" },
              { k: "notes", label: "Ghi chú" },
              { k: "promo", label: "Ưu đãi" },
            ].map((t) => (
              <button
                key={t.k}
                onClick={() => setTab(t.k)}
                className={
                  tab === t.k
                    ? "px-3 py-2 rounded-full text-sm bg-rose-600 text-white"
                    : "px-3 py-2 rounded-full text-sm border border-rose-200 hover:bg-rose-50"
                }
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          {tab === "orders" && (
            <div>
              <div className="text-sm text-slate-600 mb-3">
                Tổng đơn: <b className="text-slate-900">{totals.totalOrders}</b> • Tổng chi:{" "}
                <b className="text-slate-900">{totals.total.toLocaleString()}đ</b>
              </div>
              {orders.length === 0 ? (
                <div className="text-slate-500">Chưa có đơn hàng.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-slate-500">
                        <th className="py-2 pr-4">Mã HĐ</th>
                        <th className="py-2 pr-4">Tổng tiền</th>
                        <th className="py-2 pr-4">PTTT</th>
                        <th className="py-2 pr-4">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id} className="border-t">
                          <td className="py-2 pr-4">{o.invoiceId || o.id}</td>
                          <td className="py-2 pr-4">{(o.total || 0).toLocaleString()}đ</td>
                          <td className="py-2 pr-4">{o?.method?.toUpperCase?.() || "—"}</td>
                          <td className="py-2 pr-4">{o?.status || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === "appts" && (
            <div>
              {appts.length === 0 ? (
                <div className="text-slate-500">Chưa có lịch hẹn.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-slate-500">
                        <th className="py-2 pr-4">Thời gian</th>
                        <th className="py-2 pr-4">Ghi chú</th>
                        <th className="py-2 pr-4">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appts.map((a) => (
                        <tr key={a.id} className="border-t">
                          <td className="py-2 pr-4">{a.dateTime || "—"}</td>
                          <td className="py-2 pr-4">{a.note || "—"}</td>
                          <td className="py-2 pr-4">{a.status || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === "notes" && (
            <div className="space-y-3">
              <textarea
                className="w-full border rounded-xl px-3 py-2 min-h-[140px] text-slate-800"
                placeholder="Ghi chú nội bộ về khách hàng (thói quen, sở thích, màu ưa thích, size tip, ...)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <button
                onClick={saveNote}
                disabled={savingNote}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white disabled:opacity-60"
              >
                {savingNote ? "Đang lưu..." : "Lưu ghi chú"}
              </button>
            </div>
          )}

          {tab === "promo" && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border bg-rose-50">
                  <div className="text-sm text-slate-600">Tên</div>
                  <div className="text-2xl font-bold text-slate-900">{customer?.name || "—"}</div>
                </div>
                <div className="p-4 rounded-xl border bg-rose-50">
                  <div className="text-sm text-slate-600">Ngày sinh</div>
                  <div className="text-2xl font-bold text-slate-900">{formatDate(customer?.birthday)}</div>
                </div>
                <div className="p-4 rounded-xl border bg-rose-50">
                  <div className="text-sm text-slate-600">Sắp sinh nhật</div>
                  <div className="text-2xl font-bold text-slate-900">
                    {soonDays === null ? "—" : `Còn ${soonDays} ngày`}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={grantVoucher}
                  disabled={granting}
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white disabled:opacity-60"
                >
                  {granting ? "Đang cấp..." : "Cấp voucher 10%"}
                </button>
                <button
                  disabled={!customer?.email}
                  onClick={() => onSendBdayEmail?.(customer)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-slate-800 disabled:opacity-50"
                >
                  <SendHorizonal className="w-4 h-4" /> Gửi email chúc mừng SN
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================== Page =============================== */

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [newCustomer, setNewCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    birthday: "",
    address: "",
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [current, setCurrent] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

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
    (async () => {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, "customers"));
        setCustomers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const addCustomer = async () => {
    const name = newCustomer.name.trim();
    const phone = newCustomer.phone.trim();
    const email = newCustomer.email.trim();
    const birthday = newCustomer.birthday.trim();
    const address = newCustomer.address.trim();

    if (!name || !phone) {
      alert("Vui lòng nhập Tên và Số điện thoại!");
      return;
    }

    try {
      const ref = doc(db, "customers", phone);
      const exists = await getDoc(ref);
      if (exists.exists()) {
        alert("Số điện thoại này đã tồn tại (mã khách trùng).");
        return;
      }

      await setDoc(ref, { name, phone, email, birthday, address, createdAt: new Date() });
      setCustomers((prev) => [...prev, { id: phone, name, phone, email, birthday, address }]);
      setNewCustomer({ name: "", phone: "", email: "", birthday: "", address: "" });
      alert("Đã thêm khách hàng.");
    } catch (e) {
      console.warn(e);
      alert("Lỗi thêm khách hàng.");
    }
  };

  const removeCustomer = async (id) => {
    if (!confirm("Bạn có chắc muốn xóa khách hàng này?")) return;
    try {
      await deleteDoc(doc(db, "customers", id));
      setCustomers((s) => s.filter((c) => c.id !== id));
    } catch (e) {
      alert("Lỗi xóa khách.");
      console.warn(e);
    }
  };

  // Gửi email (chặn trùng trong năm)
  // Gửi email (chặn trùng trong năm)
const sendBirthdayEmail = async (c) => {
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID_BDAY;
  const publicKey  = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) {
    alert("Thiếu cấu hình EmailJS (.env.local).");
    return;
  }
  if (!c?.email) {
    alert("Khách hàng chưa có email.");
    return;
  }

  const year  = new Date().getFullYear();
  const logId = `${c.id}_${year}`;
  const logRef = doc(db, "bday_email_log", logId);

  // chặn gửi trùng trong năm
  const existing = await getDoc(logRef);
  if (existing.exists()) {
    alert("Khách này đã được gửi email sinh nhật trong năm nay.");
    return;
  }

  // tham số template: coupon BDAYddMM-4 số cuối, valid_from/to = dob -3/+3, hotline mặc định 0944672870
  const params = buildBdayParams(c, {
    discountPercent: 10,
    hotline: "0944672870",
  });

  try {
    await emailjs.send(serviceId, templateId, params);

    // ghi log + cập nhật cờ năm
    await Promise.all([
      setDoc(logRef, { customerId: c.id, year, sentAt: new Date(), email: c.email }),
      updateDoc(doc(db, "customers", c.id), { lastBdayEmailYear: year }),
    ]);
    setCustomers((list) =>
      list.map((x) => (x.id === c.id ? { ...x, lastBdayEmailYear: year } : x))
    );

    alert(`Đã gửi email chúc mừng sinh nhật tới ${c.email}`);
  } catch (e) {
    console.warn(e);
    alert("Gửi email thất bại.");
  }
};

const sendAllUpcomingBirthdays = async () => {
  const year = new Date().getFullYear();
  const list = customers.filter(
    (c) => c.email && isBirthdaySoon(c.birthday) && c.lastBdayEmailYear !== year
  );

  if (list.length === 0) {
    alert("Không có khách đủ điều kiện (có email, sắp sinh nhật và chưa gửi năm nay).");
    return;
  }
  if (!confirm(`Gửi email sinh nhật cho ${list.length} khách?`)) return;

  let ok = 0, fail = 0;
  for (const c of list) {
    try {
      await sendBirthdayEmail(c);
      ok++;
    } catch {
      fail++;
    }
  }
  alert(`Đã gửi xong. Thành công: ${ok}, Lỗi: ${fail}.`);
};

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      (c.name || "").toLowerCase().includes(q) ||
      (c.phone || "").includes(search) ||
      (c.email || "").toLowerCase().includes(q)
    );
  });

  const soonCount = customers.filter(
    (c) => isBirthdaySoon(c.birthday) && c.email && c.lastBdayEmailYear !== new Date().getFullYear()
  ).length;

  const handleSavedCustomer = (updated) => {
    setCustomers((list) => list.map((x) => (x.id === updated.id ? updated : x)));
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-rose-600 to-fuchsia-600 bg-clip-text text-transparent flex items-center gap-2">
          <span>🔔</span> Khách hàng
        </h1>
        <button
          onClick={sendAllUpcomingBirthdays}
          className="inline-flex items-center gap-2 px-4 h-11 rounded-lg border border-rose-200 hover:bg-rose-50 text-slate-800"
          title="Gửi email cho tất cả khách sắp sinh nhật trong 3 ngày"
        >
          <SendHorizonal className="w-4 h-4" />
          Gửi email sinh nhật ( {soonCount} )
        </button>
      </div>

      {/* Tìm kiếm */}
      <div className="flex gap-3 items-center mb-6">
        <div className="flex items-center gap-2 bg-white rounded-lg px-3 h-11 border border-slate-200 w-full sm:w-[420px]">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            placeholder="Tìm theo tên, SĐT hoặc email…"
            className="flex-1 outline-none text-sm text-slate-800 placeholder:text-slate-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Form thêm khách hàng – hàng 1 (4 ô), hàng 2: Địa chỉ + Lưu (cùng hàng) */}
      <div className="bg-white border border-rose-100 rounded-xl p-4 mb-8 shadow-sm">
        <h2 className="font-semibold text-lg mb-3 flex items-center gap-2 text-slate-900">
          <PlusCircle className="w-5 h-5 text-rose-500" /> Thêm khách hàng mới
        </h2>

        <div className="grid sm:grid-cols-12 gap-3">
          {/* Hàng 1 */}
          <input
            className="border rounded-lg px-3 h-11 text-slate-800 placeholder:text-slate-500 sm:col-span-3"
            placeholder="Tên khách hàng"
            value={newCustomer.name}
            onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
          />
          <input
            className="border rounded-lg px-3 h-11 text-slate-800 placeholder:text-slate-500 sm:col-span-3"
            placeholder="SĐT (mã KH)"
            value={newCustomer.phone}
            onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
          />
          <input
            className="border rounded-lg px-3 h-11 text-slate-800 placeholder:text-slate-500 sm:col-span-3"
            placeholder="Email"
            type="email"
            value={newCustomer.email}
            onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
          />
          <input
            type="date"
            className="border rounded-lg px-3 h-11 text-slate-800 placeholder:text-slate-500 sm:col-span-3"
            value={newCustomer.birthday}
            onChange={(e) => setNewCustomer({ ...newCustomer, birthday: e.target.value })}
          />

          {/* Hàng 2: Địa chỉ + Lưu (cùng hàng) */}
          <input
            className="border rounded-lg px-3 h-11 text-slate-800 placeholder:text-slate-500 sm:col-span-9"
            placeholder="Địa chỉ"
            value={newCustomer.address}
            onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
          />
          <button
            onClick={addCustomer}
            className="sm:col-span-3 h-11 px-4 bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white rounded-lg hover:opacity-90 whitespace-nowrap"
          >
            ➕ Lưu khách hàng
          </button>
        </div>
      </div>

      {/* Bảng khách hàng */}
      <div className="bg-white border border-rose-100 rounded-xl p-4 shadow-sm">
        <h2 className="font-bold text-xl mb-4 text-slate-900 flex items-center gap-2">
          <span>🗂️</span> Danh sách khách hàng
        </h2>
        {loading ? (
          <p>Đang tải...</p>
        ) : filtered.length === 0 ? (
          <p className="text-slate-600">Không có khách hàng nào.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-rose-50 text-slate-800 text-center">
                  <th className="p-2">Họ tên</th>
                  <th className="p-2">SĐT (Mã KH)</th>
                  <th className="p-2">Email</th>
                  <th className="p-2">Sinh nhật</th>
                  <th className="p-2">Địa chỉ</th>
                  <th className="p-2">Ngày tạo</th>
                  <th className="p-2">Trạng thái</th>
                  <th className="p-2">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const soon = daysUntilBirthday0to3(c.birthday);
                  const canEmail = !!c.email && soon !== null;
                  const sentThisYear = c?.lastBdayEmailYear === new Date().getFullYear();
                  return (
                    <tr key={c.id} className="border-t">
                      <td className="p-2 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <button
                            className="underline decoration-rose-300 underline-offset-2 hover:text-rose-600"
                            onClick={() => {
                              setCurrent(c);
                              setModalOpen(true);
                            }}
                            title="Xem chi tiết"
                          >
                            {c.name || "—"}
                          </button>
                          {soon !== null && (
                            <span className="text-rose-500" title={`Sắp sinh nhật (còn ${soon} ngày)!`}>
                              🎁
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-2 text-slate-800">{c.phone || c.id || "—"}</td>
                      <td className="p-2 text-slate-800">{c.email || "—"}</td>
                      <td className="p-2 text-slate-800">{formatDate(c.birthday)}</td>
                      <td className="p-2 text-slate-800">{c.address || "—"}</td>
                      <td className="p-2 text-slate-800">
                        {c?.createdAt?.toDate
                          ? formatDate(c.createdAt.toDate())
                          : c?.createdAt
                          ? formatDate(c.createdAt)
                          : "—"}
                      </td>

                      {/* ICON-ONLY STATUS */}
                      <td className="p-2 text-center">
                        {sentThisYear ? (
                          <MailCheck className="mx-auto w-5 h-5 text-green-600" title="Đã gửi email SN năm nay" />
                        ) : (
                          <MailX className="mx-auto w-5 h-5 text-slate-400" title="Chưa gửi email SN năm nay" />
                        )}
                      </td>

                      <td className="p-2">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => removeCustomer(c.id)}
                            className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-600"
                            title="Xóa khách"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditTarget(c);
                              setEditOpen(true);
                            }}
                            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                            title="Sửa thông tin khách hàng"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            disabled={!canEmail}
                            onClick={() => sendBirthdayEmail(c)}
                            className="p-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-slate-800 disabled:opacity-50"
                            title={
                              canEmail
                                ? "Gửi email chúc mừng SN"
                                : "Chỉ gửi khi có email và SN trong 3 ngày tới"
                            }
                          >
                            <SendHorizonal className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <CustomerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        customer={current}
        onSendBdayEmail={sendBirthdayEmail}
      />
      <EditCustomerModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        customer={editTarget}
        onSaved={(u) => {
          setCustomers((list) => list.map((x) => (x.id === u.id ? u : x)));
        }}
      />
    </div>
  );
}