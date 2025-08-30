"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Lottie from "lottie-react";
import { ShoppingCart } from "lucide-react";

import cartAnim from "../../../public/cart.json";
import { auth, db } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, getDocs, query, orderBy, limit as qlimit } from "firebase/firestore";

/* helpers */
const overlay = { initial:{opacity:0}, animate:{opacity:1}, exit:{opacity:0} };
const pop = { initial:{scale:.97,opacity:0,y:10}, animate:{scale:1,opacity:1,y:0}, exit:{scale:.98,opacity:0,y:10}, transition:{type:"spring",stiffness:260,damping:24} };

function Pagination({ page,totalPages,onChange,className="" }) {
  if (totalPages<=1) return null;
  const base=[]; const win=1;
  for(let p=1;p<=totalPages;p++){ const isEdge=p===1||p===totalPages; const near=Math.abs(p-page)<=win; if(isEdge||near) base.push(p); }
  const list=[]; for(let i=0;i<base.length;i++){ list.push(base[i]); if(i<base.length-1 && base[i+1]-base[i]>1) list.push("…"); }
  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <button disabled={page<=1} onClick={()=>onChange(page-1)} className="px-3 py-1.5 rounded-full border border-rose-100 bg-white text-sm disabled:opacity-50">← Trước</button>
      {list.map((it,i)=> it==="…" ? <span key={`d-${i}`} className="px-2 text-slate-400 select-none">…</span> :
        <button key={it} onClick={()=>onChange(it)} className={it===page? "px-3 py-1.5 rounded-full btn-primary text-sm":"px-3 py-1.5 rounded-full border border-rose-100 bg-white text-sm hover:bg-rose-50"}>{it}</button>)}
      <button disabled={page>=totalPages} onClick={()=>onChange(page+1)} className="px-3 py-1.5 rounded-full border border-rose-100 bg-white text-sm disabled:opacity-50">Sau →</button>
    </div>
  );
}

function ProductCard({ item, onBuy }) {
  return (
    <div className="card overflow-hidden hover:shadow-md transition">
      <div className="aspect-[4/3] bg-gradient-to-br from-rose-50 to-pink-50 grid place-items-center">
        <div className="text-slate-500 text-sm px-3 text-center">Hình sản phẩm</div>
      </div>
      <div className="p-3">
        <div className="font-semibold text-ink">{item.name}</div>
        <div className="text-sm text-slate-600 mt-0.5">{item.brand || "—"}</div>
        <div className="mt-2 font-bold text-rose-600">{(item.price || 0).toLocaleString()}đ</div>
        <button onClick={()=>onBuy(item)} className="mt-3 w-full text-sm rounded-full btn-primary py-2 active:scale-[.98]">Mua ngay</button>
      </div>
    </div>
  );
}

function CheckoutModal({ open, onClose, cart }) {
  const [info,setInfo]=useState({name:"",email:"",phone:"",address:""}); const [method,setMethod]=useState("vietqr");
  const subTotal=useMemo(()=> cart.reduce((s,it)=>s+(it.price||0)*(it.qty||1),0),[cart]);
  const todayKey=useMemo(()=>{ const d=new Date(); return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getDate()).padStart(2,"0")}`;},[]);
  const qrUrl=useMemo(()=>{ const bank="970407",acc="19070002035013",name=encodeURIComponent("TRUONG THI THANH NHA"); const amount=Math.max(0,subTotal||0), msg=encodeURIComponent(`YAYA_HD_${todayKey}`); return `https://img.vietqr.io/image/${bank}-${acc}-compact.png?amount=${amount}&addInfo=${msg}&accountName=${name}`;},[subTotal,todayKey]);

  const placeOrder=async()=>{ if(!cart.length) return alert("Giỏ hàng trống."); if(!info.name.trim()||!info.phone.trim()||!info.address.trim()) return alert("Vui lòng nhập Họ tên, SĐT, Địa chỉ.");
    alert("Bạn đã đặt hàng thành công! (demo)"); onClose(true);
  };

  return (
    <AnimatePresence>
      {open&&(
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center" {...overlay}>
          <div className="absolute inset-0 bg-black/40" onClick={()=>onClose(false)}/>
          <motion.div className="relative w-[96vw] max-w-5xl" {...pop}>
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-rose-100 max-h-[90vh]">
              <div className="grid md:grid-cols-2 gap-0">
                <div className="p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center overflow-hidden">
                      <Lottie animationData={cartAnim} loop style={{width:52,height:52}}/>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">Thanh toán</h3>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Giỏ hàng của bạn</h4>
                    <div className="border rounded-xl overflow-hidden">
                      {cart.map((it,idx)=>(
                        <div key={idx} className="flex items-center justify-between px-3 py-2 border-b last:border-0">
                          <div className="text-sm text-slate-700">{it.name}</div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm px-2 rounded border">{it.qty||1}x</span>
                            <div className="w-24 text-right">{(it.price||0).toLocaleString()}đ</div>
                          </div>
                        </div>
                      ))}
                      <div className="px-3 py-2 text-right text-sm bg-rose-50">Tổng tiền: <b>{(subTotal||0).toLocaleString()}đ</b></div>
                    </div>
                  </div>
                </div>

                <div className="p-6 md:p-8 bg-rose-50/40 border-l border-rose-100">
                  <h4 className="font-medium mb-2">Hình thức thanh toán</h4>
                  <div className="space-y-2 mb-4">
                    <label className="flex items-center gap-2"><input type="radio" checked={method==="vietqr"} onChange={()=>setMethod("vietqr")}/> Quét VietQR</label>
                    <label className="flex items-center gap-2"><input type="radio" checked={method==="cod"} onChange={()=>setMethod("cod")}/> Thanh toán khi nhận (COD)</label>
                  </div>

                  {method==="vietqr" && (
                    <div className="mb-4 p-4 border rounded-xl bg-white">
                      <div className="text-sm font-medium text-slate-700 mb-3 text-center">Quét mã để thanh toán:</div>
                      <div className="flex justify-center"><img src={qrUrl} alt="VietQR" className="w-64 h-auto rounded-lg bg-white shadow"/></div>
                      <div className="text-xs text-slate-700 mt-3 text-center"><span className="font-semibold">Techcombank</span> • STK: <b>19070002035013</b> • Chủ TK: <b>TRƯƠNG THI THANH NHÃ</b></div>
                    </div>
                  )}

                  <h4 className="font-medium mb-2">Thông tin giao hàng</h4>
                  <div className="grid gap-3">
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Họ tên" value={info.name} onChange={(e)=>setInfo(s=>({...s,name:e.target.value}))}/>
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Email (tuỳ chọn)" type="email" value={info.email} onChange={(e)=>setInfo(s=>({...s,email:e.target.value}))}/>
                    <input className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Số điện thoại" value={info.phone} onChange={(e)=>setInfo(s=>({...s,phone:e.target.value}))}/>
                    <textarea rows={3} className="rounded-xl border border-rose-100 px-3 py-2.5" placeholder="Địa chỉ" value={info.address} onChange={(e)=>setInfo(s=>({...s,address:e.target.value}))}/>
                  </div>

                  <div className="flex gap-3 mt-4">
                    <button onClick={()=>onClose(false)} className="flex-1 rounded-xl border border-rose-200 py-2.5">Huỷ</button>
                    <button onClick={placeOrder} className="flex-1 btn-primary rounded-xl py-2.5">ĐẶT HÀNG</button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function ProductsPage(){
  const [all,setAll]=useState([]); const [qStr,setQStr]=useState(""); const [brand,setBrand]=useState(""); const [page,setPage]=useState(1); const perPage=12;
  const [cart,setCart]=useState([]); const [showCheckout,setShowCheckout]=useState(false);

  useEffect(()=>{ const un=onAuthStateChanged(auth,()=>{}); return ()=>un(); },[]);
  useEffect(()=>{ (async()=>{ try{
    const col=collection(db,"products"); const q=query(col,orderBy("createdAt","desc"), qlimit(200)); const snap=await getDocs(q);
    const list=snap.docs.map(d=>({id:d.id,...d.data()}));
    if(list.length){ setAll(list.map((p,idx)=>({ id:p.id, sku:p.sku||`SKU-${idx+1}`, name:p.name||"Sản phẩm", brand:p.brand||"Khác", price:Number(p.price)||0 }))); }
    else{ const demo=Array.from({length:36}).map((_,i)=>({ id:`demo-${i+1}`, sku:`SKU-${i+1}`, name:`Sản phẩm demo ${i+1}`, brand:["OPI","Kodi","DND","Niko"][i%4], price:45000+(i%5)*5000 })); setAll(demo); }
  }catch(e){ console.warn("Load products error:",e); }})(); },[]);

  const filtered=useMemo(()=>{ const k=qStr.trim().toLowerCase(); return all.filter(p=>{ const okBrand=!brand||p.brand?.toLowerCase()===brand.toLowerCase(); const okKey=!k||p.name?.toLowerCase().includes(k)||p.brand?.toLowerCase().includes(k)||p.sku?.toLowerCase().includes(k); return okBrand&&okKey; }); },[all,qStr,brand]);
  const totalPages=Math.max(1,Math.ceil(filtered.length/perPage)); const pageItems=filtered.slice((page-1)*perPage, (page-1)*perPage+perPage);
  const buyNow=(item)=>{ setCart([{...item,qty:1}]); setShowCheckout(true); };
  const brands=useMemo(()=>{ const s=new Set(all.map(p=>String(p.brand||"").trim()).filter(Boolean)); return Array.from(s); },[all]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-3xl font-black text-ink">Hàng hoá</h1>
        <div className="flex gap-2">
          <div className="relative">
            <input value={qStr} onChange={(e)=>{ setPage(1); setQStr(e.target.value); }} placeholder="Tìm theo tên / thương hiệu / mã hàng…"
              className="w-72 rounded-full pl-11 pr-4 py-2.5 bg-white border border-rose-100 outline-none focus:ring-2 focus:ring-rose-200 text-slate-700"/>
            <svg className="w-5 h-5 text-slate-400 absolute left-3.5 top-2.5" viewBox="0 0 24 24" fill="none"><path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/></svg>
          </div>
          <select value={brand} onChange={(e)=>{ setPage(1); setBrand(e.target.value); }} className="rounded-full border border-rose-100 px-3 py-2.5 bg-white text-slate-700">
            <option value="">Tất cả thương hiệu</option>
            {brands.map(b=><option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {pageItems.map(p=> <ProductCard key={p.id} item={p} onBuy={buyNow}/>)}
      </div>

      <Pagination className="mt-8" page={page} totalPages={totalPages} onChange={setPage}/>
      <button onClick={()=>setShowCheckout(true)} className="fixed bottom-6 right-6 rounded-full shadow-lg btn-primary px-4 py-3 flex items-center gap-2">
        <ShoppingCart className="w-4 h-4"/><span>Thanh toán</span>
      </button>

      <CheckoutModal open={showCheckout} onClose={()=>setShowCheckout(false)} cart={cart}/>
    </div>
  );
}