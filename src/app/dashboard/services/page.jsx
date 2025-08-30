"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  collection,
  addDoc,
  getDocs,
  serverTimestamp,
  deleteDoc,
  doc,
  orderBy,
  query,
} from "firebase/firestore";
import {
  getDownloadURL,
  ref as storageRef,
  uploadBytesResumable,
} from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { ImagePlus, Loader2, Search, Trash2 } from "lucide-react";

/**
 * Helper: định dạng tiền tệ ngắn gọn
 */
function fmtVND(n) {
  const v = Number(n || 0);
  return v.toLocaleString("vi-VN") + "đ";
}

export default function ServicesPage() {
  // form state
  const [name, setName] = useState("");
  const [price, setPrice] = useState(""); // string để dễ nhập
  const [note, setNote] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  // list state
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // hidden input cho upload
  const fileInputRef = useRef(null);

  // load list
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const snap = await getDocs(
          query(collection(db, "services"), orderBy("createdAt", "desc"))
        );
        setServices(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = (search || "").toLowerCase();
    if (!q) return services;
    return services.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(q) ||
        String(s.price || "").includes(q) ||
        (s.note || "").toLowerCase().includes(q)
    );
  }, [services, search]);

  const resetForm = () => {
    setName("");
    setPrice("");
    setNote("");
    setImageUrl("");
    setProgress(0);
  };

  const onPickImage = () => fileInputRef.current?.click();

  const onFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      setProgress(0);
      const path = `services/${Date.now()}_${file.name}`;
      const ref = storageRef(storage, path);
      const task = uploadBytesResumable(ref, file);

      task.on("state_changed", (snap) => {
        const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
        setProgress(pct);
      });

      await task;
      const url = await getDownloadURL(ref);
      setImageUrl(url);
    } catch (err) {
      console.warn(err);
      alert("Tải ảnh thất bại. Kiểm tra cấu hình CORS/Rules của Firebase Storage.");
    } finally {
      setUploading(false);
    }
  };

  const saveService = async () => {
    const priceNum = Number(String(price).replace(/[^\d]/g, ""));
    if (!name.trim()) {
      alert("Vui lòng nhập TÊN dịch vụ.");
      return;
    }
    if (!priceNum || priceNum <= 0) {
      alert("Vui lòng nhập GIÁ hợp lệ (> 0).");
      return;
    }
    try {
      const payload = {
        name: name.trim(),
        price: priceNum,
        note: note.trim(),
        imageUrl: imageUrl || "",
        createdAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, "services"), payload);
      setServices((s) => [{ id: ref.id, ...payload }, ...s]);
      resetForm();
      alert("Đã lưu dịch vụ.");
    } catch (err) {
      console.warn(err);
      alert("Lưu thất bại.");
    }
  };

  const removeService = async (id) => {
    if (!confirm("Xóa dịch vụ này?")) return;
    try {
      await deleteDoc(doc(db, "services", id));
      setServices((s) => s.filter((x) => x.id !== id));
    } catch (e) {
      console.warn(e);
      alert("Xóa thất bại.");
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-rose-600 to-fuchsia-600 bg-clip-text text-transparent">
          Dịch vụ
        </h1>

        <div className="flex items-center gap-2 bg-white rounded-lg px-3 h-11 border border-slate-200 w-full sm:w-[420px]">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            placeholder="Tìm dịch vụ, giá, ghi chú…"
            className="flex-1 outline-none text-sm text-slate-800 placeholder:text-slate-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Thêm dịch vụ: 2 cột */}
      <div className="bg-white border border-rose-100 rounded-xl p-4 mb-8 shadow-sm">
        <div className="font-semibold text-lg mb-3 text-slate-900">Thêm dịch vụ mới</div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Cột trái: inputs */}
          <div className="space-y-3">
            <div>
              <label className="block text-slate-800 font-semibold mb-1">
                Tên dịch vụ <span className="text-rose-600">*</span>
              </label>
              <input
                className="w-full border rounded-lg px-3 h-11 text-slate-900 placeholder:text-slate-500"
                placeholder="Ví dụ: Sơn gel cơ bản"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-800 font-semibold mb-1">
                Giá <span className="text-rose-600">*</span>
              </label>
              <input
                className="w-full border rounded-lg px-3 h-11 text-slate-900 placeholder:text-slate-500"
                placeholder="150000"
                inputMode="numeric"
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))}
              />
              {!!price && (
                <div className="mt-1 text-sm text-slate-600">Hiển thị: {fmtVND(price)}</div>
              )}
            </div>

            <div>
              <label className="block text-slate-800 font-semibold mb-1">Ghi chú</label>
              <input
                className="w-full border rounded-lg px-3 h-11 text-slate-900 placeholder:text-slate-500"
                placeholder="Thời gian, lưu ý…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="pt-2">
              <button
                onClick={saveService}
                className="w-full md:w-auto px-5 h-11 rounded-lg bg-slate-900 text-white hover:opacity-90"
              >
                Lưu dịch vụ
              </button>
            </div>
          </div>

          {/* Cột phải: preview + nút upload ở giữa phía dưới */}
          <div className="flex flex-col">
            <label className="block text-slate-800 font-semibold mb-1">Hình ảnh</label>

            <div className="border rounded-xl h-[260px] flex items-center justify-center bg-slate-50 overflow-hidden">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt="preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-slate-500 flex flex-col items-center">
                  <ImagePlus className="w-9 h-9 mb-2" />
                  <div className="font-medium">Chưa có hình</div>
                  <div className="text-xs">Vui lòng tải ảnh để hiển thị ngoài public</div>
                </div>
              )}
            </div>

            {/* Nút gradient đặt giữa phía dưới */}
            <div className="mt-3 flex justify-center">
              <button
                onClick={onPickImage}
                disabled={uploading}
                className="inline-flex items-center gap-2 px-4 h-11 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white disabled:opacity-60"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Đang tải {progress}%
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-4 h-4" /> + Thêm hình ảnh
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileChange}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Danh sách dịch vụ */}
      <div className="bg-white border border-rose-100 rounded-xl p-4 shadow-sm">
        <div className="font-bold text-xl mb-4 text-slate-900">Danh sách dịch vụ</div>

        {loading ? (
          <div className="text-slate-700">Đang tải…</div>
        ) : filtered.length === 0 ? (
          <div className="text-slate-600">Chưa có dịch vụ nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-rose-50 text-slate-800">
                  <th className="px-3 py-2 text-left">Hình</th>
                  <th className="px-3 py-2 text-left">Tên dịch vụ</th>
                  <th className="px-3 py-2 text-left">Giá</th>
                  <th className="px-3 py-2 text-left">Ghi chú</th>
                  <th className="px-3 py-2 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-t">
                    <td className="px-3 py-2">
                      {s.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={s.imageUrl}
                          alt={s.name}
                          className="w-14 h-14 rounded-lg object-cover border"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-slate-100 border flex items-center justify-center text-slate-400">
                          <ImagePlus className="w-5 h-5" />
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 font-semibold text-slate-900">{s.name}</td>
                    <td className="px-3 py-2 text-slate-800">{fmtVND(s.price)}</td>
                    <td className="px-3 py-2 text-slate-800">{s.note || "—"}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-center">
                        <button
                          onClick={() => removeService(s.id)}
                          className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-600"
                          title="Xóa dịch vụ"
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
    </div>
  );
}