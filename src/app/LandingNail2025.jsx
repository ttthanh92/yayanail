"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Lottie from "lottie-react";
import { useRouter } from "next/navigation";
import {
  ShoppingCart, Heart, UserRound, X, Calendar, Mail, Phone,
  MapPin, Eye, EyeOff
} from "lucide-react";

import helloAnim from "../../public/hello.json";
import registerAnim from "../../public/register.json";
import calendarAnim from "../../public/calendar.json";
import cartAnim from "../../public/cart.json";

import { auth, db } from "../lib/firebase";
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword,
  onAuthStateChanged, signOut, sendPasswordResetEmail, updateProfile,
} from "firebase/auth";
import {
  doc, setDoc, getDoc, serverTimestamp, runTransaction,
} from "firebase/firestore";
import { parseDobVN } from "../lib/date";

/* --------------------------------- Helpers -------------------------------- */
const overlay = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };
const pop = {
  initial: { scale: 0.97, opacity: 0, y: 10 },
  animate: { scale: 1, opacity: 1, y: 0 },
  exit: { scale: 0.98, opacity: 0, y: 10 },
  transition: { type: "spring", stiffness: 260, damping: 24 },
};

/* --------------------------------- Pieces --------------------------------- */
function Divider({ className = "" }) {
  return <div className={`h-px bg-rose-100 ${className}`} />;
}

function CardPlaceholder({ cta, onAction }) {
  return (
    <div className="group card overflow-hidden hover:shadow-md transition">
      <div className="aspect-[4/3] bg-gradient-to-br from-rose-50 to-pink-50" />
      <div className="p-3">
        <div className="h-4 w-4/5 bg-rose-100 rounded mb-2" />
        <div className="h-3 w-2/3 bg-rose-50 rounded mb-3" />
        <div className="flex items-center justify-between">
          <div className="h-4 w-20 bg-rose-100 rounded" />
          <button onClick={onAction} className="text-xs font-medium px-3 py-1.5 rounded-full btn-primary active:scale-[.98]">
            {cta}
          </button>
        </div>
      </div>
    </div>
  );
}

function Pagination({ page, totalPages, onChange, className = "" }) {
  if (totalPages <= 1) return null;
  const base = [];
  const windowSize = 1;
  for (let p = 1; p <= totalPages; p++) {
    const isEdge = p === 1 || p === totalPages;
    const near = Math.abs(p - page) <= windowSize;
    if (isEdge || near) base.push(p);
  }
  const list = [];
  for (let i = 0; i < base.length; i++) {
    list.push(base[i]);
    if (i < base.length - 1 && base[i + 1] - base[i] > 1) list.push("…");
  }
  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <button onClick={() => onChange(page - 1)} disabled={page <= 1}
        className="px-3 py-1.5 rounded-full border border-rose-100 bg-white text-sm disabled:opacity-50">
        ← Trước
      </button>
      {list.map((it, i) =>
        it === "…" ? (
          <span key={`d-${i}`} className="px-2 text-slate-400 select-none">…</span>
        ) : (
          <button key={it} onClick={() => onChange(it)}
            className={it === page
              ? "px-3 py-1.5 rounded-full btn-primary text-sm"
              : "px-3 py-1.5 rounded-full border border-rose-100 bg-white text-sm hover:bg-rose-50"}>
            {it}
          </button>
        )
      )}
      <button onClick={() => onChange(page + 1)} disabled={page >= totalPages}
        className="px-3 py-1.5 rounded-full border border-rose-100 bg-white text-sm disabled:opacity-50">
        Sau →
      </button>
    </div>
  );
}

function HomeSection({
  title, subtitle, actionHref, actionLabel,
  placeholderCount = 32, perPage = 8, cardCta = "Xem", onCardAction,
}) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [placeholderCount, perPage]);
  const totalPages = Math.max(1, Math.ceil(placeholderCount / perPage));
  const start = (page - 1) * perPage;
  const items = Array.from({ length: placeholderCount }).slice(start, start + perPage);
  return (
    <section>
      <div className="text-center mb-6">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h2>
        <div className="mt-1 text-slate-700">{subtitle}</div>
        <div className="mt-3 flex justify-center">
          <a href={actionHref} className="inline-flex items-center rounded-full border border-rose-100 bg-white px-4 py-2 text-sm hover:shadow-sm">
            {actionLabel}
          </a>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {items.map((_, i) => <CardPlaceholder key={`${page}-${i}`} cta={cardCta} onAction={onCardAction} />)}
      </div>
      <Pagination className="mt-6" page={page} totalPages={totalPages} onChange={setPage} />
    </section>
  );
}

/* --------------------------------- Modals ---------------------------------- */
// Auth (Login / Signup / Forgot)
function AuthModal({ open, onClose, onLoggedIn }) {
  const [tab, setTab] = useState("login"); // login | signup | forgot
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const router = useRouter();

  // login
  const [lemail, setLEmail] = useState("");
  const [lpass, setLPass] = useState("");

  // signup
  const [name, setName] = useState("");
  const [dobStr, setDobStr] = useState("");
  const [phone, setPhone] = useState("");
  const [semail, setSEmail] = useState("");
  const [spass, setSPass] = useState("");
  const [addr, setAddr] = useState("");

  // forgot
  const [femail, setFEmail] = useState("");

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => (document.body.style.overflow = prev);
  }, [open]);

  const handleLogin = async () => {
    try {
      const r = await signInWithEmailAndPassword(auth, lemail, lpass);
      const snap = await getDoc(doc(db, "customers", r.user.uid));
      const data = snap.exists() ? snap.data() : {};
      const displayName = data?.fullName || r.user.displayName || "Khách";

      alert(`Xin chào, ${displayName}!`);

      // Nếu role = admin => chuyển dashboard
      if (data?.role === "admin") {
        onClose();
        router.push("/dashboard");
      } else {
        onClose();
        onLoggedIn?.(r.user);
      }
    } catch (e) {
      alert(`Đăng nhập lỗi: ${e.message}`);
    }
  };

  const handleSignup = async () => {
    try {
      setLoading(true);
      const dob = parseDobVN(dobStr);
      if (!dob) return alert("Ngày sinh không hợp lệ (dd/mm/yyyy).");
      const r = await createUserWithEmailAndPassword(auth, semail.trim(), spass);
      await updateProfile(r.user, { displayName: name.trim() });
      await setDoc(doc(db, "customers", r.user.uid), {
        fullName: name.trim(),
        phone: phone.trim(),
        address: addr.trim(),
        dob: dobStr.trim(),
        createdAt: serverTimestamp(),
      });
      alert("Chúc mừng bạn đã đăng ký thành công !");
      setTimeout(() => setTab("login"), 600);
    } catch (e) {
      alert(`Đăng ký lỗi: ${e?.message || e}`);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    try {
      setLoading(true);
      await sendPasswordResetEmail(auth, femail.trim());
      alert("Đã gửi mail. Vui lòng kiểm tra hộp thư để lấy lại mật khẩu.");
      setTab("login");
    } catch {
      alert("Email này chưa đăng ký. Chuyển qua form đăng ký.");
      setTab("signup");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center" {...overlay}>
          <div className="absolute inset-0 bg-black/45" onClick={onClose} />
          <motion.div className="relative w-[96vw] max-w-5xl" {...pop}>
            <div className="relative rounded-[20px] shadow-2xl overflow-hidden ring-1 ring-rose-100 bg-white max-h-[90vh]">
              <div className="grid md:grid-cols-2">
                {/* Left visual */}
                <div className="bg-gradient-to-b from-rose-50 to-pink-50 p-10 flex flex-col items-center justify-center">
                  <div className="w-48 h-48 rounded-full bg-white/80 shadow flex items-center justify-center overflow-hidden">
                    <Lottie animationData={tab === "login" ? helloAnim : registerAnim} loop style={{ width: 170, height: 170 }} />
                  </div>
                  <h3 className="mt-6 text-lg font-semibold text-slate-900">WELCOME TO YAYA NAIL</h3>
                  <p className="text-center text-slate-700 mt-2 px-3">
                    Đăng nhập/Đăng ký để xem lịch sử & đặt hẹn nhanh hơn.
                  </p>
                </div>

                {/* Right form */}
                <div className="p-6 md:p-8">
                  <div className="flex gap-2 mb-6">
                    <button onClick={() => setTab("login")}
                      className={`px-4 py-2 rounded-full text-sm border ${tab === "login" ? "btn-primary text-white" : "border-rose-100 bg-white hover:bg-rose-50"}`}>
                      Đăng nhập
                    </button>
                    <button onClick={() => setTab("signup")}
                      className={`px-4 py-2 rounded-full text-sm border ${tab === "signup" ? "btn-primary text-white" : "border-rose-100 bg-white hover:bg-rose-50"}`}>
                      Đăng ký
                    </button>
                    <button onClick={() => setTab("forgot")}
                      className="ml-auto text-sm underline text-slate-500 hover:text-slate-700">
                      Quên mật khẩu?
                    </button>
                  </div>

                  {tab === "login" && (
                    <div className="space-y-4">
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                        <input value={lemail} onChange={(e) => setLEmail(e.target.value)}
                          placeholder="Email"
                          className="w-full rounded-xl border border-rose-100 pl-9 pr-3 py-2.5 outline-none focus:ring-2 focus:ring-rose-200"
                          type="email" />
                      </div>
                      <div className="relative">
                        {showPass ? (
                          <EyeOff
                            className="w-4 h-4 absolute right-3 top-3 text-slate-400 cursor-pointer"
                            onClick={() => setShowPass(false)}
                            title="Ẩn mật khẩu"
                          />
                        ) : (
                          <Eye
                            className="w-4 h-4 absolute right-3 top-3 text-slate-400 cursor-pointer"
                            onClick={() => setShowPass(true)}
                            title="Hiện mật khẩu"
                          />
                        )}
                        <input value={lpass} onChange={(e) => setLPass(e.target.value)}
                          placeholder="Mật khẩu"
                          className="w-full rounded-xl border border-rose-100 pr-9 pl-3 py-2.5 outline-none focus:ring-2 focus:ring-rose-200"
                          type={showPass ? "text" : "password"} />
                      </div>
                      <div className="flex gap-3">
                        <button onClick={onClose} className="flex-1 rounded-xl border border-rose-100 py-2.5">Huỷ</button>
                        <button onClick={handleLogin} disabled={loading} className="flex-1 btn-primary rounded-xl py-2.5">
                          {loading ? "Đang xử lý..." : "Log in"}
                        </button>
                      </div>
                    </div>
                  )}

                  {tab === "signup" && (
                    <div className="grid gap-3">
                      <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Họ và tên"
                        value={name} onChange={(e) => setName(e.target.value)} />
                      <div className="relative">
                        <Calendar className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                        <input className="w-full rounded-xl border border-rose-100 pl-9 pr-3 py-2.5"
                          placeholder="Ngày sinh (dd/mm/yyyy)" value={dobStr} onChange={(e) => setDobStr(e.target.value)} />
                      </div>
                      <div className="relative">
                        <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                        <input className="w-full rounded-xl border border-rose-100 pl-9 pr-3 py-2.5"
                          placeholder="Số điện thoại (mã KH)" value={phone} onChange={(e) => setPhone(e.target.value)} />
                      </div>
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                        <input className="w-full rounded-xl border border-rose-100 pl-9 pr-3 py-2.5"
                          placeholder="Email (dùng để đăng nhập)" type="email"
                          value={semail} onChange={(e) => setSEmail(e.target.value)} />
                      </div>
                      <div className="relative">
                        {showPass ? (
                          <EyeOff
                            className="w-4 h-4 absolute right-3 top-3 text-slate-400 cursor-pointer"
                            onClick={() => setShowPass(false)}
                          />
                        ) : (
                          <Eye
                            className="w-4 h-4 absolute right-3 top-3 text-slate-400 cursor-pointer"
                            onClick={() => setShowPass(true)}
                          />
                        )}
                        <input className="w-full rounded-xl border border-rose-100 pr-9 pl-3 py-2.5"
                          placeholder="Mật khẩu" type={showPass ? "text" : "password"}
                          value={spass} onChange={(e) => setSPass(e.target.value)} />
                      </div>
                      <div className="relative">
                        <MapPin className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                        <input className="w-full rounded-xl border border-rose-100 pl-9 pr-3 py-2.5"
                          placeholder="Địa chỉ" value={addr} onChange={(e) => setAddr(e.target.value)} />
                      </div>
                      <div className="flex gap-3">
                        <button onClick={onClose} className="flex-1 rounded-xl border border-rose-100 py-2.5">Huỷ</button>
                        <button onClick={handleSignup} disabled={loading} className="flex-1 btn-primary rounded-xl py-2.5">
                          {loading ? "Đang xử lý..." : "Đăng ký"}
                        </button>
                      </div>
                    </div>
                  )}

                  {tab === "forgot" && (
                    <div className="space-y-4">
                      <div className="text-slate-700">
                        Nhập email để lấy lại mật khẩu. Nếu email chưa đăng ký, hệ thống sẽ chuyển bạn sang form đăng ký.
                      </div>
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                        <input value={femail} onChange={(e) => setFEmail(e.target.value)}
                          placeholder="Email đăng ký"
                          className="w-full rounded-xl border border-rose-100 pl-9 pr-3 py-2.5 outline-none focus:ring-2 focus:ring-rose-200"
                          type="email" />
                      </div>
                      <div className="flex gap-3">
                        <button onClick={onClose} className="flex-1 rounded-xl border border-rose-100 py-2.5">Huỷ</button>
                        <button onClick={handleForgot} disabled={loading} className="flex-1 btn-primary rounded-xl py-2.5">
                          {loading ? "Đang xử lý..." : "Gửi mail khôi phục"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button onClick={onClose} className="absolute right-3 top-3 z-10 p-2 rounded-lg hover:bg-rose-50">
                <X className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Đặt hẹn – form lớn + animation + Huỷ
function AppointmentModal({ open, onClose, prefill, userUid }) {
  const [name, setName] = useState(prefill?.fullName || "");
  const [phone, setPhone] = useState(prefill?.phone || "");
  const [date, setDate] = useState(""); // yyyy-mm-dd
  const [time, setTime] = useState(""); // HH:mm
  const [note, setNote] = useState("");

  useEffect(() => { setName(prefill?.fullName || ""); setPhone(prefill?.phone || ""); }, [prefill]);

  const saveAppointment = async () => {
    if (!name.trim() || !phone.trim() || !date.trim() || !time.trim()) {
      return alert("Vui lòng nhập đầy đủ Họ tên, SĐT, Ngày và Giờ hẹn.");
    }
    try {
      await setDoc(doc(db, "appointments", crypto?.randomUUID?.() || String(Date.now())), {
        customerUid: userUid || null,
        customerName: name.trim(),
        phone: phone.trim(),
        dateTime: `${date}T${time}`,
        note: note.trim(),
        createdAt: serverTimestamp(),
        status: "pending",
      });
      alert("Đặt hẹn thành công! Chúng tôi sẽ liên hệ xác nhận.");
      onClose();
    } catch (e) {
      alert(`Lỗi: ${e?.message || e}`);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center" {...overlay}>
          <div className="absolute inset-0 bg-black/45" onClick={onClose} />
          <motion.div className="relative w-[96vw] max-w-3xl" {...pop}>
            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-rose-100">
              <div className="grid md:grid-cols-2">
                <div className="p-6 md:p-8 flex flex-col items-center justify-center">
                  <div className="w-40 h-40 rounded-full bg-rose-50 flex items-center justify-center overflow-hidden">
                    <Lottie animationData={calendarAnim} loop style={{ width: 150, height: 150 }} />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">Đặt lịch hẹn</h3>
                </div>

                <div className="p-6 md:p-8">
                  <div className="grid gap-3">
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Họ tên"
                      value={name} onChange={(e) => setName(e.target.value)} />
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Số điện thoại"
                      value={phone} onChange={(e) => setPhone(e.target.value)} />
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" type="date"
                      value={date} onChange={(e) => setDate(e.target.value)} />
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" type="time" min="08:00" max="17:00"
                      value={time} onChange={(e) => setTime(e.target.value)} />
                    <textarea className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Yêu cầu (tuỳ chọn)"
                      rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
                    <div className="flex gap-3">
                      <button onClick={onClose} className="flex-1 rounded-xl border border-rose-100 py-2.5">Huỷ</button>
                      <button onClick={saveAppointment} className="flex-1 btn-primary rounded-xl py-2.5">Đặt hẹn</button>
                    </div>
                  </div>
                </div>
              </div>
              <button onClick={onClose} className="absolute right-2 top-2 text-slate-500 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Thanh toán – mở thẳng khi “Mua ngay”
function CheckoutModal({ open, onClose, cart, subTotal, userUid, updateQty, profile }) {
  const [info, setInfo] = useState({ name: "", email: "", phone: "", address: "" });
  const [method, setMethod] = useState("vietqr");
  const total = subTotal;

  useEffect(() => {
    if (!open) return;
    setInfo((s) => ({
      ...s,
      name: profile?.fullName || s.name,
      phone: profile?.phone || s.phone,
      address: profile?.address || s.address,
    }));
  }, [open, profile]);

  const todayKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const qrUrl = useMemo(() => {
    const bank = "970407"; // Techcombank
    const acc = "19070002035013";
    const name = encodeURIComponent("TRUONG THI THANH NHA");
    const amount = Math.max(0, total || 0);
    const msg = encodeURIComponent(`YAYA_HD_${todayKey}`);
    return `https://img.vietqr.io/image/${bank}-${acc}-compact.png?amount=${amount}&addInfo=${msg}&accountName=${name}`;
  }, [total, todayKey]);

  const placeOrder = async () => {
    if (!cart?.length) return alert("Giỏ hàng trống.");
    if (!info.name.trim() || !info.phone.trim() || !info.address.trim())
      return alert("Vui lòng điền Họ tên, SĐT và Địa chỉ.");

    try {
      const ref = doc(db, "counters", `invoice-${todayKey}`);
      let seqNo = 1;

      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) {
          tx.set(ref, { seq: 1 });
          seqNo = 1;
        } else {
          const cur = snap.data().seq || 0;
          tx.update(ref, { seq: cur + 1 });
          seqNo = cur + 1;
        }
      });

      const invoiceId = `HD${todayKey}-${String(seqNo).padStart(3, "0")}`;

      await setDoc(doc(db, "orders", crypto?.randomUUID?.() || String(Date.now())), {
        invoiceId,
        items: cart,
        total,
        customerUid: userUid || null,
        customerInfo: info,
        method,
        status: "unpaid",
        createdAt: serverTimestamp(),
      });

      alert("Bạn đã đặt hàng thành công! Đơn hàng sẽ gửi vào email của bạn.");
      onClose(true);
    } catch (e) {
      alert(`Lỗi: ${e?.message || e}`);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center" {...overlay}>
          <div className="absolute inset-0 bg-black/40" onClick={() => onClose(false)} />
          <motion.div className="relative w-[96vw] max-w-5xl" {...pop}>
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-rose-100 max-h-[90vh]">
              <div className="grid md:grid-cols-2 gap-0">
                {/* Left: Animation + Cart */}
                <div className="p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center overflow-hidden">
                      <Lottie animationData={cartAnim} loop style={{ width: 52, height: 52 }} />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">Thanh toán</h3>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Giỏ hàng của bạn</h4>
                    <div className="border rounded-xl overflow-hidden">
                      {cart.map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between px-3 py-2 border-b last:border-0">
                          <div className="text-sm text-slate-700">{it.name}</div>
                          <div className="flex items-center gap-2">
                            <button onClick={() => updateQty(idx, Math.max(1, (it.qty || 1) - 1))}
                              className="w-7 h-7 rounded border">-</button>
                            <span>{it.qty || 1}</span>
                            <button onClick={() => updateQty(idx, (it.qty || 1) + 1)} className="w-7 h-7 rounded border">+</button>
                            <div className="w-24 text-right">{(it.price || 0).toLocaleString()}đ</div>
                          </div>
                        </div>
                      ))}
                      <div className="px-3 py-2 text-right text-sm bg-rose-50">
                        Tổng tiền: <b>{(total || 0).toLocaleString()}đ</b>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Payment + Info */}
                <div className="p-6 md:p-8 bg-rose-50/40 border-l border-rose-100">
                  <h4 className="font-medium mb-2">Hình thức thanh toán</h4>
                  <div className="space-y-2 mb-4">
                    <label className="flex items-center gap-2">
                      <input type="radio" checked={method === "vietqr"} onChange={() => setMethod("vietqr")} /> Quét VietQR
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="radio" checked={method === "cod"} onChange={() => setMethod("cod")} /> Thanh toán khi nhận (COD)
                    </label>
                  </div>

                  {method === "vietqr" && (
                    <div className="mb-4 p-4 border rounded-xl bg-white">
                      <div className="text-sm font-medium text-slate-700 mb-3 text-center">Quét mã để thanh toán:</div>
                      <div className="flex justify-center">
                        <img src={qrUrl} alt="VietQR" className="w-64 h-auto rounded-lg bg-white shadow" />
                      </div>
                      <div className="text-xs text-slate-700 mt-3 text-center">
                        <span className="font-semibold">Techcombank</span> • STK: <b>19070002035013</b> • Chủ TK: <b>TRƯƠNG THỊ THANH NHÃ</b>
                      </div>
                    </div>
                  )}

                  <h4 className="font-medium mb-2">Thông tin giao hàng</h4>
                  <div className="grid gap-3">
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Họ tên"
                      value={info.name} onChange={(e) => setInfo((s) => ({ ...s, name: e.target.value }))} />
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Email (tuỳ chọn)" type="email"
                      value={info.email} onChange={(e) => setInfo((s) => ({ ...s, email: e.target.value }))} />
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Số điện thoại"
                      value={info.phone} onChange={(e) => setInfo((s) => ({ ...s, phone: e.target.value }))} />
                    <textarea rows={3} className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Địa chỉ"
                      value={info.address} onChange={(e) => setInfo((s) => ({ ...s, address: e.target.value }))} />
                  </div>

                  <div className="flex gap-3 mt-4">
                    <button onClick={() => onClose(false)} className="flex-1 rounded-xl border border-rose-200 py-2.5">Huỷ</button>
                    <button onClick={placeOrder} className="flex-1 btn-primary rounded-xl py-2.5">ĐẶT HÀNG</button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------ Footer stats ------------------------------- */
function StatsFooter() {
  const [online, setOnline] = useState(1);
  const [monthViews, setMonthViews] = useState(0);
  const [totalViews, setTotalViews] = useState(0);

  useEffect(() => {
    const KEY = "yaya_online_heartbeats";
    const ID = crypto?.randomUUID?.() || String(Math.random());
    const beat = () => {
      const now = Date.now();
      let map = {};
      try { map = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}
      map[ID] = now; localStorage.setItem(KEY, JSON.stringify(map));
    };
    const prune = () => {
      const now = Date.now();
      let map = {};
      try { map = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}
      Object.keys(map).forEach((k) => { if (now - map[k] > 20000) delete map[k]; });
      localStorage.setItem(KEY, JSON.stringify(map));
      setOnline(Object.keys(map).length || 1);
    };
    beat(); prune();
    const t = setInterval(() => { beat(); prune(); }, 10000);
    const onStorage = (e) => { if (e.key === KEY) prune(); };
    window.addEventListener("storage", onStorage);
    return () => { clearInterval(t); window.removeEventListener("storage", onStorage); };
  }, []);

  useEffect(() => {
    const monthKey = () => {
      const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    };
    const TK_TOTAL = "yaya_views_total";
    const TK_MONTH = `yaya_views_${monthKey()}`;
    const inc = (k) => { const v = Number(localStorage.getItem(k) || "0") + 1; localStorage.setItem(k, String(v)); return v; };
    setTotalViews(inc(TK_TOTAL)); setMonthViews(inc(TK_MONTH));
  }, []);

  return (
    <footer className="mt-10 rounded-t-2xl bg-gradient-to-b from-rose-50 to-pink-50 border-t border-rose-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 text-sm text-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>© 2025 <b>Yaya Nail</b>. All rights reserved. &nbsp;Design by Trần Trung Thành</div>
        <div className="flex items-center gap-6">
          <div>Đang online: <b className="text-rose-600">{online}</b></div>
          <div>Tháng này: <b className="text-rose-600">{monthViews.toLocaleString()}</b></div>
          <div>Tổng truy cập: <b className="text-rose-600">{totalViews.toLocaleString()}</b></div>
        </div>
      </div>
    </footer>
  );
}

/* --------------------------------- Page ------------------------------------ */
export default function LandingNail2025() {
  const [showAuth, setShowAuth] = useState(false);
  const [showAppt, setShowAppt] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [cart, setCart] = useState([]);
  const subTotal = cart.reduce((s, it) => s + (it.price || 0) * (it.qty || 1), 0);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const snap = await getDoc(doc(db, "customers", u.uid));
        setProfile(snap.exists() ? snap.data() : null);
      } else setProfile(null);
    });
    return () => unsub();
  }, []);

  const addToCart = (item) => {
    setCart((s) => {
      const idx = s.findIndex((x) => x.id === item.id);
      if (idx >= 0) { const cp = [...s]; cp[idx] = { ...cp[idx], qty: (cp[idx].qty || 1) + 1 }; return cp; }
      return [...s, { ...item, qty: 1 }];
    });
    setShowCheckout(true);
  };

  const updateQty = (idx, qty) => {
    setCart((s) => { const cp = [...s]; cp[idx] = { ...cp[idx], qty: Math.max(1, qty) }; return cp; });
  };

  const logout = async () => { await signOut(auth); alert("Đã đăng xuất."); };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-white/70 bg-white/60 border-b border-rose-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-4 h-16">
            <a href="/" className="flex items-center gap-3 shrink-0">
              <img src="/logo.png" className="w-10 h-10 rounded-full object-cover" alt="logo" />
              <div className="leading-4">
                <div className="font-bold text-slate-800">YAYA NAIL</div>
                <div className="text-xs tracking-wide text-slate-500">STUDIO & SUPPLY</div>
              </div>
            </a>

            {/* Search */}
            <div className="flex-1 hidden md:block">
              <div className="relative">
                <input placeholder="Tìm sản phẩm, thương hiệu…"
                  className="w-full rounded-full pl-11 pr-4 py-2.5 bg-white/80 border border-rose-100 outline-none focus:ring-2 focus:ring-rose-200 text-slate-700" />
                <svg className="w-5 h-5 text-slate-400 absolute left-3.5 top-2.5" viewBox="0 0 24 24" fill="none">
                  <path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>
            </div>

            <nav className="hidden lg:flex items-center gap-6 text-sm text-slate-600">
              <a href="#" className="hover:text-rose-500">Trang chủ</a>
              <a href="#" className="hover:text-rose-500">Giới thiệu</a>
              <a href="#" className="hover:text-rose-500">Dịch vụ</a>
              <a href="#" className="hover:text-rose-500">Album ảnh</a>
              <a href="#" className="hover:text-rose-500">Tin tức</a>
              <a href="#" className="hover:text-rose-500">Liên hệ</a>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button className="p-2 rounded-full hover:bg-rose-50"><Heart className="w-5 h-5" /></button>
              <button onClick={() => setShowCheckout(true)} className="p-2 rounded-full hover:bg-rose-50 relative">
                <ShoppingCart className="w-5 h-5" />
                {!!cart.length && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] rounded-full px-1.5">
                    {cart.length}
                  </span>
                )}
              </button>

              <div className="relative">
                <button onClick={() => (user ? null : setShowAuth(true))}
                  className="flex items-center gap-2 px-3 py-2 rounded-full border border-rose-100 bg-white"
                  title={user ? user.email : "Tài khoản"}>
                  <UserRound className="w-4 h-4" />
                  <span className="text-sm">{user ? "Tài khoản" : "Đăng nhập"}</span>
                </button>
                {user && (
                  <div className="absolute right-0 mt-2 w-44 bg-white rounded-xl shadow-lg border border-rose-100 p-2">
                    <div className="px-2 py-1 text-xs text-slate-500">Xin chào, {user.displayName || "Khách"}</div>
                    <button onClick={logout} className="w-full text-left px-2 py-2 rounded-lg hover:bg-rose-50 text-sm">
                      Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mt-8 rounded-3xl p-8 md:p-12 bg-gradient-to-r from-pink-50 via-rose-50 to-indigo-50 border border-rose-100">
        <div className="max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-black leading-tight">
            <span className="bg-gradient-to-r from-rose-500 to-fuchsia-600 bg-clip-text text-transparent block">YAYA NAIL</span>
            <span className="text-slate-900">STUDIO & SUPPLY</span>
          </h1>
          <p className="mt-4 text-lg text-slate-700">
            Trung tâm làm đẹp móng chuyên nghiệp tại Cần Thơ. Chúng tôi mang đến những thiết kế móng độc đáo và dịch vụ chăm sóc cao cấp.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="tel:0944672870"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-white bg-gradient-to-r from-rose-500 to-fuchsia-600 shadow active:scale-[.98]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M22 16.92v2a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07A19.5 19.5 0 0 1 3.15 10.8 19.8 19.8 0 0 1 .08 2.18 2 2 0 0 1 2.06 0h2a2 2 0 0 1 2 1.72c.12.89.32 1.76.6 2.6a2 2 0 0 1-.45 2.11L5.1 7.9a16 16 0 0 0 6 6l1.47-1.1a2 2 0 0 1 2.11-.45c.84.28 1.71.48 2.6.6A2 2 0 0 1 22 16.92z" stroke="#fff" strokeWidth="2" />
              </svg>
              <span className="font-semibold">Đặt lịch ngay: 0944672870</span>
            </a>
            <a href="/bang-gia" className="inline-flex items-center px-5 py-3 rounded-full border-2 border-rose-300 text-rose-600 bg-white hover:bg-rose-50">
              Xem bảng giá
            </a>
          </div>
        </div>
      </section>

      {/* Sections */}
      <div className="space-y-12 pb-16 mt-10">
        <HomeSection
          title="HÀNG HOÁ"
          subtitle="Dụng cụ, phụ liệu, gel – tips – bột…"
          actionHref="/products" actionLabel="Xem tất cả"
          placeholderCount={40} perPage={8} cardCta="Mua ngay"
          onCardAction={() =>
            addToCart({ id: crypto?.randomUUID?.() || String(Date.now()), name: "Sản phẩm demo", price: 65000 })
          }
        />
        <Divider />
        <HomeSection
          title="MẪU NAIL"
          subtitle="BST mẫu nail cho khách – cập nhật liên tục"
          actionHref="/nail-designs" actionLabel="Xem tất cả"
          placeholderCount={36} perPage={8} cardCta="Đặt hẹn"
          onCardAction={() => setShowAppt(true)}
        />
      </div>

      <StatsFooter />

      {/* MODALS */}
      <AuthModal open={showAuth} onClose={() => setShowAuth(false)} onLoggedIn={() => setShowAuth(false)} />
      <AppointmentModal open={showAppt} onClose={() => setShowAppt(false)} userUid={user?.uid || null} prefill={profile} />
      <CheckoutModal
        open={showCheckout}
        onClose={(ok) => { setShowCheckout(false); if (ok) setCart([]); }}
        cart={cart} subTotal={subTotal} userUid={user?.uid || null} updateQty={updateQty} profile={profile}
      />
    </div>
  );
}