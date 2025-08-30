"use client";

import { useEffect } from "react";

/**
 * Chứa mọi provider / init chạy phía client (EmailJS init, Theme, Redux, …).
 * Không render gì khác ngoài {children} để tránh tạo thêm node không cần thiết.
 */
export default function ClientProviders({ children }) {
  // Ví dụ: KHÔNG thao tác DOM trước khi mount
  useEffect(() => {
    // init thứ gì đó nếu cần
  }, []);

  return <>{children}</>;
}