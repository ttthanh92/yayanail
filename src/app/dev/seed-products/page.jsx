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

const demoProducts = [
  { name: "Bột đắp móng cao cấp", desc: "Bột mịn siêu bám, màu tự nhiên.", price: 95000, stock: 50, category: "Phụ liệu", thumb: "https://images.unsplash.com/photo-1616394584738-a2b6f4f6f9ca?q=80" },
  { name: "Cọ vẽ nail chuyên nghiệp", desc: "Lông mềm, dễ vẽ chi tiết.", price: 75000, stock: 120, category: "Dụng cụ", thumb: "https://images.unsplash.com/photo-1600959907703-125ba1374a12?q=80" },
  { name: "Sơn gel hồng pastel", desc: "Màu hot trend 2025, lâu tróc.", price: 120000, stock: 80, category: "Sơn gel", thumb: "https://images.unsplash.com/photo-1596461404969-9ae70c4a0f5c?q=80" },
  { name: "Đèn UV mini", desc: "Đèn sấy gel nhanh, tiện lợi.", price: 250000, stock: 30, category: "Thiết bị", thumb: "https://images.unsplash.com/photo-1608877901857-9e4aa1d174a0?q=80" },
];

export default function SeedProductsPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      try {
        if (!u) { router.replace("/"); return; }
        const snap = await getDoc(doc(db, "customers", u.uid));
        if (snap.exists() && snap.data().role === "admin") setIsAdmin(true);
        else router.replace("/");
      } finally { setChecking(false); }
    });
    return () => unsub();
  }, [router]);

  const pushLog = (m) => setLog((s) => [m, ...s].slice(0, 50));

  const seed = async () => {
    setBusy(true);
    try {
      const col = collection(db, "products");
      for (const it of demoProducts) {
        const id = crypto?.randomUUID?.() || String(Date.now() + Math.random());
        await setDoc(doc(col, id), { ...it, createdAt: serverTimestamp() });
        pushLog(`✅ Added: ${it.name} (${(it.price || 0).toLocaleString()}đ)`);
      }
      alert("Seed xong products!");
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (checking) return <div>Đang kiểm tra quyền…</div>;
  if (!isAdmin) return null;

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-xl font-bold mb-4">Seed demo Products</h1>
      <button disabled={busy} onClick={seed} className="btn-primary rounded-xl px-5 py-3">
        {busy ? "Đang thêm…" : "Seed demo"}
      </button>
      <div className="mt-4 bg-rose-50 p-3 rounded h-40 overflow-auto text-sm">
        {log.map((l, i) => <div key={i}>• {l}</div>)}
      </div>
    </div>
  );
}