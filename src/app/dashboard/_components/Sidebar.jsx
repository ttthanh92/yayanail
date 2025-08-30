"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, CalendarClock, ShoppingCart, FileText, Users, History,
  BarChart2, PanelsTopLeft, Scissors, Boxes,
  ChevronDown
} from "lucide-react";
import clsx from "clsx";

const itemCls = (active) =>
  clsx(
    "flex items-center gap-3 rounded-lg px-3 h-10 text-[15px] font-semibold",
    active ? "bg-rose-50 text-rose-600" : "text-slate-700 hover:bg-slate-50"
  );

export default function Sidebar() {
  const pathname = usePathname();
  const is = (p) => pathname === p || pathname.startsWith(p + "/");
  const isGroup = is("/dashboard/services") || is("/dashboard/products");

  return (
    <aside className="w-[260px] shrink-0 border-r bg-white/70 backdrop-blur-md p-3">
      <div className="mb-2 text-xs font-bold tracking-wider text-rose-500">YAYA NAIL SALON & SUPPLY</div>

      <nav className="space-y-1">
        <Link href="/dashboard" className={itemCls(is("/dashboard"))}>
          <Home className="w-4.5 h-4.5" /> Dashboard
        </Link>

        <div className={clsx("rounded-lg", isGroup && "bg-rose-50/60")}>
          <div className={itemCls(isGroup)}>
            <PanelsTopLeft className="w-4.5 h-4.5" />
            Dịch vụ & Phụ liệu
            <ChevronDown className="ml-auto w-4 h-4" />
          </div>
          <div className="pl-8 py-1 space-y-1">
            <Link href="/dashboard/services" className={itemCls(is("/dashboard/services"))}>
              <Scissors className="w-4 h-4" /> Dịch vụ
            </Link>
            <Link href="/dashboard/products" className={itemCls(is("/dashboard/products"))}>
              <Boxes className="w-4 h-4" /> Phụ liệu
            </Link>
          </div>
        </div>

        <Link href="/dashboard/appointments" className={itemCls(is("/dashboard/appointments"))}>
          <CalendarClock className="w-4.5 h-4.5" /> Đặt hẹn
        </Link>
        <Link href="/dashboard/sales" className={itemCls(is("/dashboard/sales"))}>
          <ShoppingCart className="w-4.5 h-4.5" /> Bán hàng
        </Link>
        <Link href="/dashboard/invoices" className={itemCls(is("/dashboard/invoices"))}>
          <FileText className="w-4.5 h-4.5" /> Hóa đơn
        </Link>
        <Link href="/dashboard/customers" className={itemCls(is("/dashboard/customers"))}>
          <Users className="w-4.5 h-4.5" /> Khách hàng
        </Link>
        <Link href="/dashboard/history" className={itemCls(is("/dashboard/history"))}>
          <History className="w-4.5 h-4.5" /> Lịch sử
        </Link>
        <Link href="/dashboard/analytics" className={itemCls(is("/dashboard/analytics"))}>
          <BarChart2 className="w-4.5 h-4.5" /> Thống kê
        </Link>
      </nav>
    </aside>
  );
}