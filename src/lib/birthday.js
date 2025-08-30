// Helpers chung cho email sinh nhật

// dd/mm/yyyy hoặc yyyy-mm-dd -> đối tượng Date (năm hiện tại)
function toDateThisYear(input) {
    if (!input) return null;
    let d;
    if (/^\d{4}-\d{2}-\d{2}/.test(input)) {
      const [y, m, day] = input.split("-").map(Number);
      d = new Date(new Date().getFullYear(), (m || 1) - 1, day || 1);
    } else if (/^\d{2}\/\d{2}\/\d{4}/.test(input)) {
      const [day, m, y] = input.split("/").map(Number);
      d = new Date(new Date().getFullYear(), (m || 1) - 1, day || 1);
    } else {
      const t = new Date(input);
      if (Number.isNaN(t.getTime())) return null;
      d = new Date(new Date().getFullYear(), t.getMonth(), t.getDate());
    }
    return d;
  }
  
  function fmt(d) {
    if (!d) return "—";
    return `${String(d.getDate()).padStart(2,"0")}/${String(d.getMonth()+1).padStart(2,"0")}/${d.getFullYear()}`;
  }
  
  /**
   * Tạo tham số gửi EmailJS cho template sinh nhật.
   * - hotline mặc định: "0944672870" (in đậm trong template)
   * - coupon format: "BDAYddMM-xxxx" (xxxx = 4 số cuối SĐT; nếu thiếu, random 4 ký tự)
   */
  export function buildBdayParams(customer, opts = {}) {
    const name = customer?.name || "Bạn";
    const phone = (customer?.phone || "").trim();
    const last4 = phone.slice(-4) || Math.random().toString(36).slice(2, 6).toUpperCase();
  
    // ngày sinh để hiển thị
    let dobDisplay = "—";
    try {
      const raw = customer?.birthday;
      if (raw) {
        if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
          const [y, m, d] = raw.split("-").map(Number);
          dobDisplay = `${String(d).padStart(2,"0")}/${String(m).padStart(2,"0")}/${y}`;
        } else if (/^\d{2}\/\d{2}\/\d{4}/.test(raw)) {
          dobDisplay = raw;
        } else {
          const d = new Date(raw);
          if (!Number.isNaN(d.getTime())) dobDisplay = fmt(d);
        }
      }
    } catch { /* ignore */ }
  
    // khoảng áp dụng -3 → +3 ngày tính theo NĂM HIỆN TẠI
    const birthThisYear = toDateThisYear(customer?.birthday);
    const from = birthThisYear ? new Date(birthThisYear.getTime() - 3*86400000) : null;
    const to   = birthThisYear ? new Date(birthThisYear.getTime() + 3*86400000) : null;
  
    const coupon = `BDAY${fmt(birthThisYear).slice(0,5).replace("/","")}-${last4}`;
  
    return {
      // các field khớp với template EmailJS
      to_email: customer?.email || "",
      to_name: name,
      customer_name: name,
      dob_display: dobDisplay,
      discount_percent: opts.discountPercent ?? 10,
      coupon_code: coupon,
      valid_from: fmt(from),
      valid_to: fmt(to),
      store_address: opts.storeAddress ?? "116 Phạm Ngũ Lão, Quận 1, TP.HCM",
      hotline: opts.hotline ?? "0944672870",
      booking_url: opts.bookingUrl ?? "https://zalo.me/0944672870",
    };
  }
  
  /** 
   * Kiểm tra SN trong 0..3 ngày tới (cho điều kiện hiển thị / gửi).
   */
  export function daysUntilBirthday0to3(value) {
    if (!value) return null;
    let d;
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
      const [y, m, day] = value.split("-").map(Number);
      d = new Date(y, m - 1, day);
    } else {
      const t = new Date(value);
      if (Number.isNaN(t.getTime())) return null;
      d = t;
    }
    const today = new Date();
    const thisYear = new Date(today.getFullYear(), d.getMonth(), d.getDate());
    if (thisYear < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
      thisYear.setFullYear(today.getFullYear() + 1);
    }
    const diff = (thisYear - today) / 86400000;
    return diff >= 0 && diff <= 3 ? Math.floor(diff) : null;
  }