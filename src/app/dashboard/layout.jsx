"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Boxes,
  CalendarDays,
  ShoppingCart,
  Receipt,
  Users2,
  Clock3,
  BarChart3,
  LogOut,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import { auth, db } from "../../lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [openSidebar, setOpenSidebar] = useState(true);
  const [openServiceGroup, setOpenServiceGroup] = useState(
    // tự mở nếu đang ở services/supplies
    pathname?.startsWith("/dashboard/services") || pathname?.startsWith("/dashboard/supplies")
  );

  useEffect(() => {
    const un = onAuthStateChanged(auth, async (u) => {
      try {
        if (!u) {
          router.replace("/");
          return;
        }
        const snap = await getDoc(doc(db, "customers", u.uid));
        const role = snap.exists() ? snap.data()?.role : undefined;
        if (role !== "admin") {
          alert("Bạn không có quyền truy cập trang quản trị.");
          router.replace("/");
        } else {
          setIsAdmin(true);
        }
      } finally {
        setChecking(false);
      }
    });
    return () => un();
  }, [router]);

  const logout = async () => {
    try {
      await signOut(auth);
    } finally {
      router.replace("/");
    }
  };

  if (checking || !isAdmin) {
    return (
      <div className="min-h-screen grid place-items-center text-slate-800">
        Đang kiểm tra quyền truy cập…
      </div>
    );
  }

  /** Helper cho item active */
  const isActive = (href) =>
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname?.startsWith(href);

  return (
    <div className="min-h-screen bg-rose-50/40">
      {/* SIDEBAR */}
      <aside
        className={`fixed z-40 top-0 left-0 h-full bg-white border-r border-rose-100 transition-all ${
          openSidebar ? "w-72" : "w-0 md:w-72"
        } overflow-hidden`}
      >
        {/* Topbar trong sidebar */}
        <div className="px-4 h-16 flex items-center justify-between border-b border-rose-100">
          {/* Bỏ chữ “Yaya Nail Admin” như yêu cầu */}
          <div className="font-semibold text-slate-900">Menu</div>
          <button
            className="md:hidden p-2 rounded-lg hover:bg-rose-50"
            onClick={() => setOpenSidebar(false)}
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* NAV */}
        <nav className="p-2">
          <NavItem
            href="/dashboard"
            icon={Home}
            label="Dashboard"
            active={isActive("/dashboard")}
          />

          {/* Nhóm: Dịch vụ & Phụ liệu */}
          <button
            onClick={() => setOpenServiceGroup((s) => !s)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg mb-1 text-sm ${
              pathname?.startsWith("/dashboard/services") ||
              pathname?.startsWith("/dashboard/supplies")
                ? "bg-rose-50 text-rose-600"
                : "text-slate-800 hover:bg-rose-50"
            }`}
          >
            <span className="flex items-center gap-3">
              <Boxes className="w-5 h-5" />
              Dịch vụ & Phụ liệu
            </span>
            {openServiceGroup ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
          {openServiceGroup && (
            <div className="ml-10 mb-2 space-y-1">
              <SubItem
                href="/dashboard/services"
                label="Dịch vụ"
                active={isActive("/dashboard/services")}
              />
              <SubItem
                href="/dashboard/supplies"
                label="Phụ liệu"
                active={isActive("/dashboard/supplies")}
              />
            </div>
          )}

          <NavItem
            href="/dashboard/appointments"
            icon={CalendarDays}
            label="Đặt hẹn"
            active={isActive("/dashboard/appointments")}
          />
          <NavItem
            href="/dashboard/sales"
            icon={ShoppingCart}
            label="Bán hàng"
            active={isActive("/dashboard/sales")}
          />
          <NavItem
            href="/dashboard/invoices"
            icon={Receipt}
            label="Hóa đơn"
            active={isActive("/dashboard/invoices")}
          />
          <NavItem
            href="/dashboard/customers"
            icon={Users2}
            label="Khách hàng"
            active={isActive("/dashboard/customers")}
          />
          <NavItem
            href="/dashboard/history"
            icon={Clock3}
            label="Lịch sử"
            active={isActive("/dashboard/history")}
          />
          <NavItem
            href="/dashboard/analytics"
            icon={BarChart3}
            label="Thống kê"
            active={isActive("/dashboard/analytics")}
          />

          {/* Logout */}
          <div className="p-3 border-t border-rose-100 mt-2">
            <button
              onClick={logout}
              className="w-full flex items-center gap-2 justify-center rounded-lg py-2 text-sm
                         bg-gradient-to-r from-rose-100 to-amber-100 text-slate-900 border border-rose-200 hover:opacity-90"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </button>
          </div>
        </nav>
      </aside>

      {/* HEADER */}
      <header className="sticky top-0 z-30 md:pl-72 bg-white/80 backdrop-blur border-b border-rose-100">
        <div className="h-16 px-4 flex items-center justify-between">
          {/* Toggle mobile */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-rose-50"
            onClick={() => setOpenSidebar(true)}
            aria-label="Open sidebar"
          >
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path
                d="M3 6h18M3 12h18M3 18h18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>

          {/* Logo giữa header */}
          <div className="absolute left-1/2 -translate-x-1/2">
            <Link href="/" className="inline-flex items-center" title="Về trang chủ">
              {/* Dùng next/image nếu muốn tối ưu; file public/logo.png */}
              <Image
                src="/logo.png"
                alt="Yaya Nail"
                width={140}
                height={40}
                priority
                className="object-contain"
              />
            </Link>
          </div>

          {/* Chỗ trống để cân đối layout */}
          <div className="w-[22px]" />
        </div>
      </header>

      {/* CONTENT */}
      <main className="md:pl-72 p-4">{children}</main>
    </div>
  );
}

/* ---------------------------------- UI parts ---------------------------------- */

function NavItem({ href, icon: Icon, label, active }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 px-3 py-2 rounded-lg mb-1 text-sm font-medium ${
        active ? "bg-rose-50 text-rose-600" : "text-slate-800 hover:bg-rose-50"
      }`}
    >
      <Icon className="w-5 h-5" />
      {label}
    </Link>
  );
}

function SubItem({ href, label, active }) {
  return (
    <Link
      href={href}
      className={`block px-3 py-1.5 rounded-lg text-sm ${
        active ? "bg-rose-50 text-rose-600 font-semibold" : "text-slate-800 hover:bg-rose-50"
      }`}
    >
      {label}
    </Link>
  );
}