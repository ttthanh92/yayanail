"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Lottie from "lottie-react";
import cartAnim from "../../../public/cart.json";

import { useCart } from "../context/CartContext";
import { auth, db } from "../../lib/firebase";
import {
  onAuthStateChanged,
} from "firebase/auth";
import {
  doc, setDoc, serverTimestamp, runTransaction,
} from "firebase/firestore";
import { getDoc } from "firebase/firestore";

const overlay = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };
const pop = {
  initial: { scale: 0.97, opacity: 0, y: 10 },
  animate: { scale: 1, opacity: 1, y: 0 },
  exit: { scale: 0.98, opacity: 0, y: 10 },
  transition: { type: "spring", stiffness: 260, damping: 24 },
};

export default function CheckoutModalGlobal() {
  const { cart, subTotal, updateQty, clearCart, checkoutOpen, closeCheckout } = useCart();
  const [info, setInfo] = useState({ name: "", email: "", phone: "", address: "" });
  const [method, setMethod] = useState("vietqr");
  const [userUid, setUserUid] = useState(null);
  const [profile, setProfile] = useState(null);

  // Lấy profile khi mở modal
  useEffect(() => {
    if (!checkoutOpen) return;
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUserUid(u?.uid || null);
      if (u) {
        const snap = await getDoc(doc(db, "customers", u.uid));
        const pf = snap.exists() ? snap.data() : null;
        setProfile(pf);
        setInfo((s) => ({
          ...s,
          name: pf?.fullName || s.name,
          phone: pf?.phone || s.phone,
          address: pf?.address || s.address,
          email: u.email || s.email,
        }));
      }
    });
    return () => unsub();
  }, [checkoutOpen]);

  const todayKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const qrUrl = useMemo(() => {
    const bank = "970407"; // Techcombank
    const acc = "19070002035013";
    const name = encodeURIComponent("TRUONG THI THANH NHA");
    const amount = Math.max(0, subTotal || 0);
    const msg = encodeURIComponent(`YAYA_HD_${todayKey}`);
    return `https://img.vietqr.io/image/${bank}-${acc}-compact.png?amount=${amount}&addInfo=${msg}&accountName=${name}`;
  }, [subTotal, todayKey]);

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
        total: subTotal,
        customerUid: userUid || null,
        customerInfo: info,
        method,
        status: "unpaid",
        createdAt: serverTimestamp(),
      });

      alert("Bạn đã đặt hàng thành công! Đơn hàng sẽ gửi vào email của bạn.");
      clearCart();
      closeCheckout();
    } catch (e) {
      alert(`Lỗi: ${e?.message || e}`);
    }
  };

  return (
    <AnimatePresence>
      {checkoutOpen && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center" {...overlay}>
          <div className="absolute inset-0 bg-black/40" onClick={closeCheckout} />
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
                        Tổng tiền: <b>{(subTotal || 0).toLocaleString()}đ</b>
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
                    <button onClick={closeCheckout} className="flex-1 rounded-xl border border-rose-200 py-2.5">Huỷ</button>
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