/**
 * Ticket Detail Page - State Machine Integration
 * Handles dynamic form rendering and action buttons based on workflow
 */

// Global variables
let currentTicket = null;
let stateMachine = null;
let userRole = null;
let userId = null;
// API_URL is defined in permission-loader.js (loaded first)

document.addEventListener('DOMContentLoaded', function() {
  // Initialize state machine
  stateMachine = new TicketStateMachine();
  
  // Get ticket ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const ticketId = urlParams.get('id');
  
  if (!ticketId) {
    showError('ไม่พบ Ticket ID');
    return;
  }
  
  // Load user info and ticket data
  loadUserInfo().then(() => {
    loadTicketData(ticketId);
  });
});

/**
 * Load current user info
 */
async function loadUserInfo() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = '/login-test.html';
    return;
  }
  
  try {
    const response = await axios.get(`${API_URL}/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (response.data.success) {
      userRole = response.data.data.role;
      userId = response.data.data.id;
    }
  } catch (error) {
    console.error('Error loading user:', error);
    localStorage.removeItem('token');
    window.location.href = '/login-test.html';
  }
}

/**
 * Load ticket data
 */
async function loadTicketData(ticketId) {
  const token = localStorage.getItem('token');
  
  try {
    // Load ticket details
    const response = await axios.get(`${API_URL}/workflow/tickets/${ticketId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (response.data.success) {
      currentTicket = response.data.data;
      renderTicketDetail();
      
      // Load available transitions
      loadAvailableTransitions(ticketId);
      
      // Load transition history
      loadTransitionHistory(ticketId);
    }
  } catch (error) {
    console.error('Error loading ticket:', error);
    showError(error.response?.data?.message || 'ไม่สามารถโหลดข้อมูล Ticket ได้');
  }
}

/**
 * Render ticket detail
 */
function renderTicketDetail() {
  document.getElementById('loading').classList.add('hidden');
  document.getElementById('ticket-content').classList.remove('hidden');
  
  // Basic info
  document.getElementById('ticket-number').textContent = currentTicket.ticket_number;
  document.getElementById('created-date').textContent = formatDate(currentTicket.created_at);
  
  // Status badge
  document.getElementById('status-badge').innerHTML = getStatusBadge(currentTicket.status);
  
  // Customer info
  document.getElementById('customer-name').textContent = currentTicket.reporter_name || '-';
  document.getElementById('customer-phone').textContent = currentTicket.customer_phone || '-';
  document.getElementById('customer-email').textContent = currentTicket.customer_email || '-';
  document.getElementById('customer-address').textContent = currentTicket.customer_address || '-';
  
  // Product info
  document.getElementById('product-brand').textContent = currentTicket.brand || '-';
  document.getElementById('product-model').textContent = currentTicket.model_fg || '-';
  document.getElementById('product-serial').textContent = currentTicket.serial_number || '-';
  document.getElementById('product-name').textContent = currentTicket.product_name || '-';
  
  // Problem description
  document.getElementById('problem-description').textContent = currentTicket.problem_description || '-';
  document.getElementById('problem-type').textContent = getProblemTypeLabel(currentTicket.problem_type);
  
  // Warranty status
  document.getElementById('warranty-status').innerHTML = getWarrantyBadge(currentTicket.warranty_status);
  
  // Ticket type
  document.getElementById('ticket-type').innerHTML = getTicketTypeBadge(currentTicket.service_type);
  
  // Assigned technician
  if (currentTicket.assigned_to) {
    document.getElementById('assigned-tech').textContent = currentTicket.technician_name || 'ช่างคนที่ ' + currentTicket.assigned_to;
  } else {
    document.getElementById('assigned-tech').textContent = 'ยังไม่ได้มอบหมาย';
  }
}

/**
 * Load available transitions for current user
 */
async function loadAvailableTransitions(ticketId) {
  const token = localStorage.getItem('token');
  
  try {
    const response = await axios.get(`${API_URL}/tickets/${ticketId}/available-transitions`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (response.data.success) {
      const transitions = response.data.data.available_transitions;
      renderActionButtons(transitions);
    }
  } catch (error) {
    console.error('Error loading transitions:', error);
  }
}

/**
 * Render action buttons based on available transitions
 */
function renderActionButtons(transitions) {
  const container = document.getElementById('action-buttons-container');
  if (!container) return;
  
  container.innerHTML = '';
  
  if (transitions.length === 0) {
    container.innerHTML = '<p class="text-gray-500 text-sm">ไม่มีการดำเนินการที่สามารถทำได้ในขณะนี้</p>';
    return;
  }
  
  transitions.forEach(transition => {
    const transitionDef = stateMachine.getTransitionById(transition.id);
    if (!transitionDef) return;
    
    const button = document.createElement('button');
    button.className = `px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2 ${getButtonColor(transitionDef.color)}`;
    button.innerHTML = `<i class="fas ${transitionDef.icon}"></i>${transitionDef.label}`;
    button.onclick = () => openTransitionModal(transitionDef);
    
    container.appendChild(button);
  });
}

/**
 * Open transition modal with dynamic form
 */
function openTransitionModal(transition) {
  // Create modal HTML
  const modalHTML = `
    <div id="transition-modal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto m-4">
        <div class="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h3 class="text-xl font-bold text-gray-800">
            <i class="fas ${transition.icon} mr-2 text-${transition.color}-500"></i>
            ${transition.label}
          </h3>
          <button onclick="closeTransitionModal()" class="text-gray-500 hover:text-gray-700">
            <i class="fas fa-times text-2xl"></i>
          </button>
        </div>
        
        <div class="p-6">
          <form id="transition-form" onsubmit="submitTransition(event, '${transition.id}')">
            <div id="dynamic-fields" class="space-y-4 mb-6">
              ${renderDynamicFields(transition)}
            </div>
            
            <div class="mb-6">
              <label class="block text-sm font-semibold text-gray-700 mb-2">
                หมายเหตุ (ถ้ามี)
              </label>
              <textarea id="transition-notes" rows="3" 
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="ระบุหมายเหตุเพิ่มเติม..."></textarea>
            </div>
            
            <div id="validation-errors" class="hidden mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded">
              <p class="text-red-700 font-semibold mb-2"><i class="fas fa-exclamation-circle mr-2"></i>กรุณาแก้ไขข้อผิดพลาด:</p>
              <ul id="error-list" class="list-disc list-inside text-red-600 text-sm"></ul>
            </div>
            
            <div class="flex gap-3">
              <button type="submit" 
                class="flex-1 px-6 py-3 bg-${transition.color}-600 text-white rounded-lg font-semibold hover:bg-${transition.color}-700 transition-colors">
                <i class="fas fa-check mr-2"></i>ยืนยัน
              </button>
              <button type="button" onclick="closeTransitionModal()" 
                class="px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors">
                <i class="fas fa-times mr-2"></i>ยกเลิก
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
}

/**
 * Render dynamic form fields based on transition requirements
 */
function renderDynamicFields(transition) {
  let html = '';
  
  transition.requiredFields.forEach(field => {
    html += renderField(field, transition.id);
  });
  
  // Add special fields based on transition
  if (transition.id === '002') {
    // Assign technician - load technician list
    html += `
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">
          เลือกช่าง <span class="text-red-500">*</span>
        </label>
        <select id="field-assigned_to" required 
          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
          <option value="">-- เลือกช่าง --</option>
        </select>
      </div>
    `;
    
    // Load technicians
    loadTechnicians();
  }
  
  if (transition.id === '101') {
    // Spare parts lines
    html += `
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">
          รายการอะไหล่ <span class="text-red-500">*</span>
        </label>
        <div id="spare-lines-container" class="space-y-2 mb-2">
          <div class="spare-line flex gap-2">
            <input type="text" placeholder="Part Code" class="flex-1 px-3 py-2 border rounded-lg" data-field="part_code" required>
            <input type="text" placeholder="Part Name" class="flex-1 px-3 py-2 border rounded-lg" data-field="part_name">
            <input type="number" placeholder="Qty" class="w-20 px-3 py-2 border rounded-lg" data-field="quantity" min="1" required>
            <button type="button" onclick="removeSpareLine(this)" class="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
        <button type="button" onclick="addSpareLine()" class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm">
          <i class="fas fa-plus mr-2"></i>เพิ่มรายการ
        </button>
      </div>
    `;
  }
  
  if (transition.id === '301') {
    // NCR - extracted parts
    html += `
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">
          อะไหล่ที่ชำแหละได้ <span class="text-red-500">*</span>
        </label>
        <div id="extracted-parts-container" class="space-y-2 mb-2">
          <div class="extracted-part flex gap-2">
            <input type="text" placeholder="Part Code" class="flex-1 px-3 py-2 border rounded-lg" data-field="part_code" required>
            <input type="text" placeholder="Part Name" class="flex-1 px-3 py-2 border rounded-lg" data-field="part_name">
            <select class="w-32 px-3 py-2 border rounded-lg" data-field="condition" required>
              <option value="good">ดี</option>
              <option value="fair">ปานกลาง</option>
              <option value="poor">แย่</option>
            </select>
            <input type="number" placeholder="Qty" class="w-20 px-3 py-2 border rounded-lg" data-field="quantity" min="1" required>
            <button type="button" onclick="removeExtractedPart(this)" class="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
        <button type="button" onclick="addExtractedPart()" class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm">
          <i class="fas fa-plus mr-2"></i>เพิ่มรายการ
        </button>
      </div>
    `;
  }
  
  return html || '<p class="text-gray-500 text-sm">ไม่ต้องกรอกข้อมูลเพิ่มเติม</p>';
}

/**
 * Render individual field
 */
function renderField(field, transitionId) {
  const label = stateMachine.getFieldLabel(field);
  
  // Skip fields that are rendered specially
  if (['spare_lines', 'extracted_parts', 'assigned_to'].includes(field)) {
    return '';
  }
  
  if (field === 'requisition_no') {
    return `
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">
          ${label} <span class="text-red-500">*</span>
        </label>
        <input type="text" id="field-${field}" value="REQ-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9999) + 1).padStart(4, '0')}" 
          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required>
      </div>
    `;
  }
  
  if (field === 'ncr_no') {
    return `
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">
          ${label} <span class="text-red-500">*</span>
        </label>
        <input type="text" id="field-${field}" value="NCR-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9999) + 1).padStart(4, '0')}" 
          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required>
      </div>
    `;
  }
  
  if (field === 'donor_model') {
    return `
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">
          ${label} <span class="text-red-500">*</span>
        </label>
        <input type="text" id="field-${field}" placeholder="เช่น LG F2721HTWV" 
          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required>
      </div>
    `;
  }
  
  if (field.includes('date') || field.includes('datetime')) {
    return `
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">
          ${label} <span class="text-red-500">*</span>
        </label>
        <input type="${field.includes('datetime') ? 'datetime-local' : 'date'}" id="field-${field}" 
          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" required>
      </div>
    `;
  }
  
  if (field === 'priority') {
    return `
      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-2">
          ${label} <span class="text-red-500">*</span>
        </label>
        <select id="field-${field}" required 
          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
          <option value="">-- เลือกความสำคัญ --</option>
          <option value="low">ต่ำ</option>
          <option value="normal">ปกติ</option>
          <option value="high">สูง</option>
          <option value="urgent">เร่งด่วน</option>
        </select>
      </div>
    `;
  }
  
  // Default text field
  return `
    <div>
      <label class="block text-sm font-semibold text-gray-700 mb-2">
        ${label} <span class="text-red-500">*</span>
      </label>
      <input type="text" id="field-${field}" 
        class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
        placeholder="กรอก${label}" required>
    </div>
  `;
}

/**
 * Submit transition
 */
async function submitTransition(event, transitionId) {
  event.preventDefault();
  
  const transition = stateMachine.getTransitionById(transitionId);
  const formData = collectFormData(transition);
  const notes = document.getElementById('transition-notes').value;
  
  // Validate with state machine
  const validation = stateMachine.validateTransition(transition, currentTicket, formData);
  
  if (!validation.valid) {
    showValidationErrors(validation.errors);
    return;
  }
  
  // Show confirmation for critical actions
  if (transition.requireConfirmation) {
    const confirmed = await Swal.fire({
      title: 'ยืนยันการดำเนินการ?',
      text: `คุณต้องการ${transition.label}ใช่หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก'
    });
    
    if (!confirmed.isConfirmed) return;
  }
  
  // Call API
  const token = localStorage.getItem('token');
  
  try {
    const response = await axios.post(
      `${API_URL}/tickets/${currentTicket.id}/transition`,
      {
        transition_id: transitionId,
        form_data: formData,
        notes: notes
      },
      {
        headers: { 'Authorization': `Bearer ${token}` }
      }
    );
    
    if (response.data.success) {
      await Swal.fire({
        icon: 'success',
        title: 'สำเร็จ!',
        text: 'เปลี่ยนสถานะเรียบร้อยแล้ว',
        confirmButtonText: 'ตกลง'
      });
      
      closeTransitionModal();
      window.location.reload();
    }
  } catch (error) {
    console.error('Transition error:', error);
    Swal.fire({
      icon: 'error',
      title: 'เกิดข้อผิดพลาด',
      text: error.response?.data?.message || 'ไม่สามารถเปลี่ยนสถานะได้'
    });
  }
}

/**
 * Collect form data
 */
function collectFormData(transition) {
  const formData = {};
  
  // Collect standard fields
  transition.requiredFields.forEach(field => {
    const element = document.getElementById(`field-${field}`);
    if (element) {
      formData[field] = element.value;
    }
  });
  
  // Collect spare lines if exists
  if (transition.id === '101') {
    const lines = [];
    document.querySelectorAll('.spare-line').forEach(lineEl => {
      const partCode = lineEl.querySelector('[data-field="part_code"]').value;
      const partName = lineEl.querySelector('[data-field="part_name"]').value;
      const quantity = parseInt(lineEl.querySelector('[data-field="quantity"]').value);
      
      if (partCode && quantity) {
        lines.push({ part_code: partCode, part_number: partCode, part_name: partName, quantity: quantity });
      }
    });
    formData.spare_lines = lines;
  }
  
  // Collect extracted parts if exists
  if (transition.id === '301') {
    const parts = [];
    document.querySelectorAll('.extracted-part').forEach(partEl => {
      const partCode = partEl.querySelector('[data-field="part_code"]').value;
      const partName = partEl.querySelector('[data-field="part_name"]').value;
      const condition = partEl.querySelector('[data-field="condition"]').value;
      const quantity = parseInt(partEl.querySelector('[data-field="quantity"]').value);
      
      if (partCode && quantity) {
        parts.push({ part_code: partCode, part_name: partName, condition: condition, quantity: quantity });
      }
    });
    formData.extracted_parts = parts;
  }
  
  return formData;
}

/**
 * Show validation errors
 */
function showValidationErrors(errors) {
  const container = document.getElementById('validation-errors');
  const list = document.getElementById('error-list');
  
  list.innerHTML = errors.map(err => `<li>${err}</li>`).join('');
  container.classList.remove('hidden');
}

/**
 * Close transition modal
 */
function closeTransitionModal() {
  const modal = document.getElementById('transition-modal');
  if (modal) {
    modal.remove();
  }
}

/**
 * Load transition history
 */
async function loadTransitionHistory(ticketId) {
  const token = localStorage.getItem('token');
  
  try {
    const response = await axios.get(`${API_URL}/tickets/${ticketId}/transition-history`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (response.data.success) {
      renderTransitionHistory(response.data.data);
    }
  } catch (error) {
    console.error('Error loading history:', error);
  }
}

/**
 * Render transition history timeline
 */
function renderTransitionHistory(history) {
  const container = document.getElementById('transition-history-container');
  if (!container || history.length === 0) return;
  
  let html = '<div class="space-y-4">';
  
  history.forEach((item, index) => {
    html += `
      <div class="flex gap-4">
        <div class="flex flex-col items-center">
          <div class="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
            ${history.length - index}
          </div>
          ${index < history.length - 1 ? '<div class="w-0.5 flex-1 bg-gray-300 my-1"></div>' : ''}
        </div>
        
        <div class="flex-1 pb-4">
          <div class="bg-gray-50 rounded-lg p-4">
            <div class="flex justify-between items-start mb-2">
              <div>
                <p class="font-semibold text-gray-800">${item.from_status} → ${item.to_status}</p>
                <p class="text-sm text-gray-600">โดย: ${item.full_name || item.username}</p>
              </div>
              <p class="text-xs text-gray-500">${formatDateTime(item.created_at)}</p>
            </div>
            ${item.notes ? `<p class="text-sm text-gray-700 mt-2"><strong>หมายเหตุ:</strong> ${item.notes}</p>` : ''}
          </div>
        </div>
      </div>
    `;
  });
  
  html += '</div>';
  container.innerHTML = html;
}

// Helper functions
function addSpareLine() {
  const container = document.getElementById('spare-lines-container');
  const lineHTML = `
    <div class="spare-line flex gap-2">
      <input type="text" placeholder="Part Code" class="flex-1 px-3 py-2 border rounded-lg" data-field="part_code" required>
      <input type="text" placeholder="Part Name" class="flex-1 px-3 py-2 border rounded-lg" data-field="part_name">
      <input type="number" placeholder="Qty" class="w-20 px-3 py-2 border rounded-lg" data-field="quantity" min="1" required>
      <button type="button" onclick="removeSpareLine(this)" class="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', lineHTML);
}

function removeSpareLine(button) {
  button.closest('.spare-line').remove();
}

function addExtractedPart() {
  const container = document.getElementById('extracted-parts-container');
  const partHTML = `
    <div class="extracted-part flex gap-2">
      <input type="text" placeholder="Part Code" class="flex-1 px-3 py-2 border rounded-lg" data-field="part_code" required>
      <input type="text" placeholder="Part Name" class="flex-1 px-3 py-2 border rounded-lg" data-field="part_name">
      <select class="w-32 px-3 py-2 border rounded-lg" data-field="condition" required>
        <option value="good">ดี</option>
        <option value="fair">ปานกลาง</option>
        <option value="poor">แย่</option>
      </select>
      <input type="number" placeholder="Qty" class="w-20 px-3 py-2 border rounded-lg" data-field="quantity" min="1" required>
      <button type="button" onclick="removeExtractedPart(this)" class="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', partHTML);
}

function removeExtractedPart(button) {
  button.closest('.extracted-part').remove();
}

async function loadTechnicians() {
  const token = localStorage.getItem('token');
  try {
    const response = await axios.get(`${API_URL}/users?role=technician`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (response.data.success) {
      const select = document.getElementById('field-assigned_to');
      response.data.data.forEach(tech => {
        const option = document.createElement('option');
        option.value = tech.id;
        option.textContent = tech.full_name || tech.username;
        select.appendChild(option);
      });
    }
  } catch (error) {
    console.error('Error loading technicians:', error);
  }
}

function getButtonColor(color) {
  const colors = {
    'blue': 'bg-blue-600 hover:bg-blue-700 text-white',
    'green': 'bg-green-600 hover:bg-green-700 text-white',
    'orange': 'bg-orange-600 hover:bg-orange-700 text-white',
    'red': 'bg-red-600 hover:bg-red-700 text-white',
    'purple': 'bg-purple-600 hover:bg-purple-700 text-white',
    'gray': 'bg-gray-600 hover:bg-gray-700 text-white'
  };
  return colors[color] || colors.blue;
}

function getStatusBadge(status) {
  const badges = {
    'new': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800">ใหม่</span>',
    'admin_review': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-yellow-100 text-yellow-800">รอตรวจสอบ</span>',
    'assigned': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-purple-100 text-purple-800">มอบหมายแล้ว</span>',
    'in_progress': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-orange-100 text-orange-800">กำลังดำเนินการ</span>',
    'requisition': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-pink-100 text-pink-800">รอเบิกอะไหล่</span>',
    'waiting_purchase': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-indigo-100 text-indigo-800">รอจัดซื้อ</span>',
    'waiting_accounting_stock': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-cyan-100 text-cyan-800">รอบัญชีอนุมัติ</span>',
    'part_ready': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-800">อะไหล่พร้อม</span>',
    'repaired': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-800">ซ่อมเสร็จ</span>',
    'waiting_so': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-yellow-100 text-yellow-800">รอสร้าง SO</span>',
    'delivering': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800">กำลังจัดส่ง</span>',
    'received_from_repair': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-teal-100 text-teal-800">ลูกค้ารับแล้ว</span>',
    'completed': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-800">เสร็จสิ้น</span>',
    'survey_sent': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800">ส่งแบบสอบถามแล้ว</span>',
    'closed': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-gray-100 text-gray-800">ปิดเคสแล้ว</span>',
    'repair_cancelled': '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-red-100 text-red-800">ยกเลิก</span>'
  };
  return badges[status] || badges.new;
}

function getWarrantyBadge(status) {
  if (status === 'in_warranty') {
    return '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-800"><i class="fas fa-shield-alt mr-1"></i>อยู่ในประกัน</span>';
  }
  return '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-red-100 text-red-800"><i class="fas fa-shield-alt mr-1"></i>นอกประกัน</span>';
}

function getTicketTypeBadge(type) {
  if (type === 'center_repair') {
    return '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800"><i class="fas fa-wrench mr-1"></i>ซ่อมศูนย์</span>';
  }
  return '<span class="px-3 py-1 rounded-full text-sm font-semibold bg-purple-100 text-purple-800"><i class="fas fa-truck mr-1"></i>ซ่อมหน้างาน</span>';
}

function getProblemTypeLabel(type) {
  const labels = {
    'electrical': 'ไฟฟ้า',
    'mechanical': 'เครื่องกล',
    'software': 'ซอฟต์แวร์',
    'hardware': 'ฮาร์ดแวร์',
    'other': 'อื่นๆ'
  };
  return labels[type] || type;
}

function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function formatDateTime(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function showError(message) {
  document.getElementById('loading').classList.add('hidden');
  document.getElementById('error').classList.remove('hidden');
  document.getElementById('error-message').textContent = message;
}
