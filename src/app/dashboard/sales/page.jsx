"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import emailjs from "@emailjs/browser"; // vẫn init để không lỗi nếu nơi khác dùng
import { db } from "@/lib/firebase";
import { collection, getDocs, addDoc, Timestamp } from "firebase/firestore";
import {
  Search,
  Scissors,
  ShoppingBag,
  Trash2,
  Percent,
  User2,
  Check,
} from "lucide-react";

/* ---------------- Helpers ---------------- */
const money = (n) =>
  Number(n || 0).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + "đ";
const sameH =
  "h-11 rounded-lg border border-slate-300 px-3 text-slate-800 placeholder:text-slate-500";

/* ---------------- Page ---------------- */
export default function SalesPage() {
  const router = useRouter();

  const [tab, setTab] = useState("service"); // service | product
  const [services, setServices] = useState([]);
  const [products, setProducts] = useState([]);

  const [cart, setCart] = useState([]); // {id,name,price,qty,type}
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState(null); // {code,percent,amount}
  const [payMethod, setPayMethod] = useState("cash"); // cash | card | transfer | cod

  const [customers, setCustomers] = useState([]);
  const [customerQuery, setCustomerQuery] = useState("");
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const suggestRef = useRef(null);

  // EmailJS init (không dùng ở trang này nhưng giữ để nơi khác không lỗi)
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

  // Load customers + mock catalog
  useEffect(() => {
    (async () => {
      try {
        const cs = await getDocs(collection(db, "customers"));
        setCustomers(cs.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch {
        setCustomers([]);
      }
    })();

    // Mock dịch vụ / sản phẩm (thay bằng Firestore khi sẵn sàng)
    setServices([
      { id: "svc_basic", name: "Cắt – giũa – dưỡng cơ bản", price: 90000, type: "service" },
      { id: "svc_gel", name: "Sơn gel cơ bản", price: 180000, type: "service" },
      { id: "svc_remove", name: "Gỡ gel", price: 50000, type: "service" },
    ]);
    setProducts([
      { id: "prd_oil", name: "Dầu dưỡng móng 10ml", price: 65000, type: "product" },
      { id: "prd_mask", name: "Mặt nạ tay", price: 45000, type: "product" },
    ]);
  }, []);

  /* ----- totals ----- */
  const subtotal = useMemo(
    () => cart.reduce((s, i) => s + i.price * i.qty, 0),
    [cart]
  );
  const discount = useMemo(() => {
    if (!applied) return 0;
    if (applied.amount) return applied.amount;
    if (applied.percent) return Math.round((subtotal * applied.percent) / 100);
    return 0;
  }, [applied, subtotal]);
  const grand = Math.max(0, subtotal - discount);

  /* ----- cart ops ----- */
  const addToCart = (item) =>
    setCart((prev) => {
      const i = prev.findIndex((x) => x.id === item.id);
      if (i >= 0) {
        const cp = [...prev];
        cp[i] = { ...cp[i], qty: cp[i].qty + 1 };
        return cp;
      }
      return [...prev, { ...item, qty: 1 }];
    });
  const inc = (id) =>
    setCart((prev) => prev.map((x) => (x.id === id ? { ...x, qty: x.qty + 1 } : x)));
  const dec = (id) =>
    setCart((prev) =>
      prev
        .map((x) => (x.id === id ? { ...x, qty: x.qty - 1 } : x))
        .filter((x) => x.qty > 0)
    );
  const remove = (id) => setCart((prev) => prev.filter((x) => x.id !== id));

  /* ----- coupon ----- */
  const applyCoupon = () => {
    const code = coupon.trim().toUpperCase();
    if (!code) return setApplied(null);
    // Quy ước demo: mã bắt đầu BDAY => 10%
    if (code.startsWith("BDAY")) {
      setApplied({ code, percent: 10 });
      return;
    }
    alert("Mã không hợp lệ / chưa được hỗ trợ.");
    setApplied(null);
  };

  /* ----- customer suggest ----- */
  const filteredCustomers = useMemo(() => {
    if (!customerQuery) return [];
    const q = customerQuery.toLowerCase().trim();
    const is3 = /^\d{3}$/.test(q);
    return customers
      .filter((c) => {
        const phone = (c.phone || "").toLowerCase();
        const name = (c.name || "").toLowerCase();
        const email = (c.email || "").toLowerCase();
        if (is3) return phone.endsWith(q);
        return phone.includes(q) || name.includes(q) || email.includes(q);
      })
      .slice(0, 8);
  }, [customerQuery, customers]);

  const pickCustomer = (c) => {
    setSelectedCustomer(c);
    setCustomerQuery(`${c.name} • ${c.phone}`);
    setSuggestOpen(false);
  };

  useEffect(() => {
    const onClick = (e) => {
      if (!suggestRef.current) return;
      if (!suggestRef.current.contains(e.target)) setSuggestOpen(false);
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);

  /* ----- save ----- */
  const canSave = cart.length > 0;

  const saveOrderAndReturnId = async () => {
    const payload = {
      items: cart.map(({ id, name, price, qty, type }) => ({
        id,
        name,
        price,
        qty,
        type,
      })),
      subtotal,
      discount,
      total: grand,
      coupon: applied?.code || "",
      method: payMethod, // cash | card | transfer | cod
      customerUid: selectedCustomer?.id || null,
      customerInfo: selectedCustomer
        ? {
            name: selectedCustomer?.name || "",
            phone: selectedCustomer?.phone || "",
            email: selectedCustomer?.email || "",
          }
        : null,
      createdAt: Timestamp.now(),
      status: "paid",
      source: "pos",
    };
    const docRef = await addDoc(collection(db, "orders"), payload);
    return docRef.id;
  };

  const saveAndPrint = async () => {
    if (!canSave) {
      alert("Giỏ hàng đang trống.");
      return;
    }
    try {
      const id = await saveOrderAndReturnId();
      alert("Đã lưu thành công!");
      router.push(`/dashboard/orders/${id}`); // Trang hóa đơn đọc `method` và hiển thị
    } catch (e) {
      console.warn(e);
      alert("Lỗi lưu đơn.");
    }
  };

  /* ---------------- UI ---------------- */
  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-rose-600 to-fuchsia-600 bg-clip-text text-transparent">
          Bán hàng
        </h1>
      </div>

      <div className="grid grid-cols-12 gap-5">
        {/* LEFT */}
        <div className="col-span-12 lg:col-span-8">
          <div className="mb-3 flex gap-2">
            <button
              onClick={() => setTab("service")}
              className={`px-4 h-11 rounded-lg border font-semibold flex items-center gap-2 ${
                tab === "service"
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-white text-slate-800 border-slate-300 hover:bg-slate-50"
              }`}
            >
              <Scissors className="w-4 h-4" />
              Dịch vụ
            </button>
            <button
              onClick={() => setTab("product")}
              className={`px-4 h-11 rounded-lg border font-semibold flex items-center gap-2 ${
                tab === "product"
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-white text-slate-800 border-slate-300 hover:bg-slate-50"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              Sản phẩm
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-rose-100 p-4">
            <div className="mb-3 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                className={`${sameH} w-full pl-9`}
                placeholder={tab === "service" ? "Tìm dịch vụ..." : "Tìm sản phẩm..."}
                onChange={() => {}}
              />
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(tab === "service" ? services : products).map((it) => (
                <button
                  key={it.id}
                  onClick={() => addToCart(it)}
                  className="p-3 text-left rounded-xl border hover:border-rose-300 hover:bg-rose-50 transition bg-white"
                >
                  <div className="font-semibold text-slate-900">{it.name}</div>
                  <div className="text-rose-600 font-bold mt-1">{money(it.price)}</div>
                  <div className="text-xs text-slate-700 mt-1">
                    {it.type === "service" ? "Dịch vụ" : "Sản phẩm"}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          {/* Customer */}
          <div className="bg-white rounded-2xl border border-rose-100 p-4">
            <div className="flex items-center gap-2 mb-2">
              <User2 className="w-4 h-4 text-rose-600" />
              <div className="font-bold text-slate-900">Khách hàng</div>
              {selectedCustomer && (
                <span className="ml-auto inline-flex items-center gap-1 text-green-600 text-sm">
                  <Check className="w-4 h-4" /> Đã chọn
                </span>
              )}
            </div>
            <div ref={suggestRef} className="relative">
              <input
                className={`${sameH} w-full`}
                placeholder="Nhập tên / SĐT / email, hoặc 3 số cuối SĐT"
                value={customerQuery}
                onChange={(e) => {
                  setCustomerQuery(e.target.value);
                  setSuggestOpen(true);
                  setSelectedCustomer(null);
                }}
                onFocus={() => setSuggestOpen(true)}
              />
              {suggestOpen && filteredCustomers.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border rounded-lg shadow-lg max-h-64 overflow-auto">
                  {filteredCustomers.map((c) => (
                    <button
                      key={c.id}
                      className="w-full text-left px-3 py-2 hover:bg-rose-50"
                      onClick={() => pickCustomer(c)}
                    >
                      <div className="font-semibold text-slate-900">
                        {c.name || "—"} <span className="text-slate-500">• {c.phone || "—"}</span>
                      </div>
                      <div className="text-xs text-slate-700">{c.email || "—"}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Cart */}
          <div className="bg-white rounded-2xl border border-rose-100 p-4">
            <div className="font-bold text-slate-900 mb-2">Giỏ hàng</div>

            {cart.length === 0 ? (
              <div className="text-slate-800">Chưa có mặt hàng.</div>
            ) : (
              <div className="space-y-3">
                {cart.map((i) => (
                  <div key={i.id} className="flex items-center gap-3 p-2 rounded-xl border">
                    <div className="flex-1">
                      <div className="font-semibold text-slate-900">{i.name}</div>
                      <div className="text-sm text-slate-800">
                        {money(i.price)}{" "}
                        <span className="text-slate-600">• {i.type === "service" ? "Dịch vụ" : "SP"}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="px-2 h-8 rounded-md border hover:bg-slate-50" onClick={() => dec(i.id)}>
                        -
                      </button>
                      <div className="w-8 text-center font-semibold text-slate-900">{i.qty}</div>
                      <button className="px-2 h-8 rounded-md border hover:bg-slate-50" onClick={() => inc(i.id)}>
                        +
                      </button>
                      <button
                        className="p-2 rounded-md bg-rose-100 hover:bg-rose-200 text-rose-600"
                        onClick={() => remove(i.id)}
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Coupon */}
            <div className="mt-4">
              <div className="flex items-center gap-2 mb-2">
                <Percent className="w-4 h-4 text-rose-600" />
                <div className="font-semibold text-slate-900">Mã ưu đãi</div>
              </div>
              <div className="flex gap-2">
                <input
                  className={`${sameH} flex-1`}
                  placeholder="Nhập mã (vd: BDAY9AB)"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                />
                <button
                  className="h-11 px-4 rounded-lg border font-semibold hover:bg-slate-50"
                  onClick={applyCoupon}
                >
                  Áp dụng
                </button>
              </div>
              {applied && (
                <div className="text-sm text-green-700 mt-2">
                  Đã áp dụng: <b>{applied.code}</b>{" "}
                  {applied.percent ? `(-${applied.percent}%)` : ""}
                </div>
              )}
            </div>

            {/* Totals */}
            <div className="mt-4 border-t pt-3 space-y-1 text-slate-900">
              <div className="flex justify-between">
                <span className="font-medium">Tạm tính</span>
                <span className="font-semibold">{money(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Giảm giá</span>
                <span className="font-semibold text-rose-600">-{money(discount)}</span>
              </div>
              <div className="flex justify-between text-lg pt-1">
                <span className="font-bold">Tổng cộng</span>
                <span className="font-extrabold">{money(grand)}</span>
              </div>
            </div>

            {/* Methods: cash | card | transfer | cod */}
            <div className="mt-4">
              <div className="font-semibold text-slate-900 mb-2">Phương thức thanh toán</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { k: "cash", label: "Tiền mặt" },
                  { k: "card", label: "Thẻ" },
                  { k: "transfer", label: "Chuyển khoản" },
                  { k: "cod", label: "COD" },
                ].map((m) => (
                  <button
                    key={m.k}
                    onClick={() => setPayMethod(m.k)}
                    className={`h-11 rounded-lg border font-semibold ${
                      payMethod === m.k
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-white text-slate-800 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Save & Print — giữa */}
            <div className="mt-5 flex justify-center">
              <button
                onClick={saveAndPrint}
                disabled={!canSave}
                className="min-w-[200px] h-11 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white font-bold disabled:opacity-60"
                title="Lưu đơn và đi tới trang hóa đơn"
              >
                Lưu & in
              </button>
            </div>
          </div>

          {/* Recent orders hint */}
          <div className="bg-white rounded-2xl border border-rose-100 p-4">
            <div className="font-bold text-slate-900 mb-1">Đơn gần đây của khách</div>
            <div className="text-slate-800 text-sm">Chọn khách để xem lịch sử.</div>
          </div>
        </div>
      </div>
    </div>
  );
}