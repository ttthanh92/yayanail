"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  setDoc,
  doc,
  deleteDoc,
  getDoc,
} from "firebase/firestore";
import { PlusCircle, Trash2, Search } from "lucide-react";

function formatCurrency(v) {
  return (v || 0).toLocaleString("vi-VN") + "đ";
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [newProduct, setNewProduct] = useState({
    name: "",
    price: "",
    stock: "",
    note: "",
  });

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, "products"));
        setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const addProduct = async () => {
    const name = newProduct.name.trim();
    const price = parseInt(newProduct.price || "0", 10);
    const stock = parseInt(newProduct.stock || "0", 10);
    const note = newProduct.note.trim();

    if (!name) {
      alert("Vui lòng nhập tên sản phẩm!");
      return;
    }
    try {
      const ref = doc(db, "products", name);
      const exists = await getDoc(ref);
      if (exists.exists()) {
        alert("Tên sản phẩm đã tồn tại.");
        return;
      }
      await setDoc(ref, { name, price, stock, note, createdAt: new Date() });
      setProducts((prev) => [...prev, { id: name, name, price, stock, note }]);
      setNewProduct({ name: "", price: "", stock: "", note: "" });
      alert("Đã thêm sản phẩm.");
    } catch (e) {
      console.warn(e);
      alert("Lỗi thêm sản phẩm.");
    }
  };

  const removeProduct = async (id) => {
    if (!confirm("Bạn có chắc muốn xóa sản phẩm này?")) return;
    try {
      await deleteDoc(doc(db, "products", id));
      setProducts((s) => s.filter((c) => c.id !== id));
    } catch (e) {
      alert("Lỗi xóa sản phẩm.");
      console.warn(e);
    }
  };

  const filtered = products.filter((p) =>
    (p.name || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-rose-600 to-fuchsia-600 bg-clip-text text-transparent">
          Phụ liệu / Sản phẩm
        </h1>
      </div>

      {/* Search */}
      <div className="flex gap-3 items-center mb-6">
        <div className="flex items-center gap-2 bg-white rounded-lg px-3 h-11 border border-slate-200 w-full sm:w-[420px]">
          <Search className="w-4 h-4 text-slate-600" />
          <input
            placeholder="Tìm sản phẩm…"
            className="flex-1 outline-none text-sm text-slate-900 placeholder:text-slate-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Add form */}
      <div className="bg-white border border-rose-100 rounded-xl p-4 mb-8 shadow-sm">
        <h2 className="font-semibold text-lg mb-3 flex items-center gap-2 text-slate-900">
          <PlusCircle className="w-5 h-5 text-rose-600" /> Thêm sản phẩm mới
        </h2>
        <div className="grid sm:grid-cols-4 gap-3">
          <input
            className="border rounded-lg px-3 h-11 text-slate-900"
            placeholder="Tên sản phẩm"
            value={newProduct.name}
            onChange={(e) =>
              setNewProduct({ ...newProduct, name: e.target.value })
            }
          />
          <input
            type="number"
            className="border rounded-lg px-3 h-11 text-slate-900"
            placeholder="Giá"
            value={newProduct.price}
            onChange={(e) =>
              setNewProduct({ ...newProduct, price: e.target.value })
            }
          />
          <input
            type="number"
            className="border rounded-lg px-3 h-11 text-slate-900"
            placeholder="Số lượng tồn"
            value={newProduct.stock}
            onChange={(e) =>
              setNewProduct({ ...newProduct, stock: e.target.value })
            }
          />
          <input
            className="border rounded-lg px-3 h-11 text-slate-900"
            placeholder="Ghi chú"
            value={newProduct.note}
            onChange={(e) =>
              setNewProduct({ ...newProduct, note: e.target.value })
            }
          />
        </div>
        <button
          onClick={addProduct}
          className="mt-3 px-4 h-11 bg-gradient-to-r from-rose-600 to-fuchsia-600 text-white rounded-lg hover:opacity-90"
        >
          ➕ Lưu sản phẩm
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-rose-100 rounded-xl p-4 shadow-sm">
        <h2 className="font-bold text-xl mb-4 text-slate-900">Danh sách sản phẩm</h2>
        {loading ? (
          <p className="text-slate-900">Đang tải...</p>
        ) : filtered.length === 0 ? (
          <p className="text-slate-900">Không có sản phẩm nào.</p>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-rose-50 text-slate-900 text-left">
                <th className="p-3">Tên sản phẩm</th>
                <th className="p-3">Giá</th>
                <th className="p-3">Tồn kho</th>
                <th className="p-3">Ghi chú</th>
                <th className="p-3 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="text-slate-900">
              {filtered.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="p-3 font-semibold">{p.name}</td>
                  <td className="p-3">{formatCurrency(p.price)}</td>
                  <td className="p-3">{p.stock ?? 0}</td>
                  <td className="p-3">
                    {p.note ? (
                      p.note
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    <button
                      onClick={() => removeProduct(p.id)}
                      className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-600"
                      title="Xóa sản phẩm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}