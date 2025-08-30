"use client";

import React, { useMemo, useRef, useState } from "react";
import Lottie from "lottie-react";
import { db } from "@/lib/firebase";
import {
  collection, getDocs, writeBatch, doc, setDoc, deleteDoc,
} from "firebase/firestore";

// Animations (đặt trong src/assets/anims/)
import backupAnim from "@/assets/anims/backup.json";
import resetAnim  from "@/assets/anims/reset.json";
import uploadAnim from "@/assets/anims/upload.json";

/** ====== Cấu hình các collection cần backup/reset/import ====== */
const COLS = [
  "customers",
  "appointments",
  "orders",
  "products",
  "services",
  "invoices",
  "counters", // nếu có dùng bộ đếm HĐ
];

const cardCls =
  "card bg-white border border-rose-100/70 rounded-2xl shadow-[0_8px_30px_-18px_rgba(244,63,94,.35)] p-6 flex flex-col items-center text-center";

/** Utils */
function downloadJson(filename, dataObj) {
  const blob = new Blob([JSON.stringify(dataObj, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function deleteAllInCollection(colName) {
  const snap = await getDocs(collection(db, colName));
  if (snap.empty) return 0;

  let count = 0;
  // batching xoá (giới hạn 500/commit)
  let batch = writeBatch(db);
  let ops = 0;

  for (const d of snap.docs) {
    batch.delete(doc(db, colName, d.id));
    ops += 1; count += 1;
    if (ops >= 450) {
      await batch.commit();
      batch = writeBatch(db);
      ops = 0;
    }
  }
  if (ops > 0) await batch.commit();
  return count;
}

export default function BackupResetPage() {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const lottieStyle = useMemo(() => ({ width: 144, height: 144 }), []);

  const doBackup = async () => {
    if (busy) return;
    try {
      setBusy(true);
      setStatus("Đang xuất dữ liệu…");

      const result = {};
      for (const colName of COLS) {
        const snap = await getDocs(collection(db, colName));
        result[colName] = {};
        snap.forEach((d) => {
          result[colName][d.id] = d.data();
        });
      }

      downloadJson(
        `yaya-backup-${new Date().toISOString().slice(0, 10)}.json`,
        result
      );
      alert("✅ Đã xuất file JSON thành công!");
    } catch (e) {
      console.error(e);
      alert("❌ Lỗi backup. Kiểm tra console để xem chi tiết.");
    } finally {
      setBusy(false);
      setStatus("");
    }
  };

  const doReset = async () => {
    if (busy) return;
    // bảo vệ bằng mật khẩu đơn giản như bạn yêu cầu
    const pw = prompt("Nhập mật khẩu để RESET:");
    if (pw !== "ttthanh") {
      alert("Sai mật khẩu. Hủy thao tác.");
      return;
    }
    if (!confirm("⚠️ Xóa sạch dữ liệu trong các collection đã cấu hình?")) return;

    try {
      setBusy(true);
      setStatus("Đang xoá dữ liệu…");

      let total = 0;
      for (const colName of COLS) {
        const n = await deleteAllInCollection(colName);
        total += n;
      }
      alert(`✅ Đã xoá ${total} documents trong ${COLS.length} collection.`);
    } catch (e) {
      console.error(e);
      alert("❌ Lỗi reset. Kiểm tra console để xem chi tiết.");
    } finally {
      setBusy(false);
      setStatus("");
    }
  };

  const onPickFile = () => inputRef.current?.click();

  const onImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setBusy(true);
      setStatus("Đang nạp dữ liệu từ file…");

      const text = await file.text();
      const json = JSON.parse(text);

      // json dạng:
      // { customers: {id: data}, appointments: {...}, ... }
      // chỉ import những collection có trong COLS
      for (const colName of COLS) {
        const bucket = json[colName];
        if (!bucket || typeof bucket !== "object") continue;

        let batch = writeBatch(db);
        let ops = 0;

        for (const [id, data] of Object.entries(bucket)) {
          batch.set(doc(db, colName, id), data);
          ops += 1;
          if (ops >= 450) {
            await batch.commit();
            batch = writeBatch(db);
            ops = 0;
          }
        }
        if (ops > 0) await batch.commit();
      }

      alert("✅ Đã import dữ liệu từ file JSON thành công!");
    } catch (e) {
      console.error(e);
      alert("❌ Lỗi import. Kiểm tra console để xem chi tiết.");
    } finally {
      setBusy(false);
      setStatus("");
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-black text-slate-900 mb-6">
        Backup & Reset dữ liệu
      </h1>

      {status && (
        <div className="mb-4 px-4 py-2 rounded-lg bg-rose-50 border border-rose-100 text-rose-700">
          {status}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {/* BACKUP */}
        <div className={cardCls}>
          <Lottie animationData={backupAnim} loop style={lottieStyle} />
          <div className="mt-3 font-semibold text-lg text-slate-900">
            Backup dữ liệu
          </div>
          <p className="text-slate-600 text-sm mt-1">
            Xuất toàn bộ dữ liệu đã cấu hình ra 1 file JSON.
          </p>
          <button
            onClick={doBackup}
            disabled={busy}
            className="mt-5 inline-flex items-center justify-center px-4 py-2 rounded-full btn-primary disabled:opacity-60"
          >
            {busy ? "Đang xử lý…" : "Backup ngay"}
          </button>
        </div>

        {/* RESET */}
        <div className={cardCls}>
          <Lottie animationData={resetAnim} loop style={lottieStyle} />
          <div className="mt-3 font-semibold text-lg text-slate-900">
            Reset dữ liệu
          </div>
          <p className="text-slate-600 text-sm mt-1">
            Xoá sạch dữ liệu trong các collection đã cấu hình.
          </p>
          <button
            onClick={doReset}
            disabled={busy}
            className="mt-5 inline-flex items-center justify-center px-4 py-2 rounded-full bg-red-500 text-white hover:bg-red-600 disabled:opacity-60"
          >
            {busy ? "Đang xử lý…" : "Reset dữ liệu"}
          </button>
        </div>

        {/* UPLOAD / IMPORT */}
        <div className={cardCls}>
          <Lottie animationData={uploadAnim} loop style={lottieStyle} />
          <div className="mt-3 font-semibold text-lg text-slate-900">
            Upload / Import
          </div>
          <p className="text-slate-600 text-sm mt-1">
            Nạp dữ liệu từ file JSON theo định dạng của backup.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={onImportFile}
          />
          <button
            onClick={onPickFile}
            disabled={busy}
            className="mt-5 inline-flex items-center justify-center px-4 py-2 rounded-full border border-rose-200 hover:bg-rose-50 disabled:opacity-60"
          >
            Chọn file JSON
          </button>
        </div>
      </div>
    </div>
  );
}