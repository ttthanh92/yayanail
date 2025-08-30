"use client";
import { useState } from "react";
import { Bell, ChevronRight } from "lucide-react";
import Link from "next/link";
import useNotifications from "./useNotifications";

export default function Notifications() {
  const { loading, items, count } = useNotifications();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(s=>!s)}
        className="relative p-2 rounded-xl border border-rose-200 hover:bg-rose-50"
        title="Thông báo quan trọng trong ngày"
      >
        <Bell className="w-5 h-5 text-rose-600" />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 inline-flex items-center justify-center
            bg-rose-600 text-white text-[11px] font-bold w-5 h-5 rounded-full">
            {count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[380px] bg-white border border-rose-100 rounded-2xl shadow-2xl p-2 z-50">
          <div className="px-2 py-1.5 flex items-center justify-between">
            <div className="font-extrabold text-slate-900">Thông báo</div>
            <button onClick={()=>setOpen(false)} className="text-slate-500 text-sm hover:text-rose-600">Đóng</button>
          </div>
          <div className="max-h-[360px] overflow-auto divide-y">
            {loading && <div className="p-3 text-slate-500">Đang tải…</div>}
            {!loading && items.length===0 && (
              <div className="p-3 text-slate-500">Không có thông báo nào.</div>
            )}
            {items.map((it,idx)=>(
              <Link
                key={idx}
                href={it.href||"#"}
                className="flex items-start gap-3 p-3 hover:bg-rose-50 rounded-xl"
                onClick={()=>setOpen(false)}
              >
                <div className="mt-0.5 w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
                <div className="flex-1">
                  <div className="font-semibold text-slate-900">{it.title}</div>
                  {it.detail && <div className="text-sm text-slate-600">{it.detail}</div>}
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}