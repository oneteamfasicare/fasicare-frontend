# Fasicare Service Desk - Frontend

Frontend application สำหรับระบบแจ้งซ่อมและบริการหลังการขาย Fasicare Service Desk

## 🚀 Tech Stack

- **HTML5** + **CSS3** + **JavaScript (Vanilla)**
- **Styling:** Tailwind CSS (CDN)
- **Icons:** Font Awesome
- **HTTP Client:** Axios (CDN)
- **Deployment:** Cloudflare Pages

---

## 📁 Project Structure

```
frontend/
├── *.html                    # 54 HTML pages
├── js/
│   ├── config.js            # API URL configuration (auto-detect)
│   ├── url-helpers.js       # File URL resolver
│   ├── role-auth.js         # Authentication helpers
│   └── responsive-nav.js    # Navigation component
├── css/
│   └── styles.css           # Custom styles
└── assets/
    └── images/              # Images and icons
```

---

## 🔧 Configuration

### API URL Auto-Detection (`js/config.js`)

Frontend จะ detect environment อัตโนมัติ:

```javascript
// Development
if (hostname === 'localhost' || hostname === '127.0.0.1')
  → API_URL = 'http://localhost:3000/api'

// Sandbox (Testing)
if (hostname.includes('sandbox.novita.ai'))
  → API_URL = 'https://3000-xxx.sandbox.novita.ai/api'

// Production
else
  → API_URL = 'https://api.fasicarefsd.com/api'
```

### ⚠️ สำคัญ: Production API URL

ก่อน deploy production ต้องอัปเดต `js/config.js`:

```javascript
PRODUCTION_API_URL: 'https://your-backend-url.onrender.com/api'
```

---

## 🚀 Local Development

### Option 1: Python HTTP Server
```bash
cd frontend
python3 -m http.server 8080
```

เปิด: http://localhost:8080

### Option 2: Node.js HTTP Server
```bash
npx http-server -p 8080
```

### Option 3: VS Code Live Server
- Install "Live Server" extension
- Right-click `index.html` → Open with Live Server

---

## 🌐 Pages

### Public Pages:
- **Login:** `login.html`
- **Ticket Tracking:** `track.html`
- **Survey:** `survey.html`

### Authenticated Pages:
- **Dashboard:** `index.html`
- **Tickets:** `requisitions.html`
- **Ticket Detail:** `ticket-detail.html`
- **Requisitions:** `requisition-detail.html`
- **Admin KPI:** `admin-kpi.html`
- ... และอีก 40+ หน้า

---

## 🚀 Deployment to Cloudflare Pages

### Method 1: Wrangler CLI (แนะนำ)

```bash
# Install Wrangler
npm install -g wrangler

# Login
npx wrangler login

# Create project
cd frontend
npx wrangler pages project create fasicarefsd --production-branch main

# Deploy
npx wrangler pages deploy . --project-name fasicarefsd

# Add custom domain
npx wrangler pages domain add fasicarefsd.com --project-name fasicarefsd
```

### Method 2: Dashboard UI

1. เข้า https://dash.cloudflare.com
2. **Workers & Pages** → **Create application**
3. **Pages** → **Upload assets**
4. Upload `frontend/` folder (select all files)
5. Project name: `fasicarefsd`
6. Deploy

---

## 🔗 URLs

### Development:
- Frontend: http://localhost:8080
- Backend API: http://localhost:3000/api

### Sandbox (Testing):
- Frontend: https://8080-xxx.sandbox.novita.ai
- Backend API: https://3000-xxx.sandbox.novita.ai/api

### Production:
- Frontend: https://fasicarefsd.com
- Backend API: https://api.fasicarefsd.com/api

---

## 📦 Dependencies (CDN)

ทุกไฟล์ใช้ CDN ไม่ต้อง npm install:

```html
<!-- Tailwind CSS -->
<script src="https://cdn.tailwindcss.com"></script>

<!-- Font Awesome -->
<link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">

<!-- Axios -->
<script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>

<!-- SweetAlert2 -->
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
```

---

## 🔐 Authentication

- **Token Storage:** `localStorage`
- **Token Key:** `authToken`
- **Auto Redirect:** Unauthorized → `/login.html`

### Login Credentials (Demo):
```
Username: admin
Password: Fasicare@2024
```

---

## 🎨 Styling

- **Framework:** Tailwind CSS
- **Custom CSS:** `css/styles.css`
- **Responsive:** Mobile-first design
- **Theme:** ฟ้า-เทา professional

---

## 🧪 Testing

### Manual Testing:
1. เปิด `/login.html`
2. Login ด้วย `admin / Fasicare@2024`
3. ตรวจสอบ Dashboard โหลด
4. ทดสอบ navigation ทุกหน้า
5. ตรวจสอบ API calls ใน Network tab

### Browser Console:
```javascript
// ดู API URL
console.log(CONFIG.API_URL);

// Test API
fetch(CONFIG.API_URL + '/health')
  .then(r => r.json())
  .then(console.log);
```

---

## ⚠️ Important Notes

### 1. CORS Configuration
Backend ต้อง whitelist frontend domain:
```javascript
// backend/src/server.js
const allowedOrigins = [
  'https://fasicarefsd.com'  // Add this
];
```

### 2. File Uploads
ทุกไฟล์ upload จะ serve จาก backend:
```
https://api.fasicarefsd.com/uploads/tickets/image.jpg
```

### 3. API Authentication
ทุก request ต้องมี header:
```
Authorization: Bearer <jwt-token>
```

---

## 🐛 Troubleshooting

### API 404 Error:
```javascript
// ตรวจสอบ API_URL
console.log(CONFIG.API_URL);

// ควรเป็น: https://api.fasicarefsd.com/api
// ไม่ใช่: https://api.fasicarefsd.com (ขาด /api)
```

### CORS Error:
- ตรวจสอบ Backend CORS settings
- ต้อง allow frontend domain

### Images Not Loading:
- ตรวจสอบว่าใช้ `resolveFileUrl()` หรือ `resolveUploadUrl()`
- รูปต้องเป็น full URL: `https://api.../uploads/...`

---

## 📊 Performance

- **Cloudflare CDN:** Global edge caching
- **Load Time:** < 2 seconds
- **Lighthouse Score:** 90+ (expected)

---

## 🔗 Related

- **Backend Repository:** [fasicare-backend](../backend/)
- **API Documentation:** See backend README
- **Deployment Guide:** See root DEPLOYMENT.md

---

## 📝 License

Proprietary - Fasicare Service Desk

---

## 👥 Support

For issues: kaekitiphoom@gmail.com
