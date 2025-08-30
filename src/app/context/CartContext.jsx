"use client";

import { createContext, useContext, useState } from "react";

// Tạo context
const CartContext = createContext();

// Provider bọc quanh toàn bộ app
export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);

  // Thêm sản phẩm vào giỏ
  const addToCart = (item) => {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: (copy[idx].qty || 1) + 1 };
        return copy;
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  // Xoá sản phẩm
  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((x) => x.id !== id));
  };

  // Cập nhật số lượng
  const updateQty = (id, qty) => {
    setCart((prev) =>
      prev.map((x) =>
        x.id === id ? { ...x, qty: Math.max(1, qty) } : x
      )
    );
  };

  // Xoá hết
  const clearCart = () => setCart([]);

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, updateQty, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

// Hook để dùng trong component
export function useCart() {
  return useContext(CartContext);
}