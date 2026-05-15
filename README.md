# 🚀 Rocket Scanner

Stock screener พร้อม real-time data, RSI alerts, chart กราฟ และ Portfolio tracker

## Features
- 📊 Real-time data จาก Yahoo Finance (ไม่ต้อง API key)
- 📈 Price Chart ดูกราฟ 1wk / 1mo / 3mo / 6mo / 1y
- 🔔 RSI & Price Alert + Browser Notification
- 💼 Portfolio tracker คำนวณ P&L อัตโนมัติ
- 📌 Watchlist บันทึกหุ้นที่สนใจ
- 🔄 Auto-refresh ทุก 60 วินาที
- 📱 Mobile-friendly

## วิธี Deploy บน Vercel (ฟรี 100%)

### ขั้นตอน

**1. สร้าง GitHub repo**
```bash
cd rocket-scanner
git init
git add .
git commit -m "init: rocket scanner"
```

ไปที่ https://github.com/new → สร้าง repo ชื่อ `rocket-scanner`

```bash
git remote add origin https://github.com/YOUR_USERNAME/rocket-scanner.git
git branch -M main
git push -u origin main
```

**2. Deploy บน Vercel**
- ไปที่ https://vercel.com → Login ด้วย GitHub
- กด "Add New Project"
- เลือก repo `rocket-scanner`
- กด Deploy → รอ ~2 นาที ✅

**3. เสร็จ!**
ได้ URL เช่น `https://rocket-scanner.vercel.app`

---

## Run ในเครื่อง (Development)

```bash
npm install
npm run dev
```

เปิด http://localhost:3000

---

## หมายเหตุ
- Yahoo Finance มี rate limit ถ้า refresh เร็วเกินไปอาจ error ชั่วคราว
- ข้อมูลราคาอาจ delay 15-20 นาที (Yahoo Finance free tier)
- RSI คำนวณจาก 30-day historical data (14-period)
- Support/Resistance = 20-day low/high

## Tech Stack
- Next.js 14 (App Router)
- yahoo-finance2
- Recharts
- localStorage สำหรับ Portfolio, Watchlist, Alerts
