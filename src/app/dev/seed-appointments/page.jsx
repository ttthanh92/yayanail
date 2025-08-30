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

const demoAppts = [
  { customerName: "Nguyễn Thị Hoa", phone: "0901234567", dateTime: "2025-09-01T09:30", note: "Sơn gel ombre", status: "pending" },
  { customerName: "Trần Văn A", phone: "0912345678", dateTime: "2025-09-02T14:00", note: "Đắp gel tăng cứng", status: "confirmed" },
  { customerName: "Lê Thị B", phone: "0933334444", dateTime: "2025-09-03T15:45", note: "Vẽ nail nghệ thuật", status: "done" },
];

export default function SeedAppointmentsPage() {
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
      const col = collection(db, "appointments");
      for (const it of demoAppts) {
        const id = crypto?.randomUUID?.() || String(Date.now() + Math.random());
        await setDoc(doc(col, id), { ...it, createdAt: serverTimestamp() });
        pushLog(`✅ Added: ${it.customerName} (${it.dateTime})`);
      }
      alert("Seed xong appointments!");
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
      <h1 className="text-xl font-bold mb-4">Seed demo Appointments</h1>
      <button disabled={busy} onClick={seed} className="btn-primary rounded-xl px-5 py-3">
        {busy ? "Đang thêm…" : "Seed demo"}
      </button>
      <div className="mt-4 bg-rose-50 p-3 rounded h-40 overflow-auto text-sm">
        {log.map((l, i) => <div key={i}>• {l}</div>)}
      </div>
    </div>
  );
}