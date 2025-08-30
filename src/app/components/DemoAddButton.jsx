"use client";

import { useCart } from "../context/CartContext";

export default function DemoAddButton() {
  const { add, count, subTotal } = useCart();
  return (
    <div className="flex items-center gap-3">
      <button
        className="btn-primary px-4 py-2 rounded-lg"
        onClick={() => add({ id: "demo-1", name: "Sản phẩm demo", price: 65000 })}
      >
        Thêm demo
      </button>
      <span>SP: <b>{count}</b> • Tổng: <b>{subTotal.toLocaleString()}đ</b></span>
    </div>
  );
}