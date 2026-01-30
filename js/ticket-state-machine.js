/**
 * Ticket State Machine Engine
 * Source of Truth: Status + Role + Required Data + Validation
 * 
 * DO NOT modify transitions without updating WORKFLOW_STATE_MACHINE.md
 */

class TicketStateMachine {
  constructor() {
    this.transitions = this.initializeTransitions();
    this.validations = this.initializeValidations();
  }

  /**
   * Initialize all 21 transitions according to state machine spec
   */
  initializeTransitions() {
    return [
      // ============ MAIN PATH: Center Repair ============
      {
        id: '001',
        from: 'new',
        to: 'admin_review',
        allowedRoles: ['admin', 'manager', 'customer_service'],
        label: 'รับเคส/ตรวจสอบข้อมูล',
        requiredFields: ['reporter_name', 'customer_phone', 'problem_description', 'attachments'],
        icon: 'fa-clipboard-check',
        color: 'blue'
      },
      {
        id: '002',
        from: 'admin_review',
        to: 'assigned',
        allowedRoles: ['admin', 'manager', 'customer_service'],
        label: 'มอบหมายช่าง',
        requiredFields: ['assigned_to', 'due_date', 'priority', 'appointment_datetime'],
        icon: 'fa-user-check',
        color: 'green'
      },
      {
        id: '003',
        from: 'assigned',
        to: 'in_progress',
        allowedRoles: ['admin', 'manager', 'technician'],
        label: 'เริ่มงาน',
        requiredFields: ['diagnosis_summary', 'repair_plan'],
        icon: 'fa-tools',
        color: 'orange'
      },
      {
        id: '004',
        from: 'in_progress',
        to: 'repaired',
        allowedRoles: ['admin', 'manager', 'technician'],
        label: 'ซ่อมเสร็จ',
        requiredFields: ['after_repair_photos', 'repair_result', 'repair_completed_at'],
        icon: 'fa-check-circle',
        color: 'green'
      },
      {
        id: '005',
        from: 'repaired',
        to: 'completed',
        allowedRoles: ['admin', 'manager', 'customer_service'],
        label: 'ปิดงาน',
        requiredFields: ['close_note'],
        icon: 'fa-flag-checkered',
        color: 'green'
      },
      {
        id: '006',
        from: 'completed',
        to: 'survey_sent',
        allowedRoles: ['admin', 'system'],
        label: 'ส่งแบบสอบถาม',
        requiredFields: [],
        icon: 'fa-envelope',
        color: 'blue',
        autoTransition: true
      },
      {
        id: '007',
        from: 'survey_sent',
        to: 'closed',
        allowedRoles: ['admin', 'manager', 'customer_service'],
        label: 'ปิดเคสถาวร',
        requiredFields: [],
        icon: 'fa-lock',
        color: 'gray'
      },

      // ============ SPARE PARTS FLOW ============
      {
        id: '101',
        from: 'in_progress',
        to: 'requisition',
        allowedRoles: ['admin', 'manager', 'technician'],
        label: 'สร้างใบเบิกอะไหล่',
        requiredFields: ['requisition_no', 'spare_lines'],
        icon: 'fa-file-invoice',
        color: 'purple',
        customValidation: 'validateSpareLines'
      },
      {
        id: '102',
        from: 'requisition',
        to: 'waiting_purchase',
        allowedRoles: ['admin', 'manager', 'warehouse'],
        label: 'ยืนยันไม่มีของ (ต้องซื้อ)',
        requiredFields: ['warehouse_checked', 'stock_available_flag'],
        icon: 'fa-shopping-cart',
        color: 'orange',
        customValidation: 'validateWarehouseCheck'
      },
      {
        id: '103',
        from: 'waiting_purchase',
        to: 'waiting_accounting_stock',
        allowedRoles: ['admin', 'manager', 'purchasing'],
        label: 'ส่งเอกสารให้บัญชี',
        requiredFields: ['po_number', 'purchase_docs'],
        icon: 'fa-file-alt',
        color: 'blue'
      },
      {
        id: '104',
        from: 'waiting_accounting_stock',
        to: 'part_ready',
        allowedRoles: ['admin', 'manager', 'accounting'],
        label: 'บันทึก ERP + อนุมัติสต๊อก',
        requiredFields: ['erp_stock_entry_ref', 'accounting_approval_date'],
        icon: 'fa-check-double',
        color: 'green',
        customValidation: 'validateERPReference'
      },
      {
        id: '105',
        from: 'part_ready',
        to: 'in_progress',
        allowedRoles: ['admin', 'manager', 'technician'],
        label: 'รับอะไหล่/ดำเนินการซ่อมต่อ',
        requiredFields: ['parts_received_at'],
        icon: 'fa-box-open',
        color: 'green'
      },

      // ============ ON-SITE REPAIR FLOW ============
      {
        id: '201',
        from: 'repaired',
        to: 'waiting_so',
        allowedRoles: ['admin', 'manager', 'customer_service'],
        label: 'รอสร้าง SO (หน้างาน)',
        requiredFields: ['ticket_type'],
        icon: 'fa-file-contract',
        color: 'orange',
        customValidation: 'validateOnsiteTicket'
      },
      {
        id: '202',
        from: 'waiting_so',
        to: 'delivering',
        allowedRoles: ['admin', 'manager', 'sales_support'],
        label: 'จัดส่ง (ต้องมี SO)',
        requiredFields: ['so_number'],
        icon: 'fa-truck',
        color: 'blue',
        customValidation: 'validateSONumber'
      },
      {
        id: '203',
        from: 'delivering',
        to: 'received_from_repair',
        allowedRoles: ['admin', 'manager', 'transport'],
        label: 'ลูกค้ารับสินค้า',
        requiredFields: ['delivery_date', 'customer_confirm'],
        icon: 'fa-handshake',
        color: 'green'
      },
      {
        id: '204',
        from: 'received_from_repair',
        to: 'completed',
        allowedRoles: ['admin', 'manager', 'customer_service'],
        label: 'ปิดงาน',
        requiredFields: ['close_note'],
        icon: 'fa-flag-checkered',
        color: 'green'
      },

      // ============ DISASSEMBLY FLOW (NCR) ============
      {
        id: '301',
        from: 'in_progress',
        to: 'in_progress',
        allowedRoles: ['admin', 'manager', 'technician'],
        label: 'สร้าง NCR (ชำแหละเครื่อง)',
        requiredFields: ['ncr_no', 'donor_model', 'extracted_parts'],
        icon: 'fa-exclamation-triangle',
        color: 'red',
        customValidation: 'validateNCRCreation',
        isSideEffect: true // ไม่เปลี่ยนสถานะ ticket แต่สร้าง NCR record
      },
      {
        id: '302',
        from: 'requisition',
        to: 'part_ready',
        allowedRoles: ['admin', 'manager', 'accounting'],
        label: 'อนุมัติอะไหล่จาก NCR',
        requiredFields: ['ncr_id', 'erp_stock_entry_ref', 'accounting_approval_date'],
        icon: 'fa-check-circle',
        color: 'green',
        customValidation: 'validateNCRApproval'
      },

      // ============ RETURN PARTS FLOW ============
      {
        id: '401',
        from: 'repaired',
        to: 'repaired',
        allowedRoles: ['admin', 'manager', 'technician', 'warehouse'],
        label: 'คืนอะไหล่เหลือ',
        requiredFields: ['return_parts_ref', 'quantity_returned'],
        icon: 'fa-undo',
        color: 'gray',
        customValidation: 'validatePartsReturn',
        isSideEffect: true
      },

      // ============ CANCEL FLOW ============
      {
        id: '901',
        from: '*',
        to: 'repair_cancelled',
        allowedRoles: ['admin', 'manager'],
        label: 'ยกเลิกเคส',
        requiredFields: ['cancel_reason'],
        icon: 'fa-times-circle',
        color: 'red',
        requireConfirmation: true
      }
    ];
  }

  /**
   * Initialize validation functions
   */
  initializeValidations() {
    return {
      validateSpareLines: (ticket, formData) => {
        if (!formData.spare_lines || formData.spare_lines.length === 0) {
          return { valid: false, message: 'กรุณาระบุรายการอะไหล่อย่างน้อย 1 รายการ' };
        }
        for (const line of formData.spare_lines) {
          if (!line.part_code || !line.quantity || line.quantity <= 0) {
            return { valid: false, message: 'รายการอะไหล่ไม่ครบถ้วน (ต้องมี part_code และ quantity)' };
          }
        }
        return { valid: true };
      },

      validateWarehouseCheck: (ticket, formData) => {
        if (formData.warehouse_checked !== true) {
          return { valid: false, message: 'คลังต้องตรวจสอบสต๊อกก่อน' };
        }
        if (formData.stock_available_flag !== false) {
          return { valid: false, message: 'เฉพาะกรณีไม่มีของเท่านั้นที่ไป waiting_purchase' };
        }
        return { valid: true };
      },

      validateERPReference: (ticket, formData) => {
        const erpPattern = /^(SE|STOCK)-\d{4}-\d+$/;
        if (!formData.erp_stock_entry_ref || !erpPattern.test(formData.erp_stock_entry_ref)) {
          return { valid: false, message: 'กรุณาระบุ ERP Reference ที่ถูกต้อง (เช่น SE-2024-001)' };
        }
        return { valid: true };
      },

      validateOnsiteTicket: (ticket, formData) => {
        if (ticket.ticket_type !== 'onsite_repair') {
          return { valid: false, message: 'เฉพาะงานซ่อมหน้างานเท่านั้น' };
        }
        return { valid: true };
      },

      validateSONumber: (ticket, formData) => {
        if (!formData.so_number || formData.so_number.trim() === '') {
          return { valid: false, message: 'ต้องมีเลข SO ก่อนจัดส่ง' };
        }
        // ตรวจสอบว่า SO มีอยู่จริงใน sales_orders
        return { valid: true, needsAsyncCheck: 'checkSOExists' };
      },

      validateNCRCreation: (ticket, formData) => {
        if (!formData.extracted_parts || formData.extracted_parts.length === 0) {
          return { valid: false, message: 'กรุณาระบุอะไหล่ที่ชำแหละอย่างน้อย 1 รายการ' };
        }
        if (!formData.donor_model || !formData.donor_serial) {
          return { valid: false, message: 'กรุณาระบุข้อมูลเครื่องที่นำมาชำแหละ' };
        }
        return { valid: true };
      },

      validateNCRApproval: (ticket, formData) => {
        if (!formData.ncr_id) {
          return { valid: false, message: 'ต้องมี NCR ID' };
        }
        if (!formData.erp_stock_entry_ref) {
          return { valid: false, message: 'ต้องบันทึก ERP Reference ก่อน' };
        }
        return { valid: true };
      },

      validatePartsReturn: (ticket, formData) => {
        if (!formData.quantity_returned || formData.quantity_returned <= 0) {
          return { valid: false, message: 'กรุณาระบุจำนวนที่คืน' };
        }
        if (!formData.return_parts_ref) {
          return { valid: false, message: 'กรุณาระบุเลขอ้างอิง ERP การคืนของ' };
        }
        return { valid: true };
      }
    };
  }

  /**
   * Get all possible transitions from current status
   */
  getAvailableTransitions(currentStatus, userRole, ticket) {
    return this.transitions.filter(t => {
      // Check if transition matches current status (* means any)
      const statusMatch = t.from === '*' || t.from === currentStatus;
      
      // Check if user has permission
      const roleMatch = t.allowedRoles.includes(userRole) || t.allowedRoles.includes('system');
      
      // Additional ticket-specific checks
      let ticketMatch = true;
      if (t.customValidation) {
        // Run custom validation without form data (just check ticket state)
        const validation = this.validations[t.customValidation];
        if (validation) {
          const result = validation(ticket, {});
          if (result.needsAsyncCheck) {
            // Will validate later when form is submitted
            ticketMatch = true;
          } else {
            ticketMatch = result.valid;
          }
        }
      }
      
      return statusMatch && roleMatch && ticketMatch;
    });
  }

  /**
   * Validate a transition with form data
   */
  validateTransition(transition, ticket, formData) {
    const errors = [];

    // Check required fields
    for (const field of transition.requiredFields) {
      if (!formData[field] || (Array.isArray(formData[field]) && formData[field].length === 0)) {
        errors.push(`กรุณากรอก ${this.getFieldLabel(field)}`);
      }
    }

    // Run custom validation if exists
    if (transition.customValidation && this.validations[transition.customValidation]) {
      const result = this.validations[transition.customValidation](ticket, formData);
      if (!result.valid) {
        errors.push(result.message);
      }
      if (result.needsAsyncCheck) {
        return { valid: errors.length === 0, errors, needsAsyncCheck: result.needsAsyncCheck };
      }
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Get human-readable field label
   */
  getFieldLabel(field) {
    const labels = {
      'reporter_name': 'ชื่อผู้แจ้ง',
      'customer_phone': 'เบอร์โทร',
      'problem_description': 'รายละเอียดปัญหา',
      'attachments': 'รูปภาพ (อย่างน้อย 1 รูป)',
      'assigned_to': 'ช่างผู้รับผิดชอบ',
      'due_date': 'วันครบกำหนด',
      'priority': 'ความสำคัญ',
      'appointment_datetime': 'วันนัดหมาย',
      'diagnosis_summary': 'สรุปการวินิจฉัย',
      'repair_plan': 'แผนการซ่อม',
      'after_repair_photos': 'รูปภาพหลังซ่อม',
      'repair_result': 'ผลการซ่อม',
      'repair_completed_at': 'วันที่ซ่อมเสร็จ',
      'close_note': 'หมายเหตุปิดงาน',
      'requisition_no': 'เลขใบเบิก',
      'spare_lines': 'รายการอะไหล่',
      'warehouse_checked': 'การตรวจสอบคลัง',
      'stock_available_flag': 'สถานะสต๊อก',
      'po_number': 'เลข PO',
      'purchase_docs': 'เอกสารการจัดซื้อ',
      'erp_stock_entry_ref': 'เลขอ้างอิง ERP',
      'accounting_approval_date': 'วันที่บัญชีอนุมัติ',
      'parts_received_at': 'วันที่รับอะไหล่',
      'so_number': 'เลข SO',
      'delivery_date': 'วันที่จัดส่ง',
      'customer_confirm': 'ยืนยันจากลูกค้า',
      'ncr_no': 'เลข NCR',
      'donor_model': 'รุ่นเครื่องที่ชำแหละ',
      'extracted_parts': 'รายการอะไหล่ที่ชำแหละ',
      'cancel_reason': 'เหตุผลการยกเลิก',
      'return_parts_ref': 'เลขอ้างอิง ERP การคืนของ',
      'quantity_returned': 'จำนวนที่คืน'
    };
    return labels[field] || field;
  }

  /**
   * Get transition by ID
   */
  getTransitionById(transitionId) {
    return this.transitions.find(t => t.id === transitionId);
  }

  /**
   * Check if ticket_type can be changed
   */
  canChangeTicketType(ticket, userRole) {
    // Only Manager can change after assigned
    if (ticket.status === 'assigned' || ticket.status === 'in_progress') {
      return userRole === 'manager' || userRole === 'admin';
    }
    // Before assigned, CS can change
    return userRole === 'customer_service' || userRole === 'manager' || userRole === 'admin';
  }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TicketStateMachine;
}
