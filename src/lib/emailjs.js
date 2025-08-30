"use client";

import emailjs from "emailjs-com";

const SERVICE = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
const PUB = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;
const TPL_ORDER = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID_ORDER;
const TPL_APPT = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID_APPT;
const TPL_BDAY = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID_BDAY;

let inited = false;
function init() {
  if (!inited && PUB) {
    emailjs.init(PUB);
    inited = true;
  }
}

// Gửi mail đặt hàng
export async function sendOrderEmail(params) {
  init();
  if (!SERVICE || !TPL_ORDER) throw new Error("Thiếu config Order EmailJS");
  return emailjs.send(SERVICE, TPL_ORDER, params);
}

// Gửi mail lịch hẹn
export async function sendAppointmentEmail(params) {
  init();
  if (!SERVICE || !TPL_APPT) throw new Error("Thiếu config Appointment EmailJS");
  return emailjs.send(SERVICE, TPL_APPT, params);
}

// Gửi mail sinh nhật
export async function sendBirthdayEmail(params) {
  init();
  if (!SERVICE || !TPL_BDAY) throw new Error("Thiếu config Birthday EmailJS");
  return emailjs.send(SERVICE, TPL_BDAY, params);
}