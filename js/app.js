// API Base URL
const API_URL = '/api';

// Current user
let currentUser = null;
let authToken = null;

// File storage
let uploadedImages = []; // Array of { name, type, data (Base64) }
let uploadedVideos = []; // Array of { name, type, data (Base64) }
let uploadedReceiptImages = []; // Array of { name, type, data (Base64) } for receipt images

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  checkAuthStatus();
  setupEventListeners();
});

// Check if user is logged in
function checkAuthStatus() {
  const token = localStorage.getItem('auth_token');
  const user = localStorage.getItem('user');

  if (token && user) {
    authToken = token;
    currentUser = JSON.parse(user);
    showDashboard();
  }
}

// Setup event listeners
function setupEventListeners() {
  // Ticket form
  const ticketForm = document.getElementById('ticket-form');
  if (ticketForm) {
    ticketForm.addEventListener('submit', handleTicketSubmit);
  }

  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }
}

// Show section
function showSection(section) {
  // Hide all sections
  document.getElementById('welcome-section').classList.add('hidden');
  document.getElementById('create-ticket-section').classList.add('hidden');
  document.getElementById('track-ticket-section').classList.add('hidden');
  document.getElementById('login-section').classList.add('hidden');
  document.getElementById('dashboard-section').classList.add('hidden');

  // Show selected section
  if (section === 'welcome') {
    document.getElementById('welcome-section').classList.remove('hidden');
  } else if (section === 'create-ticket') {
    document.getElementById('create-ticket-section').classList.remove('hidden');
  } else if (section === 'track-ticket') {
    document.getElementById('track-ticket-section').classList.remove('hidden');
  } else if (section === 'login') {
    document.getElementById('login-section').classList.remove('hidden');
  } else if (section === 'dashboard') {
    document.getElementById('dashboard-section').classList.remove('hidden');
  }
}

// Handle ticket submission
async function handleTicketSubmit(e) {
  e.preventDefault();

  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData);

  // Add reporter info (assuming customer is reporting)
  data.reporter_name = data.customer_name;
  data.reporter_type = 'customer';

  // Add uploaded files
  if (uploadedImages.length > 0) {
    data.images = uploadedImages;
  }
  
  if (uploadedVideos.length > 0) {
    data.videos = uploadedVideos;
  }
  
  if (uploadedReceiptImages.length > 0) {
    data.receiptImages = uploadedReceiptImages;
  }

  // Show progress modal
  showUploadProgress();

  try {
    // Step 1: Validate (10%)
    await updateProgress(10, 'validate', 'ตรวจสอบข้อมูล...');
    await sleep(100);

    // Step 2: Upload Images (30%)
    if (uploadedImages.length > 0) {
      await updateProgress(30, 'upload-images', `กำลังอัปโหลดรูปภาพ (${uploadedImages.length} ไฟล์)...`);
      await sleep(100);
    } else {
      await updateProgress(30, 'upload-images', 'ไม่มีรูปภาพ');
      await sleep(50);
    }

    // Step 3: Upload Videos (50%)
    if (uploadedVideos.length > 0) {
      await updateProgress(50, 'upload-videos', `กำลังอัปโหลดวิดีโอ (${uploadedVideos.length} ไฟล์)...`);
      await sleep(100);
    } else {
      await updateProgress(50, 'upload-videos', 'ไม่มีวิดีโอ');
      await sleep(50);
    }

    // Step 4: Create Ticket (70%)
    await updateProgress(70, 'create-ticket', 'กำลังสร้าง Ticket...');
    const response = await axios.post(`${API_URL}/tickets/create`, data);

    if (response.data.success) {
      // Step 5: Send Email (90%)
      await updateProgress(90, 'send-email', 'กำลังส่งอีเมลยืนยัน...');
      await sleep(100);

      // Complete (100%)
      await updateProgress(100, 'send-email', 'เสร็จสมบูรณ์!');
      await sleep(200);

      // Hide progress modal
      hideUploadProgress();

      // Store ticket data for popup
      window.currentTicketData = {
        ticket: response.data.ticket,
        formData: data,
        attachments: {
          images: uploadedImages,
          videos: uploadedVideos,
          receiptImages: uploadedReceiptImages
        }
      };
      
      // Show terms popup
      showTermsPopup(response.data.ticket, data, uploadedImages, uploadedVideos, uploadedReceiptImages);
      
      // Clear form and files
      e.target.reset();
      uploadedImages = [];
      uploadedVideos = [];
      uploadedReceiptImages = [];
      document.getElementById('image-preview').innerHTML = '';
      document.getElementById('video-preview').innerHTML = '';
      document.getElementById('receipt-preview').innerHTML = '';
    }
  } catch (error) {
    console.error('Error creating ticket:', error);
    hideUploadProgress();
    alert('เกิดข้อผิดพลาดในการส่งแจ้งซ่อม กรุณาลองใหม่อีกครั้ง');
  }
}

// Helper function for sleep
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Show upload progress modal
function showUploadProgress() {
  const modal = document.getElementById('upload-progress-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  // Reset progress
  updateProgress(0, '', 'กำลังเตรียมข้อมูล...');
}

// Hide upload progress modal
function hideUploadProgress() {
  const modal = document.getElementById('upload-progress-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// Update progress
async function updateProgress(percent, step, message) {
  const progressBar = document.getElementById('progress-bar');
  const progressPercentage = document.getElementById('progress-percentage');
  const progressStatus = document.getElementById('progress-status');
  
  // Update progress bar
  if (progressBar) {
    progressBar.style.width = `${percent}%`;
  }
  
  // Update percentage text
  if (progressPercentage) {
    progressPercentage.textContent = `${percent}%`;
  }
  
  // Update status message
  if (message && progressStatus) {
    progressStatus.textContent = message;
  }
  
  // Update step status
  const steps = ['validate', 'upload-images', 'upload-videos', 'create-ticket', 'send-email'];
  steps.forEach(s => {
    const stepEl = document.getElementById(`step-${s}`);
    if (stepEl) {
      const icon = stepEl.querySelector('i');
      const stepIndex = steps.indexOf(s);
      const currentIndex = steps.indexOf(step);
      
      // Reset classes
      stepEl.classList.remove('text-blue-600', 'text-green-600', 'text-gray-500');
      
      if (s === step) {
        // Current step - blue with spinner
        stepEl.classList.add('text-blue-600', 'font-medium');
        icon.className = 'fas fa-spinner fa-spin w-5 text-blue-600';
      } else if (stepIndex < currentIndex || (step && stepIndex <= currentIndex && percent === 100)) {
        // Completed step - green
        stepEl.classList.add('text-green-600');
        icon.className = 'fas fa-check-circle w-5 text-green-600';
      } else {
        // Pending step - gray
        stepEl.classList.add('text-gray-500');
        icon.className = 'fas fa-circle w-5 text-gray-300';
      }
    }
  });
}

// Track ticket
async function trackTicket() {
  const ticketNumber = document.getElementById('track-ticket-number').value.trim();

  if (!ticketNumber) {
    alert('กรุณากรอกหมายเลข Ticket');
    return;
  }

  try {
    const response = await axios.get(`${API_URL}/tickets/track/${ticketNumber}`);

    if (response.data.success) {
      displayTicketInfo(response.data.ticket);
    }
  } catch (error) {
    console.error('Error tracking ticket:', error);
    if (error.response?.status === 404) {
      alert('ไม่พบหมายเลข Ticket นี้');
    } else {
      alert('เกิดข้อผิดพลาดในการค้นหา กรุณาลองใหม่อีกครั้ง');
    }
  }
}

// Display ticket information
function displayTicketInfo(ticket) {
  const resultDiv = document.getElementById('track-result');
  
  const statusColors = {
    'new': 'bg-blue-100 text-blue-800',
    'admin_review': 'bg-yellow-100 text-yellow-800',
    'assigned': 'bg-purple-100 text-purple-800',
    'in_progress': 'bg-orange-100 text-orange-800',
    'waiting_spare_part': 'bg-pink-100 text-pink-800',
    'repaired': 'bg-teal-100 text-teal-800',
    'delivering': 'bg-cyan-100 text-cyan-800',
    'completed': 'bg-green-100 text-green-800',
    'survey_sent': 'bg-indigo-100 text-indigo-800',
    'closed': 'bg-gray-100 text-gray-800'
  };

  const urgencyColors = {
    'low': 'bg-green-100 text-green-800',
    'medium': 'bg-yellow-100 text-yellow-800',
    'high': 'bg-orange-100 text-orange-800',
    'urgent': 'bg-red-100 text-red-800'
  };

  const urgencyLabels = {
    'low': 'ต่ำ',
    'medium': 'ปานกลาง',
    'high': 'สูง',
    'urgent': 'ด่วนมาก'
  };

  const statusIcons = {
    'new': 'fa-file-alt',
    'admin_review': 'fa-search',
    'assigned': 'fa-user-check',
    'in_progress': 'fa-tools',
    'waiting_spare_part': 'fa-hourglass-half',
    'repaired': 'fa-check-circle',
    'delivering': 'fa-truck',
    'completed': 'fa-thumbs-up',
    'survey_sent': 'fa-clipboard-check',
    'closed': 'fa-archive'
  };

  resultDiv.innerHTML = `
    <div class="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
      <!-- Success Header -->
      <div class="flex items-center justify-center mb-6">
        <div class="bg-green-500 rounded-full p-3 mr-3">
          <i class="fas fa-check text-white text-2xl"></i>
        </div>
        <div>
          <h3 class="text-xl font-bold text-gray-800">พบข้อมูล Ticket</h3>
          <p class="text-sm text-gray-600">ข้อมูล ณ วันที่ ${new Date().toLocaleDateString('th-TH')}</p>
        </div>
      </div>

      <!-- Ticket Number Card -->
      <div class="bg-white rounded-lg shadow-md p-4 mb-4">
        <div class="text-center">
          <p class="text-sm text-gray-600 mb-2">หมายเลข Ticket</p>
          <p class="text-3xl font-bold text-blue-600 font-mono">${ticket.ticket_number}</p>
        </div>
      </div>

      <!-- Status Card -->
      <div class="bg-white rounded-lg shadow-md p-4 mb-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <div class="bg-blue-100 rounded-full p-3 mr-3">
              <i class="fas ${statusIcons[ticket.status] || 'fa-question'} text-blue-600 text-xl"></i>
            </div>
            <div>
              <p class="text-sm text-gray-600">สถานะปัจจุบัน</p>
              <p class="font-semibold text-gray-800">${ticket.status_text}</p>
            </div>
          </div>
          <span class="px-4 py-2 rounded-full text-sm font-semibold ${statusColors[ticket.status] || 'bg-gray-100 text-gray-800'}">
            ${ticket.status_text}
          </span>
        </div>
      </div>

      <!-- Details Grid -->
      <div class="grid md:grid-cols-2 gap-4 mb-4">
        <!-- Customer -->
        <div class="bg-white rounded-lg shadow-md p-4">
          <div class="flex items-start">
            <i class="fas fa-user text-blue-500 text-lg mr-3 mt-1"></i>
            <div class="flex-1">
              <p class="text-xs text-gray-500 mb-1">ลูกค้า</p>
              <p class="font-semibold text-gray-800">${ticket.customer_name}</p>
            </div>
          </div>
        </div>

        <!-- Urgency -->
        <div class="bg-white rounded-lg shadow-md p-4">
          <div class="flex items-start">
            <i class="fas fa-exclamation-circle text-orange-500 text-lg mr-3 mt-1"></i>
            <div class="flex-1">
              <p class="text-xs text-gray-500 mb-1">ระดับความเร่งด่วน</p>
              <span class="inline-block px-3 py-1 rounded-full text-sm font-semibold ${urgencyColors[ticket.urgency_level] || 'bg-gray-100 text-gray-800'}">
                ${urgencyLabels[ticket.urgency_level] || ticket.urgency_level}
              </span>
            </div>
          </div>
        </div>

        <!-- Product -->
        <div class="bg-white rounded-lg shadow-md p-4">
          <div class="flex items-start">
            <i class="fas fa-box text-green-500 text-lg mr-3 mt-1"></i>
            <div class="flex-1">
              <p class="text-xs text-gray-500 mb-1">สินค้า</p>
              <p class="font-semibold text-gray-800">${ticket.product_name || '-'}</p>
            </div>
          </div>
        </div>

        <!-- Technician -->
        <div class="bg-white rounded-lg shadow-md p-4">
          <div class="flex items-start">
            <i class="fas fa-user-cog text-purple-500 text-lg mr-3 mt-1"></i>
            <div class="flex-1">
              <p class="text-xs text-gray-500 mb-1">ช่างผู้รับผิดชอบ</p>
              <p class="font-semibold text-gray-800">${ticket.assigned_to || 'รอมอบหมาย'}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Problem Description -->
      <div class="bg-white rounded-lg shadow-md p-4 mb-4">
        <div class="flex items-start">
          <i class="fas fa-comment-alt text-red-500 text-lg mr-3 mt-1"></i>
          <div class="flex-1">
            <p class="text-xs text-gray-500 mb-2">รายละเอียดปัญหา</p>
            <p class="text-gray-700 leading-relaxed">${ticket.problem}</p>
          </div>
        </div>
      </div>

      <!-- Timeline -->
      <div class="bg-white rounded-lg shadow-md p-4">
        <div class="flex items-start">
          <i class="fas fa-clock text-gray-500 text-lg mr-3 mt-1"></i>
          <div class="flex-1">
            <p class="text-xs text-gray-500 mb-2">เวลา</p>
            <p class="text-sm text-gray-700">
              <strong>แจ้งเมื่อ:</strong> ${new Date(ticket.created_at).toLocaleString('th-TH', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
            ${ticket.updated_at ? `
              <p class="text-sm text-gray-700 mt-1">
                <strong>อัปเดตล่าสุด:</strong> ${new Date(ticket.updated_at).toLocaleString('th-TH', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            ` : ''}
          </div>
        </div>
      </div>

      <!-- Action Button -->
      <div class="mt-6 text-center">
        <button onclick="document.getElementById('track-ticket-number').value=''; document.getElementById('track-result').classList.add('hidden')" 
          class="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold transition">
          <i class="fas fa-search mr-2"></i>ค้นหา Ticket อื่น
        </button>
      </div>
    </div>
  `;

  resultDiv.classList.remove('hidden');
  
  // Scroll to result
  resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Handle login
async function handleLogin(e) {
  e.preventDefault();

  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData);

  console.log('Login attempt:', data);

  try {
    if (typeof axios === 'undefined') {
      console.error('Axios is not loaded!');
      alert('ระบบไม่พร้อมใช้งาน กรุณารีเฟรชหน้าเว็บ');
      return;
    }

    const response = await axios.post(`${API_URL}/auth/login`, data);

    console.log('Login response:', response);

    if (response.data && response.data.success) {
      // ✅ FIX: path ให้ตรงกับ backend
      authToken = response.data.token;
      currentUser = response.data.user;

      // กันพลาด เผื่อ token ไม่มา
      if (!authToken) {
        alert('เข้าสู่ระบบไม่สำเร็จ: ไม่พบ token จากระบบ');
        return;
      }

      localStorage.setItem('auth_token', authToken);
      localStorage.setItem('user', JSON.stringify(currentUser));

      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

      alert(`เข้าสู่ระบบสำเร็จ! ยินดีต้อนรับคุณ ${currentUser.full_name}`);

      let redirectUrl = '/dashboard-test.html';

      if (currentUser.role === 'technician') {
        redirectUrl = '/technician-dashboard.html';
      } else if (currentUser.role === 'support') {
        redirectUrl = '/support-dashboard.html';
      } else if (currentUser.role === 'admin' || currentUser.role === 'manager') {
        redirectUrl = '/dashboard-test.html';
      }

      window.location.href = redirectUrl;
    } else {
      alert('เข้าสู่ระบบไม่สำเร็จ: ' + (response.data.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Login error:', error);
    console.error('Error response:', error.response);

    if (error.response?.status === 401) {
      alert('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    } else if (error.response?.data?.message) {
      alert('เกิดข้อผิดพลาด: ' + error.response.data.message);
    } else {
      alert('เกิดข้อผิดพลาดในการเข้าสู่ระบบ: ' + error.message);
    }
  }
}

// Logout
function logout() {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user');
  authToken = null;
  currentUser = null;
  delete axios.defaults.headers.common['Authorization'];

  location.reload();
}

// Show dashboard
async function showDashboard() {
  showSection('dashboard');

  // Update nav
  document.getElementById('nav-auth').classList.remove('hidden');

  // Check if axios is loaded
  if (typeof axios === 'undefined') {
    console.error('Axios not loaded!');
    document.getElementById('dashboard-content').innerHTML = `
      <div class="bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-lg">
        <p class="font-bold">ระบบไม่พร้อมใช้งาน</p>
        <p class="text-sm">กรุณารีเฟรชหน้าเว็บ</p>
      </div>
    `;
    return;
  }

  // Set axios header
  axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

  try {
    // Load dashboard stats
    console.log('Loading dashboard from:', `${API_URL}/dashboard/stats`);
    const response = await axios.get(`${API_URL}/dashboard/stats`);
    console.log('Dashboard response:', response.data);

    if (response.data && response.data.success) {
      console.log('Stats:', response.data.stats);
      displayDashboard(response.data.stats);
    } else {
      throw new Error('API returned invalid data');
    }
  } catch (error) {
    console.error('Error loading dashboard:', error);
    document.getElementById('dashboard-content').innerHTML = `
      <div class="bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-lg">
        <div class="flex items-start">
          <i class="fas fa-exclamation-circle text-2xl mr-3"></i>
          <div class="flex-1">
            <p class="font-bold mb-2">เกิดข้อผิดพลาดในการโหลดข้อมูล Dashboard</p>
            <p class="text-sm mb-3">${error.message || 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์'}</p>
            <div class="space-x-2">
              <button onclick="location.reload()" class="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 text-sm">
                <i class="fas fa-redo mr-2"></i>ลองใหม่
              </button>
              <button onclick="logout()" class="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 text-sm">
                <i class="fas fa-sign-out-alt mr-2"></i>ออกจากระบบ
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

// Display dashboard
function displayDashboard(stats) {
  const content = document.getElementById('dashboard-content');

  // Check if stats is valid
  if (!stats) {
    content.innerHTML = '<div class="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">ไม่มีข้อมูล Dashboard</div>';
    return;
  }

  // Stats cards
  let statsHTML = '<div class="grid md:grid-cols-4 gap-6 mb-8">';

  const statusCounts = {};
  if (stats.tickets_by_status && Array.isArray(stats.tickets_by_status)) {
    stats.tickets_by_status.forEach(item => {
      statusCounts[item.status] = item.count;
    });
  }

  statsHTML += `
    <div class="bg-blue-50 rounded-lg p-6">
      <div class="text-blue-600 text-sm font-semibold mb-2">Ticket ทั้งหมด</div>
      <div class="text-3xl font-bold text-blue-700">${stats.total_tickets}</div>
    </div>
    <div class="bg-yellow-50 rounded-lg p-6">
      <div class="text-yellow-600 text-sm font-semibold mb-2">รอดำเนินการ</div>
      <div class="text-3xl font-bold text-yellow-700">${(statusCounts.new || 0) + (statusCounts.admin_review || 0)}</div>
    </div>
    <div class="bg-orange-50 rounded-lg p-6">
      <div class="text-orange-600 text-sm font-semibold mb-2">กำลังดำเนินการ</div>
      <div class="text-3xl font-bold text-orange-700">${(statusCounts.assigned || 0) + (statusCounts.in_progress || 0)}</div>
    </div>
    <div class="bg-green-50 rounded-lg p-6">
      <div class="text-green-600 text-sm font-semibold mb-2">เสร็จสิ้น</div>
      <div class="text-3xl font-bold text-green-700">${(statusCounts.completed || 0) + (statusCounts.closed || 0)}</div>
    </div>
  `;

  statsHTML += '</div>';

  // Recent tickets
  statsHTML += '<div class="bg-white rounded-lg shadow p-6">';
  statsHTML += '<h3 class="text-xl font-bold mb-4">Ticket ล่าสุด</h3>';
  statsHTML += '<div class="overflow-x-auto">';
  statsHTML += '<table class="min-w-full">';
  statsHTML += `
    <thead>
      <tr class="border-b">
        <th class="text-left py-2 px-4">Ticket#</th>
        <th class="text-left py-2 px-4">ลูกค้า</th>
        <th class="text-left py-2 px-4">สินค้า</th>
        <th class="text-left py-2 px-4">สถานะ</th>
        <th class="text-left py-2 px-4">วันที่</th>
      </tr>
    </thead>
    <tbody>
  `;

  // Check if recent_tickets exists and is an array
  if (stats.recent_tickets && Array.isArray(stats.recent_tickets)) {
    stats.recent_tickets.forEach(ticket => {
      statsHTML += `
        <tr class="border-b hover:bg-gray-50">
          <td class="py-2 px-4 font-mono text-sm">${ticket.ticket_number}</td>
          <td class="py-2 px-4">${ticket.customer_name || '-'}</td>
          <td class="py-2 px-4">${ticket.brand || ''} ${ticket.model_fg || ''}</td>
          <td class="py-2 px-4">
            <span class="px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">${ticket.status}</span>
          </td>
          <td class="py-2 px-4 text-sm">${new Date(ticket.created_at).toLocaleDateString('th-TH')}</td>
        </tr>
      `;
    });
  } else {
    // No tickets found
    statsHTML += `
      <tr>
        <td colspan="5" class="py-8 text-center text-gray-500">
          <i class="fas fa-inbox text-3xl mb-2"></i>
          <p>ยังไม่มี Ticket</p>
        </td>
      </tr>
    `;
  }

  statsHTML += '</tbody></table></div></div>';

  content.innerHTML = statsHTML;
}

// Image and Video Upload Handlers

function handleImageUpload(event) {
  const files = Array.from(event.target.files);
  const maxImages = 6;
  const maxSize = 5 * 1024 * 1024; // 5MB
  
  // Check total count
  if (uploadedImages.length + files.length > maxImages) {
    alert(`สามารถอัปโหลดรูปภาพได้สูงสุด ${maxImages} รูปเท่านั้น`);
    event.target.value = '';
    return;
  }
  
  // Validate and process each file
  files.forEach((file, index) => {
    if (!file.type.startsWith('image/')) {
      alert(`${file.name} ไม่ใช่ไฟล์รูปภาพ`);
      return;
    }
    
    if (file.size > maxSize) {
      alert(`${file.name} มีขนาดใหญ่เกิน 5MB`);
      return;
    }
    
    // Convert to base64
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedImages.push({
        name: file.name,
        type: file.type,
        data: e.target.result,
        size: file.size
      });
      displayImagePreview();
    };
    reader.readAsDataURL(file);
  });
}

function handleVideoUpload(event) {
  const files = Array.from(event.target.files);
  const maxVideos = 2;
  const maxSize = 50 * 1024 * 1024; // 50MB
  
  // Check total count
  if (uploadedVideos.length + files.length > maxVideos) {
    alert(`สามารถอัปโหลดวิดีโอได้สูงสุด ${maxVideos} คลิปเท่านั้น`);
    event.target.value = '';
    return;
  }
  
  // Validate and process each file
  files.forEach((file) => {
    if (!file.type.startsWith('video/')) {
      alert(`${file.name} ไม่ใช่ไฟล์วิดีโอ`);
      return;
    }
    
    if (file.size > maxSize) {
      alert(`${file.name} มีขนาดใหญ่เกิน 50MB`);
      return;
    }
    
    // Convert to base64
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedVideos.push({
        name: file.name,
        type: file.type,
        data: e.target.result,
        size: file.size
      });
      displayVideoPreview();
    };
    reader.readAsDataURL(file);
  });
}

function handleReceiptImageUpload(event) {
  const files = Array.from(event.target.files);
  const maxImages = 3;
  const maxSize = 5 * 1024 * 1024; // 5MB
  
  // Check total count
  if (uploadedReceiptImages.length + files.length > maxImages) {
    alert(`สามารถอัปโหลดรูปใบเสร็จได้สูงสุด ${maxImages} รูปเท่านั้น`);
    event.target.value = '';
    return;
  }
  
  // Validate and process each file
  files.forEach((file, index) => {
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      alert(`${file.name} ไม่ใช่ไฟล์รูปภาพหรือ PDF`);
      return;
    }
    
    if (file.size > maxSize) {
      alert(`${file.name} มีขนาดใหญ่เกิน 5MB`);
      return;
    }
    
    // Convert to base64
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedReceiptImages.push({
        name: file.name,
        type: file.type,
        data: e.target.result,
        size: file.size
      });
      displayReceiptPreview();
    };
    reader.readAsDataURL(file);
  });
}

function displayImagePreview() {
  const container = document.getElementById('image-preview');
  container.innerHTML = uploadedImages.map((img, index) => `
    <div class="relative border rounded p-2">
      <img src="${img.data}" class="w-full h-24 object-cover rounded">
      <button type="button" onclick="removeImage(${index})" 
        class="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600">
        <i class="fas fa-times text-xs"></i>
      </button>
      <p class="text-xs text-gray-600 mt-1 truncate">${img.name}</p>
    </div>
  `).join('');
}

function displayVideoPreview() {
  const container = document.getElementById('video-preview');
  container.innerHTML = uploadedVideos.map((video, index) => `
    <div class="relative border rounded p-2">
      <video src="${video.data}" class="w-full h-32 object-cover rounded" controls></video>
      <button type="button" onclick="removeVideo(${index})" 
        class="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600">
        <i class="fas fa-times text-xs"></i>
      </button>
      <p class="text-xs text-gray-600 mt-1 truncate">${video.name}</p>
    </div>
  `).join('');
}

function displayReceiptPreview() {
  const container = document.getElementById('receipt-preview');
  container.innerHTML = uploadedReceiptImages.map((img, index) => `
    <div class="relative border rounded p-2">
      ${img.type === 'application/pdf' 
        ? `<div class="w-full h-24 bg-gray-200 rounded flex items-center justify-center">
             <i class="fas fa-file-pdf text-4xl text-red-500"></i>
           </div>`
        : `<img src="${img.data}" class="w-full h-24 object-cover rounded">`
      }
      <button type="button" onclick="removeReceiptImage(${index})" 
        class="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600">
        <i class="fas fa-times text-xs"></i>
      </button>
      <p class="text-xs text-gray-600 mt-1 truncate">${img.name}</p>
    </div>
  `).join('');
}

function removeImage(index) {
  uploadedImages.splice(index, 1);
  displayImagePreview();
  document.getElementById('problem-images').value = '';
}

function removeVideo(index) {
  uploadedVideos.splice(index, 1);
  displayVideoPreview();
  document.getElementById('problem-videos').value = '';
}

function removeReceiptImage(index) {
  uploadedReceiptImages.splice(index, 1);
  displayReceiptPreview();
  document.getElementById('receipt-images').value = '';
}

// ========== Terms and Conditions Popup Functions ==========

async function showTermsPopup(ticket, formData, images, videos, receiptImages = []) {
  const popup = document.getElementById('terms-popup');
  const content = document.getElementById('terms-content');
  
  // Get first 2 images for display
  const displayImages = images.slice(0, 2);
  
  // Get first 2 receipt images for display
  const displayReceiptImages = receiptImages.slice(0, 2);
  
  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear() + 543;
    return `${day}/${month}/${year}`;
  };
  
  // Generate QR Code for Serial Number
  const qrCodeData = formData.serial_number || ticket.ticket_number || 'N/A';
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(qrCodeData)}`;
  
  // Fetch Terms from API
  let termsData = {
    main_title: 'เงื่อนไขการรับสินค้าเพื่อเข้ารับบริการตรวจสอบ / ซ่อม',
    intro_text: 'บริษัท ฟาซิแคร์ จำกัด ขอรับงานซ่อมจากท่าน โดยมีเงื่อนไขการตรวจสอบ/หรือซ่อมบำรุง จะเป็นไปตามเงื่อนไขที่กำหนดนี้',
    terms: []
  };
  
  try {
    const response = await axios.get(`${API_URL}/terms/settings`);
    if (response.data.success) {
      termsData = response.data.data;
    }
  } catch (error) {
    console.error('Error fetching terms:', error);
  }
  
  // Generate Terms HTML
  const termsHTML = termsData.terms.map((term, index) => {
    const termItems = term.items.map((item, itemIndex) => 
      `<p class="ml-2 leading-tight"><strong>${index + 1}.${itemIndex + 1}</strong> ${item}</p>`
    ).join('\n        ');
    
    return `
        <p class="font-bold mt-1 mb-0">${index + 1}. ${term.title}</p>
        ${termItems}`;
  }).join('\n');
  
  // Create terms content - Professional & Compact
  content.innerHTML = `
    <!-- Company Header with QR Code -->
    <div class="relative text-center mb-3 pb-2 border-b-2 border-blue-600">
      <h2 class="text-base font-bold text-blue-800 mb-0.5">บริษัท ฟาซิแคร์ จำกัด</h2>
      <h3 class="text-sm font-bold text-gray-800">${termsData.main_title}</h3>
      <p class="text-xs text-gray-600 mt-0.5">สำเนาลูกค้า (Customer Copy)</p>
      
      <!-- QR Code - Top Right Corner -->
      <div class="absolute top-0 right-0 bg-white p-1 border border-gray-300 rounded">
        <img src="${qrCodeUrl}" alt="QR Code" class="w-20 h-20">
        <p class="text-xs text-center text-gray-600 mt-0.5">Serial No.</p>
      </div>
    </div>

    <!-- Terms List - Ultra Compact -->
    <div class="mb-2 text-xs leading-tight">
      <p class="mb-1">${termsData.intro_text}</p>
      
      <div class="space-y-0">
${termsHTML}
      </div>
    </div>

      </div>
    </div>

    <!-- Ticket Details - Compact Table -->
    <div class="border-2 border-blue-600 rounded mb-2">
      <div class="bg-blue-600 text-white px-2 py-1">
        <h3 class="text-xs font-bold">
          <i class="fas fa-clipboard-list mr-1"></i>รายละเอียดสินค้าเพื่อเข้ารับซ่อม
        </h3>
      </div>
      
      <div class="text-xs">
        <table class="w-full">
          <tr class="border-b">
            <td class="px-2 py-0.5 bg-gray-100 font-semibold w-1/4">Ticket Number:</td>
            <td class="px-2 py-0.5 text-blue-600 font-bold">${ticket.ticket_number}</td>
            <td class="px-2 py-0.5 bg-gray-100 font-semibold w-1/4">วันที่:</td>
            <td class="px-2 py-0.5 font-bold">${formatDate(ticket.created_at)}</td>
          </tr>
          <tr class="border-b">
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">ผู้แจ้ง:</td>
            <td class="px-2 py-0.5">${formData.customer_name || '-'}</td>
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">เบอร์โทร:</td>
            <td class="px-2 py-0.5">${formData.customer_phone || '-'}</td>
          </tr>
          <tr class="border-b">
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">ยี่ห้อ/สินค้า:</td>
            <td class="px-2 py-0.5" colspan="3">${formData.brand || '-'}</td>
          </tr>
          <tr class="border-b">
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">รุ่น/FG:</td>
            <td class="px-2 py-0.5">${formData.model_fg || '-'}</td>
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">Serial No.:</td>
            <td class="px-2 py-0.5">${formData.serial_number || '-'}</td>
          </tr>
          <tr class="border-b">
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">วันที่ซื้อ:</td>
            <td class="px-2 py-0.5">${formatDate(formData.purchase_date)}</td>
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">เลขที่ SOD:</td>
            <td class="px-2 py-0.5">${formData.sod_number || '-'}</td>
          </tr>
          <tr class="border-b">
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">ชื่อร้านค้าที่ซื้อ:</td>
            <td class="px-2 py-0.5">${formData.store_name || '-'}</td>
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">เลขที่ใบเสร็จ/ใบกำกับภาษี:</td>
            <td class="px-2 py-0.5">${formData.receipt_number || '-'}</td>
          </tr>
          <tr class="border-b">
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">ประเภทปัญหา:</td>
            <td class="px-2 py-0.5 text-red-600 font-bold" colspan="3">${formData.problem_type || '-'}</td>
          </tr>
          <tr class="border-b">
            <td class="px-2 py-0.5 bg-gray-100 font-semibold align-top">รายละเอียดปัญหา:</td>
            <td class="px-2 py-0.5" colspan="3">${formData.problem_description || '-'}</td>
          </tr>
          <tr>
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">ความเร่งด่วน:</td>
            <td class="px-2 py-0.5 text-orange-600 font-bold">${formData.urgency || 'ปกติ'}</td>
            <td class="px-2 py-0.5 bg-gray-100 font-semibold">ประเภทบริการ:</td>
            <td class="px-2 py-0.5">${formData.service_type === 'repair' ? 'ส่งเข้าศูนย์' : 'บริการถึงบ้าน'}</td>
          </tr>
        </table>
      </div>
    </div>

    ${displayImages.length > 0 ? `
      <!-- Product Images - Smaller Size for 1 Page -->
      <div class="mb-2">
        <h4 class="text-xs font-bold mb-1 text-gray-800 border-b pb-0.5">
          <i class="fas fa-images mr-1"></i>รูปภาพสินค้า (${displayImages.length} รูป)
        </h4>
        <div class="grid grid-cols-2 gap-2">
          ${displayImages.map((img, index) => `
            <div class="border border-gray-300 rounded overflow-hidden">
              <img src="${img.data}" alt="Product ${index + 1}" class="w-full h-32 object-contain bg-white">
              <div class="bg-gray-100 px-1 py-0.5 text-center">
                <p class="text-xs font-semibold text-gray-700">รูปที่ ${index + 1}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    ${displayReceiptImages.length > 0 ? `
      <!-- Receipt Images -->
      <div class="mb-2">
        <h4 class="text-xs font-bold mb-1 text-gray-800 border-b pb-0.5">
          <i class="fas fa-receipt mr-1"></i>รูปใบเสร็จ/ใบกำกับภาษี (${displayReceiptImages.length} รูป)
        </h4>
        <div class="grid grid-cols-2 gap-2">
          ${displayReceiptImages.map((img, index) => `
            <div class="border border-gray-300 rounded overflow-hidden">
              ${img.type === 'application/pdf' 
                ? `<div class="w-full h-32 bg-gray-200 flex items-center justify-center">
                     <i class="fas fa-file-pdf text-5xl text-red-500"></i>
                   </div>`
                : `<img src="${img.data}" alt="Receipt ${index + 1}" class="w-full h-32 object-contain bg-white">`
              }
              <div class="bg-green-100 px-1 py-0.5 text-center">
                <p class="text-xs font-semibold text-gray-700">ใบเสร็จที่ ${index + 1}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <!-- Footer Note - Compact -->
    <div class="text-xs text-gray-700 bg-yellow-50 border border-yellow-400 rounded px-2 py-1 mb-2">
      <p class="font-bold mb-0.5"><i class="fas fa-info-circle mr-1"></i>หมายเหตุ:</p>
      <p class="leading-tight">• ท่านจะได้รับอีเมลยืนยันพร้อมเอกสาร • ติดต่อ: <strong>02-123-4567</strong> | <strong>service@fasicare.com</strong></p>
    </div>

    <!-- Company Footer - Compact -->
    <div class="text-center pt-1 border-t border-gray-400 text-xs text-gray-700">
      <p class="font-bold">บริษัท ฟาซิแคร์ จำกัด (FASICARE CO., LTD.)</p>
      <p>เลขที่ 123/45 แขวงทุ่งพญาไท เขตราชเทวี กรุงเทพฯ 10110 | โทร: 02-123-4567 | service@fasicare.com</p>
      <p class="text-gray-500">© ${new Date().getFullYear()} Fasicare Service Desk. All rights reserved.</p>
    </div>
  `;
  
  // Show popup
  popup.classList.remove('hidden');
  
  // Send email notification (simulated)
  sendTermsEmail(ticket, formData);
}

function closeTermsPopup() {
  const popup = document.getElementById('terms-popup');
  popup.classList.add('hidden');
  
  // Show success confirmation modal
  showSuccessModal();
}

function handlePrintTerms() {
  // Print the document
  window.print();
  
  // After print dialog closes, show success modal
  // Note: We show immediately as there's no reliable way to detect print dialog close
  setTimeout(() => {
    // Close terms popup
    const termsPopup = document.getElementById('terms-popup');
    termsPopup.classList.add('hidden');
    
    // Show success modal
    showSuccessModal();
  }, 500);
}

function showSuccessModal() {
  const modal = document.getElementById('success-modal');
  
  // Get ticket data from stored data
  const ticketData = window.currentTicketData;
  
  if (ticketData) {
    // Update modal content
    document.getElementById('success-ticket-number').textContent = ticketData.ticket.ticket_number;
    document.getElementById('success-customer-name').textContent = ticketData.formData.customer_name || '-';
    document.getElementById('success-product-name').textContent = ticketData.formData.brand || '-';
  }
  
  // Show modal
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeSuccessModal() {
  const modal = document.getElementById('success-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  
  // Clear stored ticket data
  window.currentTicketData = null;
  
  // Return to welcome screen
  showSection('welcome');
}

function saveTermsPDF() {
  alert('ฟังก์ชันบันทึก PDF จะถูกพัฒนาในเวอร์ชันถัดไป\n\nขณะนี้กรุณาใช้ฟังก์ชัน "พิมพ์เอกสาร" แล้วเลือก "Save as PDF"');
}

async function sendTermsEmail(ticket, formData) {
  // Send email notification
  console.log('Sending terms email to:', formData.email);
  console.log('Ticket:', ticket.ticket_number);
  
  try {
    const emailData = {
      to: formData.email,
      subject: `[Fasicare] ยืนยันการรับเครื่องเข้าซ่อม - ${ticket.ticket_number}`,
      ticketNumber: ticket.ticket_number,
      customerName: formData.customer_name,
      productName: formData.product_name,
      problemDescription: formData.problem_description
    };
    
    // Call backend API to send email
    await axios.post(`${API_URL}/send-terms-email`, emailData);
    
    console.log('Email notification sent successfully');
  } catch (error) {
    console.error('Error sending email:', error);
  }
}
