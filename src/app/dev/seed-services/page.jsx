"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "../../../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const demoServices = [
  {
    name: "Sơn gel cơ bản",
    desc: "Phủ gel bóng bền màu, bảo vệ móng tay.",
    price: 80000,
    duration: 45,
    category: "Sơn gel",
    thumb: "https://images.unsplash.com/photo-1596461404969-9ae70c4a0f5c?q=80&w=1200&auto=format&fit=crop",
  },
  {
    name: "Sơn gel ombre",
    desc: "Hiệu ứng chuyển màu Ombre sang xịn mịn.",
    price: 120000,
    duration: 60,
    category: "Sơn gel",
    thumb: "https://images.unsplash.com/photo-1600289031529-7825dfc94127?q=80&w=1200&auto=format&fit=crop",
  },
  {
    name: "Chăm sóc móng cơ bản",
    desc: "Vệ sinh da chết, tạo form, dưỡng ẩm móng tay.",
    price: 70000,
    duration: 35,
    category: "Chăm sóc",
    thumb: "https://images.unsplash.com/photo-1616394584738-a2b6f4f6f9ca?q=80&w=1200&auto=format&fit=crop",
  },
  {
    name: "Chăm sóc móng chuyên sâu",
    desc: "Combo cắt da, tẩy tế bào chết, dưỡng dầu khoáng.",
    price: 150000,
    duration: 60,
    category: "Chăm sóc",
    thumb: "https://images.unsplash.com/photo-1600959907703-125ba1374a12?q=80&w=1200&auto=format&fit=crop",
  },
  {
    name: "Đính đá cao cấp",
    desc: "Trang trí đá Swarovski, giữ bền chắc.",
    price: 180000,
    duration: 50,
    category: "Đính đá",
    thumb: "https://images.unsplash.com/photo-1600948836101-fc28b3f8edc0?q=80&w=1200&auto=format&fit=crop",
  },
  {
    name: "Đắp bột tự nhiên",
    desc: "Tạo form bột chắc khoẻ, tự nhiên.",
    price: 220000,
    duration: 75,
    category: "Đắp bột",
    thumb: "https://images.unsplash.com/photo-1582092727744-7e4cc0c0a53f?q=80&w=1200&auto=format&fit=crop",
  },
  {
    name: "Đắp gel tăng cứng",
    desc: "Tăng độ dày và độ bền cho móng yếu/gãy.",
    price: 200000,
    duration: 70,
    category: "Đắp gel",
    thumb: "https://images.unsplash.com/photo-1596461404692-5f4d6dfb5b3e?q=80&w=1200&auto=format&fit=crop",
  },
  {
    name: "Sửa móng gãy",
    desc: "Sửa phục hồi móng gãy bằng gel/bột.",
    price: 50000,
    duration: 20,
    category: "Sửa móng",
    thumb: "https://images.unsplash.com/photo-1598359386602-9fd168a2bb50?q=80&w=1200&auto=format&fit=crop",
  },
  {
    name: "Vẽ nail nghệ thuật",
    desc: "Vẽ tay theo mẫu, chi tiết, độc đáo.",
    price: 150000,
    duration: 60,
    category: "Vẽ nghệ thuật",
    thumb: "https://images.unsplash.com/photo-1608874973454-5a60f5a4bb02?q=80&w=1200&auto=format&fit=crop",
  },
  {
    name: "Tháo gel/bột",
    desc: "Tháo nhẹ nhàng, dưỡng móng sau tháo.",
    price: 40000,
    duration: 25,
    category: "Tháo móng",
    thumb: "https://images.unsplash.com/photo-1608877901857-9e4aa1d174a0?q=80&w=1200&auto=format&fit=crop",
  },
];

export default function SeedServicesPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      try {
        if (!u) {
          router.replace("/");
          return;
        }
        const snap = await getDoc(doc(db, "customers", u.uid));
        const role = snap.exists() ? snap.data().role : undefined;
        if (role === "admin") setIsAdmin(true);
        else router.replace("/");
      } finally {
        setChecking(false);
      }
    });
    return () => unsub();
  }, [router]);

  const pushLog = (m) => setLog((s) => [m, ...s].slice(0, 50));

  const seed = async () => {
    try {
      setBusy(true);
      const col = collection(db, "services");

      // clone mảng và random giá/ảnh nhẹ để trông đa dạng
      const batch = demoServices.map((s) => ({
        ...s,
        price: s.price + rand(0, 4) * 10000,
        duration: s.duration + rand(-10, 10),
        active: true,
        createdAt: serverTimestamp(),
      }));

      for (const it of batch) {
        const id = crypto?.randomUUID?.() || String(Date.now() + Math.random());
        await setDoc(doc(col, id), it);
        pushLog(`✅ Added: ${it.name} (${(it.price || 0).toLocaleString()}đ)`);
      }
      alert("Seed xong! Vào /services để xem.");
    } catch (e) {
      console.error(e);
      alert(`Seed lỗi: ${e?.message || e}`);
    } finally {
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-[60vh] grid place-items-center text-slate-600">
        Đang kiểm tra quyền truy cập…
      </div>
    );
  }
  if (!isAdmin) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Seed demo Services</h1>
      <p className="text-slate-600 mb-6">
        Trang này chỉ admin thấy. Bấm nút bên dưới để thêm nhanh ~10 dịch vụ mẫu vào
        Firestore (collection <code>services</code>).
      </p>

      <div className="card bg-white p-5">
        <button
          disabled={busy}
          onClick={seed}
          className="btn-primary rounded-xl px-5 py-3 disabled:opacity-60"
        >
          {busy ? "Đang thêm…" : "Seed demo"}
        </button>

        <div className="mt-5 text-sm text-slate-700">
          <div className="font-semibold mb-2">Log:</div>
          <div className="h-64 overflow-auto rounded border border-rose-100 p-3 bg-rose-50/40">
            {log.length === 0 ? (
              <div className="text-slate-500">Chưa có log.</div>
            ) : (
              <ul className="space-y-1">
                {log.map((l, i) => (
                  <li key={i}>• {l}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8">
        <a href="/services" className="underline text-rose-600 hover:text-rose-700">
          → Xem danh sách dịch vụ
        </a>
      </div>
    </div>
  );
}