// src/app/layout.js
import "./globals.css";

export const metadata = {
  title: "Yaya Nail Admin",
  description: "Quản lý salon",
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}