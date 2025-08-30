"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Lottie from "lottie-react";
import { Calendar } from "lucide-react";

import calendarAnim from "../../../public/calendar.json";
import { auth, db } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, getDocs, query, orderBy, limit as qlimit, doc, setDoc, serverTimestamp } from "firebase/firestore";

/* helpers */
const overlay={ initial:{opacity:0}, animate:{opacity:1}, exit:{opacity:0} };
const pop={ initial:{scale:.97,opacity:0,y:10}, animate:{scale:1,opacity:1,y:0}, exit:{scale:.98,opacity:0,y:10}, transition:{type:"spring",stiffness:260,damping:24} };

function ServiceCard({ item, onBook }) {
  return (
    <div className="card overflow-hidden hover:shadow-md transition">
      <div className="aspect-[4/3] bg-gradient-to-br from-rose-50 to-pink-50 grid place-items-center">
        <div className="text-slate-500 text-sm px-3 text-center">Hình dịch vụ</div>
      </div>
      <div className="p-3">
        <div className="font-semibold text-ink">{item.name}</div>
        <div className="text-sm text-slate-600 mt-0.5">{item.desc || "—"}</div>
        <div className="mt-2 font-bold text-rose-600">{(item.price || 0).toLocaleString()}đ</div>
        <button onClick={()=>onBook(item)} className="mt-3 w-full text-sm rounded-full btn-primary py-2 active:scale-[.98]">
          Đặt hẹn
        </button>
      </div>
    </div>
  );
}

function AppointmentModal({ open, onClose, defaultName="", defaultPhone="" }) {
  const [name,setName]=useState(defaultName); const [phone,setPhone]=useState(defaultPhone);
  const [date,setDate]=useState(""); const [time,setTime]=useState(""); const [note,setNote]=useState("");

  useEffect(()=>{ setName(defaultName); setPhone(defaultPhone); },[defaultName,defaultPhone]);

  const save=async()=>{ if(!name.trim()||!phone.trim()||!date.trim()||!time.trim()) return alert("Nhập đủ Họ tên, SĐT, Ngày, Giờ.");
    try{ await setDoc(doc(db,"appointments", crypto?.randomUUID?.()||String(Date.now())),{ customerName:name.trim(), phone:phone.trim(), dateTime:`${date}T${time}`, note:note.trim(), createdAt:serverTimestamp(), status:"pending" }); alert("Đặt hẹn thành công!"); onClose(); }
    catch(e){ alert(`Lỗi: ${e?.message||e}`); }
  };

  return (
    <AnimatePresence>
      {open&&(
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center" {...overlay}>
          <div className="absolute inset-0 bg-black/45" onClick={onClose}/>
          <motion.div className="relative w-[96vw] max-w-3xl" {...pop}>
            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-rose-100">
              <div className="grid md:grid-cols-2">
                <div className="p-6 md:p-8 flex flex-col items-center justify-center">
                  <div className="w-40 h-40 rounded-full bg-rose-50 flex items-center justify-center overflow-hidden">
                    <Lottie animationData={calendarAnim} loop style={{width:150,height:150}}/>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">Đặt lịch hẹn</h3>
                </div>
                <div className="p-6 md:p-8">
                  <div className="grid gap-3">
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Họ tên" value={name} onChange={(e)=>setName(e.target.value)}/>
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Số điện thoại" value={phone} onChange={(e)=>setPhone(e.target.value)}/>
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" type="date" value={date} onChange={(e)=>setDate(e.target.value)}/>
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" type="time" min="08:00" max="17:00" value={time} onChange={(e)=>setTime(e.target.value)}/>
                    <textarea className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Yêu cầu (tuỳ chọn)" rows={3} value={note} onChange={(e)=>setNote(e.target.value)}/>
                    <div className="flex gap-3">
                      <button onClick={onClose} className="flex-1 rounded-xl border border-rose-100 py-2.5">Huỷ</button>
                      <button onClick={save} className="flex-1 btn-primary rounded-xl py-2.5">Đặt hẹn</button>
                    </div>
                  </div>
                </div>
              </div>
              <button onClick={onClose} className="absolute right-2 top-2 text-slate-500 hover:text-slate-700">✕</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function ServicesPage(){
  const [all,setAll]=useState([]); const [qStr,setQStr]=useState(""); const [open,setOpen]=useState(false);
  const [prefill,setPrefill]=useState({name:"",phone:""});

  useEffect(()=>{ const un=onAuthStateChanged(auth,()=>{}); return ()=>un(); },[]);
  useEffect(()=>{ (async()=>{ try{
    const col=collection(db,"services"); const q=query(col,orderBy("createdAt","desc"), qlimit(200)); const snap=await getDocs(q);
    const list=snap.docs.map(d=>({id:d.id,...d.data()}));
    if(list.length){ setAll(list.map(s=>({ id:s.id, name:s.name||"Dịch vụ", desc:s.desc||"", price:Number(s.price)||0 }))); }
    else{ // demo
      setAll([
        { id:"s1", name:"Sơn gel cơ bản", desc:"Màu basic, nhanh gọn", price:70000 },
        { id:"s2", name:"Đắp bột ombre", desc:"Hoạ tiết nổi bật", price:180000 },
        { id:"s3", name:"Vẽ họa tiết cao cấp", desc:"Custom design", price:250000 },
      ]);
    }
  }catch(e){ console.warn("Load services error:",e); }})(); },[]);

  const filtered = useMemo(()=>{ const k=qStr.trim().toLowerCase(); if(!k) return all; return all.filter(s=> (s.name||"").toLowerCase().includes(k) || (s.desc||"").toLowerCase().includes(k)); },[all,qStr]);

  const onBook=(svc)=>{ setPrefill({name:"",phone:""}); setOpen(true); };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-3xl font-black text-ink">Dịch vụ</h1>
        <div className="relative">
          <input value={qStr} onChange={(e)=>setQStr(e.target.value)} placeholder="Tìm dịch vụ…"
            className="w-72 rounded-full pl-11 pr-4 py-2.5 bg-white border border-rose-100 outline-none focus:ring-2 focus:ring-rose-200 text-slate-700"/>
          <svg className="w-5 h-5 text-slate-400 absolute left-3.5 top-2.5" viewBox="0 0 24 24" fill="none"><path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/></svg>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {filtered.map(s=> <ServiceCard key={s.id} item={s} onBook={onBook}/>)}
      </div>

      <AppointmentModal open={open} onClose={()=>setOpen(false)} defaultName={prefill.name} defaultPhone={prefill.phone}/>
    </div>
  );
}