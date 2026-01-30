/**
 * Requisition Workflow JavaScript Module
 * Handles workflow transitions, status management, and permission-based actions
 */

// ==================== STATUS CONSTANTS ====================
const REQUISITION_STATUSES = {
  NEW: 'new',
  ACKNOWLEDGED: 'acknowledged',
  WAREHOUSE_DETAIL_REQUIRED: 'warehouse_detail_required',
  READY_FOR_NEXT: 'ready_for_next',
  READY_TO_ISSUE: 'ready_to_issue',
  WAITING_PURCHASE: 'waiting_purchase',
  WAITING_ACCOUNTING: 'waiting_accounting',
  ISSUED: 'issued',
  PENDING_RETURN: 'pending_return',           // ⭐ ใหม่
  RETURN_CONFIRMED: 'return_confirmed',       // ⭐ ใหม่
  RETURN_INCOMPLETE: 'return_incomplete',     // ⭐ ใหม่
  FULFILLED: 'fulfilled',
  CLOSED: 'closed'
};

// ==================== STATUS BADGES ====================
function getWorkflowStatusBadge(status) {
  const badges = {
    'new': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-yellow-100 text-yellow-800"><i class="fas fa-clock mr-2"></i>รอคลังรับเรื่อง</span>',
    'acknowledged': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-blue-100 text-blue-800"><i class="fas fa-check mr-2"></i>คลังรับเรื่องแล้ว</span>',
    'warehouse_detail_required': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-orange-100 text-orange-800"><i class="fas fa-edit mr-2"></i>รอบันทึกรายละเอียด</span>',
    'ready_for_next': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-indigo-100 text-indigo-800"><i class="fas fa-check-circle mr-2"></i>รายละเอียดครบแล้ว</span>',
    'ready_to_issue': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-purple-100 text-purple-800"><i class="fas fa-box-open mr-2"></i>พร้อมจ่าย</span>',
    'waiting_purchase': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-pink-100 text-pink-800"><i class="fas fa-shopping-cart mr-2"></i>รอจัดซื้อ</span>',
    'waiting_accounting': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-cyan-100 text-cyan-800"><i class="fas fa-calculator mr-2"></i>รอบัญชี</span>',
    'issued': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-green-100 text-green-800"><i class="fas fa-check-double mr-2"></i>จ่ายแล้ว</span>',
    'pending_return': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-amber-100 text-amber-800"><i class="fas fa-undo mr-2"></i>ค้างคืนอะไหล่</span>',
    'return_confirmed': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-sky-100 text-sky-800"><i class="fas fa-check-circle mr-2"></i>รอตรวจสอบของคืน</span>',
    'return_incomplete': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-red-100 text-red-800"><i class="fas fa-exclamation-triangle mr-2"></i>คืนของไม่ครบ</span>',
    'fulfilled': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-teal-100 text-teal-800"><i class="fas fa-clipboard-check mr-2"></i>เสร็จสิ้น</span>',
    'closed': '<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-gray-100 text-gray-800"><i class="fas fa-times-circle mr-2"></i>ปิดแล้ว</span>'
  };
  return badges[status] || `<span class="inline-block px-4 py-2 text-sm font-semibold rounded-full bg-gray-100 text-gray-800">${status}</span>`;
}

// ==================== ROLE CHECKS (Direct Role-Based) ====================
function hasWorkflowPermission(permissionName) {
  // Get user role directly from localStorage
  const userStr = localStorage.getItem('user');
  if (!userStr) {
    console.warn('❌ No user in localStorage');
    return false;
  }
  
  let user;
  try {
    user = JSON.parse(userStr);
  } catch (e) {
    console.error('❌ Failed to parse user:', e);
    return false;
  }
  
  const userRole = user?.role?.toLowerCase();
  
  // Admin and Manager have all permissions
  if (userRole === 'admin' || userRole === 'manager') {
    return true;
  }
  
  // Use role-based permission mapping
  return getRoleBasedPermission(userRole, permissionName);
}

// ⭐ Role-based permission fallback (for when permissions are not loaded correctly)
function getRoleBasedPermission(role, permissionName) {
  const rolePermissions = {
    'admin': ['*'], // Admin has all permissions
    'manager': ['*'], // Manager has all permissions
    'warehouse': [
      'requisitions.acknowledge',
      'requisitions.record_details',
      'requisitions.issue',
      'requisitions.fulfill',
      'requisitions.view',
      'requisitions.record_usage',
      'requisitions.verify_return'
    ],
    'technician': [
      'requisitions.create',
      'requisitions.view',
      'requisitions.record_usage',
      'requisitions.return_parts'
    ],
    'ncr_owner': [
      'ncr.view',
      'ncr.create',
      'ncr.edit'
    ],
    'accounting': [
      'ncr.view',
      'ncr.approve',
      'requisitions.view'
    ]
  };
  
  const userPermissions = rolePermissions[role] || [];
  
  // If user has wildcard permission, allow everything
  if (userPermissions.includes('*')) return true;
  
  // Check if user has specific permission
  return userPermissions.includes(permissionName);
}

// ==================== ACTION BUTTON VISIBILITY ====================
function getAvailableActions(requisition, currentUser) {
  const status = requisition?.status;
  const userRole = currentUser?.role;
  const actions = [];

  console.log('🔍 getAvailableActions called:', {
    status,
    userRole,
    requisition_id: requisition?.id
  });

  // NEW → ACKNOWLEDGE (warehouse, admin)
  if (status === REQUISITION_STATUSES.NEW) {
    if (hasWorkflowPermission('requisitions.acknowledge')) {
      actions.push({
        id: 'btn-acknowledge',
        label: 'รับเรื่อง',
        icon: 'fa-check',
        color: 'blue',
        action: 'acknowledgeRequisition'
      });
    }
  }

  // ACKNOWLEDGED → WAREHOUSE_DETAIL_REQUIRED (auto-transition, but allow record details)
  // WAREHOUSE_DETAIL_REQUIRED → Record Details (warehouse, admin)
  if (status === REQUISITION_STATUSES.ACKNOWLEDGED || 
      status === REQUISITION_STATUSES.WAREHOUSE_DETAIL_REQUIRED) {
    console.log('✅ Status matches WAREHOUSE_DETAIL_REQUIRED, checking permission...');
    const hasPermission = hasWorkflowPermission('requisitions.record_details');
    console.log(`   Permission check result: ${hasPermission}`);
    
    if (hasPermission) {
      console.log('✅ Adding "บันทึกรายละเอียดอะไหล่" button');
      actions.push({
        id: 'btn-record-details',
        label: 'บันทึกรายละเอียดอะไหล่',
        icon: 'fa-edit',
        color: 'orange',
        action: 'recordSparePartsDetails'
      });
    } else {
      console.log('❌ No permission for requisitions.record_details');
    }
  }

  // READY_FOR_NEXT → Split Path
  if (status === REQUISITION_STATUSES.READY_FOR_NEXT) {
    // Ready to Issue
    if (hasWorkflowPermission('requisitions.issue')) {
      actions.push({
        id: 'btn-ready-to-issue',
        label: 'พร้อมจ่าย',
        icon: 'fa-box-open',
        color: 'purple',
        action: 'markReadyToIssue'
      });
    }
    // Waiting Purchase
    if (hasWorkflowPermission('requisitions.manage_purchase')) {
      actions.push({
        id: 'btn-waiting-purchase',
        label: 'ส่งจัดซื้อ (NCR)',
        icon: 'fa-shopping-cart',
        color: 'pink',
        action: 'sendToPurchase'
      });
    }
    // Waiting Accounting
    if (hasWorkflowPermission('requisitions.manage_accounting')) {
      actions.push({
        id: 'btn-waiting-accounting',
        label: 'ส่งบัญชี',
        icon: 'fa-calculator',
        color: 'cyan',
        action: 'sendToAccounting'
      });
    }
  }

  // READY_TO_ISSUE → ISSUE
  if (status === REQUISITION_STATUSES.READY_TO_ISSUE) {
    if (hasWorkflowPermission('requisitions.issue')) {
      actions.push({
        id: 'btn-issue',
        label: 'จ่ายอะไหล่',
        icon: 'fa-hand-holding-box',
        color: 'green',
        action: 'issueParts'
      });
    }
  }

  // 🆕 ISSUED → Record Usage (technician, warehouse, admin)
  if (status === REQUISITION_STATUSES.ISSUED) {
    if (hasWorkflowPermission('requisitions.record_usage')) {
      actions.push({
        id: 'btn-record-usage',
        label: 'บันทึกการใช้งานอะไหล่',
        icon: 'fa-clipboard-check',
        color: 'blue',
        action: 'openRecordUsageModal'
      });
    }
  }

  // 🆕 PENDING_RETURN → Return Parts (technician, warehouse, admin)
  if (status === REQUISITION_STATUSES.PENDING_RETURN) {
    if (hasWorkflowPermission('requisitions.return_parts')) {
      actions.push({
        id: 'btn-return-parts',
        label: 'บันทึกคืนอะไหล่',
        icon: 'fa-undo',
        color: 'purple',
        action: 'openReturnPartsModal'
      });
    }
  }

  // 🆕 PENDING_RETURN → Confirm Return Complete (technician)
  if (status === REQUISITION_STATUSES.PENDING_RETURN) {
    if (hasWorkflowPermission('requisitions.return_parts')) {
      actions.push({
        id: 'btn-confirm-return-complete',
        label: 'คืนครบแล้ว',
        icon: 'fa-check-double',
        color: 'green',
        action: 'confirmReturnComplete'
      });
    }
  }

  // 🆕 RETURN_CONFIRMED → Fulfill (warehouse, admin) - ยืนยันเสร็จสิ้น
  if (status === REQUISITION_STATUSES.RETURN_CONFIRMED) {
    if (hasWorkflowPermission('requisitions.fulfill')) {
      actions.push({
        id: 'btn-fulfill',
        label: 'ยืนยันเสร็จสิ้น',
        icon: 'fa-clipboard-check',
        color: 'teal',
        action: 'fulfillRequisition'
      });
    }
  }

  // 🆕 RETURN_INCOMPLETE → Return Parts Again (technician)
  if (status === REQUISITION_STATUSES.RETURN_INCOMPLETE) {
    if (hasWorkflowPermission('requisitions.return_parts')) {
      actions.push({
        id: 'btn-return-parts-again',
        label: 'บันทึกคืนอะไหล่อีกครั้ง',
        icon: 'fa-undo',
        color: 'red',
        action: 'openReturnPartsModal'
      });
    }
  }

  // FULFILLED → CLOSE (manager, admin)
  if (status === REQUISITION_STATUSES.FULFILLED) {
    if (hasWorkflowPermission('requisitions.close')) {
      actions.push({
        id: 'btn-close',
        label: 'ปิดใบเบิก',
        icon: 'fa-times-circle',
        color: 'gray',
        action: 'closeRequisition'
      });
    }
  }

  return actions;
}

// ==================== RENDER ACTION BUTTONS ====================
function renderWorkflowActions(requisition) {
  // Get current user from localStorage
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  
  const actions = getAvailableActions(requisition, currentUser);
  const container = document.getElementById('workflow-actions');
  
  if (!container) {
    console.warn('workflow-actions container not found');
    return;
  }

  container.innerHTML = '';

  if (actions.length === 0) {
    console.log('No workflow actions available for status:', requisition?.status);
    return;
  }

  console.log('Rendering workflow actions:', actions);

  // Color mapping for Tailwind CSS
  const colorClasses = {
    'blue': 'bg-blue-600 hover:bg-blue-700',
    'orange': 'bg-orange-600 hover:bg-orange-700',
    'purple': 'bg-purple-600 hover:bg-purple-700',
    'pink': 'bg-pink-600 hover:bg-pink-700',
    'cyan': 'bg-cyan-600 hover:bg-cyan-700',
    'green': 'bg-green-600 hover:bg-green-700',
    'teal': 'bg-teal-600 hover:bg-teal-700',
    'gray': 'bg-gray-600 hover:bg-gray-700',
    'red': 'bg-red-600 hover:bg-red-700'
  };

  actions.forEach(action => {
    const button = document.createElement('button');
    button.id = action.id;
    const colorClass = colorClasses[action.color] || 'bg-gray-600 hover:bg-gray-700';
    button.className = `${colorClass} text-white px-4 py-2 rounded-lg transition`;
    button.innerHTML = `<i class="fas ${action.icon} mr-2"></i>${action.label}`;
    button.onclick = () => {
      // Check if function exists in window scope
      if (typeof window[action.action] === 'function') {
        window[action.action](requisition.id);
      } else {
        console.error(`Action function ${action.action} not found`);
      }
    };
    container.appendChild(button);
  });
}

// Keep backward compatibility
function renderWorkflowActionButtons(requisition, currentUser) {
  renderWorkflowActions(requisition);
}

// Make functions globally available
window.renderWorkflowActions = renderWorkflowActions;
window.getWorkflowStatusBadge = getWorkflowStatusBadge;
window.hasWorkflowPermission = hasWorkflowPermission;

// ==================== API CALLS ====================
async function acknowledgeRequisition(requisitionId) {
  try {
    const result = await Swal.fire({
      title: 'ยืนยันการรับเรื่อง',
      text: 'คุณต้องการรับเรื่องใบเบิกนี้ใช่หรือไม่?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก'
    });

    if (!result.isConfirmed) return;

    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const response = await axios.post(
      `${API_URL}/requisitions/${requisitionId}/acknowledge`,
      {},
      { headers: { 'Authorization': `Bearer ${token}` } }
    );

    if (response.data?.success) {
      await Swal.fire('สำเร็จ!', 'รับเรื่องใบเบิกเรียบร้อยแล้ว', 'success');
      location.reload();
    } else {
      throw new Error(response.data?.message || 'เกิดข้อผิดพลาด');
    }
  } catch (error) {
    console.error('Acknowledge error:', error);
    Swal.fire('ข้อผิดพลาด!', error.response?.data?.message || error.message, 'error');
  }
}

async function recordSparePartsDetails(requisitionId) {
  // Navigate to spare parts details recording page
  window.location.href = `/requisition-record-details.html?id=${requisitionId}`;
}

async function markReadyToIssue(requisitionId) {
  try {
    const result = await Swal.fire({
      title: 'ยืนยันพร้อมจ่าย',
      text: 'คุณต้องการทำเครื่องหมายว่าพร้อมจ่ายใช่หรือไม่?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก'
    });

    if (!result.isConfirmed) return;

    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const response = await axios.post(
      `${API_URL}/requisitions/${requisitionId}/ready-to-issue`,
      {},
      { headers: { 'Authorization': `Bearer ${token}` } }
    );

    if (response.data?.success) {
      await Swal.fire('สำเร็จ!', 'ทำเครื่องหมายพร้อมจ่ายเรียบร้อยแล้ว', 'success');
      location.reload();
    } else {
      throw new Error(response.data?.message || 'เกิดข้อผิดพลาด');
    }
  } catch (error) {
    console.error('Ready to issue error:', error);
    Swal.fire('ข้อผิดพลาด!', error.response?.data?.message || error.message, 'error');
  }
}

async function sendToPurchase(requisitionId) {
  const { value: formData } = await Swal.fire({
    title: 'ส่งจัดซื้อ (NCR)',
    html: `
      <div class="text-left">
        <label class="block text-sm font-medium text-gray-700 mb-2">หมายเหตุ</label>
        <textarea id="purchase-notes" class="w-full px-3 py-2 border border-gray-300 rounded-lg" rows="3"></textarea>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'ส่งจัดซื้อ',
    cancelButtonText: 'ยกเลิก',
    preConfirm: () => {
      return {
        notes: document.getElementById('purchase-notes').value
      };
    }
  });

  if (!formData) return;

  try {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const response = await axios.post(
      `${API_URL}/requisitions/${requisitionId}/waiting-purchase`,
      { notes: formData.notes },
      { headers: { 'Authorization': `Bearer ${token}` } }
    );

    if (response.data?.success) {
      await Swal.fire('สำเร็จ!', 'ส่งจัดซื้อเรียบร้อยแล้ว', 'success');
      location.reload();
    } else {
      throw new Error(response.data?.message || 'เกิดข้อผิดพลาด');
    }
  } catch (error) {
    console.error('Send to purchase error:', error);
    Swal.fire('ข้อผิดพลาด!', error.response?.data?.message || error.message, 'error');
  }
}

async function sendToAccounting(requisitionId) {
  const { value: formData } = await Swal.fire({
    title: 'ส่งบัญชีเพิ่มสต๊อก',
    html: `
      <div class="text-left">
        <label class="block text-sm font-medium text-gray-700 mb-2">หมายเหตุ</label>
        <textarea id="accounting-notes" class="w-full px-3 py-2 border border-gray-300 rounded-lg" rows="3"></textarea>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'ส่งบัญชี',
    cancelButtonText: 'ยกเลิก',
    preConfirm: () => {
      return {
        notes: document.getElementById('accounting-notes').value
      };
    }
  });

  if (!formData) return;

  try {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const response = await axios.post(
      `${API_URL}/requisitions/${requisitionId}/waiting-accounting`,
      { notes: formData.notes },
      { headers: { 'Authorization': `Bearer ${token}` } }
    );

    if (response.data?.success) {
      await Swal.fire('สำเร็จ!', 'ส่งบัญชีเรียบร้อยแล้ว', 'success');
      location.reload();
    } else {
      throw new Error(response.data?.message || 'เกิดข้อผิดพลาด');
    }
  } catch (error) {
    console.error('Send to accounting error:', error);
    Swal.fire('ข้อผิดพลาด!', error.response?.data?.message || error.message, 'error');
  }
}

async function issueParts(requisitionId) {
  try {
    // Load requisition data
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const reqRes = await axios.get(`${API_URL}/requisitions/${requisitionId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!reqRes.data?.success) {
      throw new Error('ไม่สามารถโหลดข้อมูลใบเบิกได้');
    }
    
    const requisitionData = reqRes.data.data;
    
    // Load technician data
    let technicianName = requisitionData.technician_name || '-';
    if (requisitionData.technician_id) {
      try {
        const techRes = await axios.get(`${API_URL}/users/${requisitionData.technician_id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (techRes.data?.success && techRes.data.data) {
          const tech = techRes.data.data;
          technicianName = tech.full_name || tech.name || tech.username || technicianName;
        }
      } catch (err) {
        console.warn('Could not load technician details:', err);
        // Use fallback name from requisition data
      }
    }
    
    // Check status
    if (requisitionData.status !== 'ready_to_issue') {
      await Swal.fire({
        title: 'ไม่สามารถจ่ายได้',
        text: 'สถานะปัจจุบันไม่อนุญาตให้จ่ายอะไหล่',
        icon: 'warning'
      });
      return;
    }
    
    // Load spare parts
    const partsRes = await axios.get(
      `${API_URL}/tickets/${requisitionData.ticket_id}/spare-parts`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    const spareParts = partsRes.data?.data || [];
    
    if (spareParts.length === 0) {
      await Swal.fire('ไม่พบรายการอะไหล่', 'ไม่มีรายการอะไหล่ที่จะจ่าย', 'warning');
      return;
    }
    
    // Build spare parts HTML with quantity inputs
    const sparePartsHTML = spareParts.map((part, index) => {
      const quantity = Number(part.quantity || 0);
      return `
        <div class="border border-gray-200 rounded-lg p-4 mb-3">
          <div class="flex justify-between items-start mb-2">
            <div class="flex-1">
              <h4 class="font-semibold text-gray-800">${part.part_code || part.spare_part_code || '-'}</h4>
              <p class="text-sm text-gray-600">${part.part_name || part.spare_part_name || '-'}</p>
              <p class="text-xs text-gray-500 mt-1">จำนวนเบิก: ${quantity} ${part.unit || 'ชิ้น'}</p>
            </div>
          </div>
          <div class="mt-3 pt-3 border-t border-gray-200">
            <label class="block text-sm font-medium text-gray-700 mb-2">
              จำนวนที่จ่ายจริง <span class="text-red-500">*</span>
            </label>
            <div class="flex items-center gap-2">
              <input type="number" id="issue-qty-${part.id}" 
                value="${quantity}" min="0" max="${quantity}"
                class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500">
              <span class="text-sm text-gray-600">${part.unit || 'ชิ้น'}</span>
            </div>
            <p class="text-xs text-gray-500 mt-1">สูงสุด: ${quantity} ${part.unit || 'ชิ้น'}</p>
          </div>
        </div>
      `;
    }).join('');
    
    // Show issue modal
    const { value: formData } = await Swal.fire({
      title: '<i class="fas fa-hand-holding-box text-green-600"></i> จ่ายอะไหล่',
      html: `
        <div class="text-left space-y-4">
          <div class="bg-blue-50 border-l-4 border-blue-500 p-4 mb-4">
            <p class="text-sm text-blue-800">
              <i class="fas fa-info-circle mr-2"></i>
              <strong>ใบเบิก:</strong> ${requisitionData.requisition_number || `RQ-${requisitionId}`}
            </p>
            <p class="text-sm text-blue-800 mt-1">
              <strong>Ticket:</strong> ${requisitionData.ticket_number || '-'}
            </p>
            <p class="text-sm text-blue-800 mt-1">
              <strong>ช่าง:</strong> ${requisitionData.technician_name || '-'}
            </p>
          </div>
          
          <div>
            <h4 class="font-semibold text-gray-800 mb-3">
              <i class="fas fa-list mr-2 text-green-600"></i>รายการอะไหล่ที่จะจ่าย
            </h4>
            <div class="max-h-96 overflow-y-auto">
              ${sparePartsHTML}
            </div>
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              ผู้รับอะไหล่ <span class="text-red-500">*</span>
            </label>
            <input type="text" id="issue-received-by" 
              value="${technicianName}"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="ชื่อผู้รับอะไหล่"
              readonly>
            <p class="text-xs text-gray-500 mt-1">
              <i class="fas fa-info-circle mr-1"></i>
              ผู้รับคือช่างที่รับผิดชอบรายการซ่อมนี้
            </p>
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              หมายเหตุการจ่าย
            </label>
            <textarea id="issue-notes" rows="3"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="หมายเหตุเพิ่มเติม (ถ้ามี)"></textarea>
          </div>
        </div>
      `,
      width: 700,
      showCancelButton: true,
      confirmButtonText: '<i class="fas fa-check mr-2"></i>ยืนยันการจ่าย',
      cancelButtonText: '<i class="fas fa-times mr-2"></i>ยกเลิก',
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#6b7280',
      preConfirm: () => {
        const receivedBy = document.getElementById('issue-received-by').value.trim();
        if (!receivedBy) {
          Swal.showValidationMessage('กรุณาระบุผู้รับอะไหล่');
          return false;
        }
        
        // Collect issued quantities
        const issuedItems = [];
        for (const part of spareParts) {
          const qtyInput = document.getElementById(`issue-qty-${part.id}`);
          if (qtyInput) {
            const qty = Number(qtyInput.value);
            if (qty > 0) {
              issuedItems.push({
                spare_part_id: part.id,
                quantity_issued: qty
              });
            }
          }
        }
        
        if (issuedItems.length === 0) {
          Swal.showValidationMessage('กรุณาระบุจำนวนที่จ่ายอย่างน้อย 1 รายการ');
          return false;
        }
        
        return {
          received_by: receivedBy,
          issued_items: issuedItems,
          notes: document.getElementById('issue-notes').value.trim()
        };
      }
    });
    
    if (!formData) return;
    
    // Confirm
    const confirmResult = await Swal.fire({
      title: 'ยืนยันการจ่าย',
      html: `
        <div class="text-left text-sm bg-gray-50 p-4 rounded">
          <p class="mb-2"><strong>จำนวนรายการ:</strong> ${formData.issued_items.length} รายการ</p>
          <p class="mb-2"><strong>ผู้รับ:</strong> ${formData.received_by}</p>
          ${formData.notes ? `<p class="mb-2"><strong>หมายเหตุ:</strong> ${formData.notes}</p>` : ''}
        </div>
        <p class="mt-3 text-sm text-gray-600">คุณต้องการจ่ายอะไหล่ใช่หรือไม่?</p>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#6b7280'
    });
    
    if (!confirmResult.isConfirmed) return;
    
    // Submit
    Swal.fire({
      title: 'กำลังบันทึก...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading()
    });
    
    const response = await axios.post(
      `${API_URL}/requisitions/${requisitionId}/issue`,
      formData,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    
    if (response.data?.success) {
      await Swal.fire({
        title: 'สำเร็จ!',
        text: 'จ่ายอะไหล่เรียบร้อยแล้ว',
        icon: 'success',
        confirmButtonColor: '#16a34a'
      });
      location.reload();
    } else {
      throw new Error(response.data?.message || 'เกิดข้อผิดพลาด');
    }
  } catch (error) {
    console.error('Issue parts error:', error);
    Swal.fire({
      title: 'ข้อผิดพลาด!',
      text: error.response?.data?.message || error.message,
      icon: 'error',
      confirmButtonColor: '#dc2626'
    });
  }
}

async function fulfillRequisition(requisitionId) {
  try {
    const result = await Swal.fire({
      title: 'ยืนยันเสร็จสิ้น',
      text: 'คุณต้องการยืนยันว่าใบเบิกนี้เสร็จสิ้นแล้วใช่หรือไม่?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ยกเลิก'
    });

    if (!result.isConfirmed) return;

    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const response = await axios.post(
      `${API_URL}/requisitions/${requisitionId}/fulfill`,
      {},
      { headers: { 'Authorization': `Bearer ${token}` } }
    );

    if (response.data?.success) {
      await Swal.fire('สำเร็จ!', 'ยืนยันเสร็จสิ้นเรียบร้อยแล้ว', 'success');
      location.reload();
    } else {
      throw new Error(response.data?.message || 'เกิดข้อผิดพลาด');
    }
  } catch (error) {
    console.error('Fulfill error:', error);
    Swal.fire('ข้อผิดพลาด!', error.response?.data?.message || error.message, 'error');
  }
}

async function closeRequisition(requisitionId) {
  const { value: formData } = await Swal.fire({
    title: 'ปิดใบเบิก',
    html: `
      <div class="text-left">
        <label class="block text-sm font-medium text-gray-700 mb-2">เหตุผลในการปิด</label>
        <textarea id="close-reason" class="w-full px-3 py-2 border border-gray-300 rounded-lg" rows="3" required></textarea>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'ปิดใบเบิก',
    cancelButtonText: 'ยกเลิก',
    preConfirm: () => {
      const reason = document.getElementById('close-reason').value;
      if (!reason) {
        Swal.showValidationMessage('กรุณาระบุเหตุผล');
        return false;
      }
      return { reason };
    }
  });

  if (!formData) return;

  try {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const response = await axios.post(
      `${API_URL}/requisitions/${requisitionId}/close`,
      { reason: formData.reason },
      { headers: { 'Authorization': `Bearer ${token}` } }
    );

    if (response.data?.success) {
      await Swal.fire('สำเร็จ!', 'ปิดใบเบิกเรียบร้อยแล้ว', 'success');
      location.reload();
    } else {
      throw new Error(response.data?.message || 'เกิดข้อผิดพลาด');
    }
  } catch (error) {
    console.error('Close error:', error);
    Swal.fire('ข้อผิดพลาด!', error.response?.data?.message || error.message, 'error');
  }
}

// ==================== EXPORTS (Make functions available globally) ====================
if (typeof window !== 'undefined') {
  window.REQUISITION_STATUSES = REQUISITION_STATUSES;
  window.getWorkflowStatusBadge = getWorkflowStatusBadge;
  window.hasWorkflowPermission = hasWorkflowPermission;
  window.getAvailableActions = getAvailableActions;
  window.renderWorkflowActions = renderWorkflowActions;
  window.renderWorkflowActionButtons = renderWorkflowActionButtons;
  window.acknowledgeRequisition = acknowledgeRequisition;
  window.recordSparePartsDetails = recordSparePartsDetails;
  window.markReadyToIssue = markReadyToIssue;
  window.sendToPurchase = markWaitingPurchase;
  window.sendToAccounting = markWaitingAccounting;
  window.markWaitingPurchase = markWaitingPurchase;
  window.markWaitingAccounting = markWaitingAccounting;
  window.issueRequisition = issueRequisition;
  window.issueParts = issueRequisition;
  window.fulfillRequisition = fulfillRequisition;
  window.closeRequisition = closeRequisition;
  
  console.log('✅ Requisition Workflow Module loaded');
}
