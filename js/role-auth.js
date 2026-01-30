/**
 * Role-based Access Control Utilities for Frontend
 * Simple role-based checks without permission system
 */

const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  SUPPORT: 'support',
  TECHNICIAN: 'technician',
  TRANSPORT: 'transport',
  WAREHOUSE: 'warehouse',
  ACCOUNTING: 'accounting',
  PROCUREMENT: 'procurement',
  NCR_OWNER: 'ncr_owner'
};

/**
 * Get current user from localStorage
 */
function getCurrentUser() {
  try {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;
    return JSON.parse(userStr);
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
}

/**
 * Check if user has specific role(s)
 * @param {...string} roles - List of roles to check
 * @returns {boolean}
 */
function hasRole(...roles) {
  const user = getCurrentUser();
  if (!user || !user.role) return false;
  
  // Admin has access to everything
  if (user.role === ROLES.ADMIN) return true;
  
  // Check if user's role is in the list
  return roles.includes(user.role);
}

/**
 * Get user's role
 */
function getUserRole() {
  const user = getCurrentUser();
  return user ? user.role : null;
}

/**
 * Check if user is admin
 */
function isAdmin() {
  return hasRole(ROLES.ADMIN);
}

/**
 * Check if user is manager
 */
function isManager() {
  return hasRole(ROLES.MANAGER);
}

/**
 * Check if user is technician
 */
function isTechnician() {
  return hasRole(ROLES.TECHNICIAN);
}

/**
 * Ticket Access Control
 */
function canViewAllTickets() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPPORT);
}

function canViewOwnTickets() {
  return hasRole(ROLES.TECHNICIAN);
}

function canCreateTicket() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPPORT);
}

function canAssignTickets() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER);
}

function canCloseTickets() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER);
}

function canUpdateTicketStatus() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPPORT, ROLES.TECHNICIAN, ROLES.TRANSPORT);
}

/**
 * Requisition Access Control
 */
function canViewAllRequisitions() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.ACCOUNTING, ROLES.PROCUREMENT);
}

function canViewOwnRequisitions() {
  return hasRole(ROLES.TECHNICIAN);
}

function canCreateRequisition() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER, ROLES.TECHNICIAN);
}

function canApproveRequisition() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER);
}

function canIssueParts() {
  return hasRole(ROLES.ADMIN, ROLES.WAREHOUSE);
}

function canRecordUsage() {
  return hasRole(ROLES.ADMIN, ROLES.TECHNICIAN);
}

function canReturnParts() {
  return hasRole(ROLES.ADMIN, ROLES.TECHNICIAN);
}

function canConfirmReturn() {
  return hasRole(ROLES.ADMIN, ROLES.WAREHOUSE, ROLES.TECHNICIAN);
}

function canFulfillRequisition() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE);
}

/**
 * Spare Parts Access Control
 */
function canViewSpareParts() {
  return true; // All authenticated users can view
}

function canManageSpareParts() {
  return hasRole(ROLES.ADMIN, ROLES.WAREHOUSE);
}

function canEditStock() {
  return hasRole(ROLES.ADMIN, ROLES.WAREHOUSE);
}

/**
 * User Management Access Control
 */
function canManageUsers() {
  return hasRole(ROLES.ADMIN);
}

function canViewUsers() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER);
}

/**
 * Reports Access Control
 */
function canViewReports() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER, ROLES.ACCOUNTING);
}

function canExportReports() {
  return hasRole(ROLES.ADMIN, ROLES.MANAGER);
}

/**
 * Transport Access Control
 */
function canHandleTransport() {
  return hasRole(ROLES.ADMIN, ROLES.TRANSPORT);
}

/**
 * Accounting Access Control
 */
function canHandleAccounting() {
  return hasRole(ROLES.ADMIN, ROLES.ACCOUNTING);
}

/**
 * Procurement Access Control
 */
function canHandleProcurement() {
  return hasRole(ROLES.ADMIN, ROLES.PROCUREMENT);
}

/**
 * NCR Access Control
 */
function canManageNCR() {
  return hasRole(ROLES.ADMIN, ROLES.NCR_OWNER);
}

/**
 * Settings Access Control
 */
function canManageSettings() {
  return hasRole(ROLES.ADMIN);
}

/**
 * Check workflow permission for requisitions
 * @param {string} action - Action name (e.g., 'requisitions.create', 'requisitions.issue')
 * @returns {boolean}
 */
function hasWorkflowPermission(action) {
  const user = getCurrentUser();
  if (!user) return false;
  
  // Admin has all permissions
  if (user.role === ROLES.ADMIN) return true;
  
  // Map actions to role checks
  const actionMap = {
    // Requisitions
    'requisitions.create': () => canCreateRequisition(),
    'requisitions.view': () => canViewAllRequisitions() || canViewOwnRequisitions(),
    'requisitions.view_all': () => canViewAllRequisitions(),
    'requisitions.approve': () => canApproveRequisition(),
    'requisitions.issue': () => canIssueParts(),
    'requisitions.record_usage': () => canRecordUsage(),
    'requisitions.return_parts': () => canReturnParts(),
    'requisitions.confirm_return': () => canConfirmReturn(),
    'requisitions.fulfill': () => canFulfillRequisition(),
    
    // Tickets
    'tickets.view': () => canViewAllTickets() || canViewOwnTickets(),
    'tickets.view_all': () => canViewAllTickets(),
    'tickets.view_own': () => canViewOwnTickets(),
    'tickets.create': () => canCreateTicket(),
    'tickets.assign': () => canAssignTickets(),
    'tickets.close': () => canCloseTickets(),
    'tickets.update': () => canUpdateTicketStatus(),
    
    // Spare Parts
    'spare_parts.view': () => canViewSpareParts(),
    'spare_parts.manage': () => canManageSpareParts(),
    'spare_parts.edit_stock': () => canEditStock(),
    
    // Users
    'users.view': () => canViewUsers(),
    'users.manage': () => canManageUsers(),
    
    // Reports
    'reports.view': () => canViewReports(),
    'reports.export': () => canExportReports(),
    
    // Menu access
    'menu.requisitions.view': () => canViewAllRequisitions() || canViewOwnRequisitions(),
    'menu.spare_parts.view': () => canViewSpareParts(),
    'menu.users.view': () => canViewUsers(),
    'menu.reports.view': () => canViewReports(),
    'menu.settings.view': () => canManageSettings(),
    'menu.ncr.view': () => canManageNCR(),
    'menu.ncr_disassembled.view': () => canManageNCR()
  };
  
  const checkFunction = actionMap[action];
  return checkFunction ? checkFunction() : false;
}

/**
 * Show/hide elements based on role
 * @param {string} selector - CSS selector
 * @param {...string} roles - Required roles
 */
function showForRoles(selector, ...roles) {
  const elements = document.querySelectorAll(selector);
  const show = hasRole(...roles);
  
  elements.forEach(el => {
    if (show) {
      el.style.display = '';
      el.classList.remove('d-none');
    } else {
      el.style.display = 'none';
      el.classList.add('d-none');
    }
  });
}

/**
 * Enable/disable elements based on role
 * @param {string} selector - CSS selector
 * @param {...string} roles - Required roles
 */
function enableForRoles(selector, ...roles) {
  const elements = document.querySelectorAll(selector);
  const enable = hasRole(...roles);
  
  elements.forEach(el => {
    if (enable) {
      el.removeAttribute('disabled');
      el.classList.remove('disabled');
    } else {
      el.setAttribute('disabled', 'disabled');
      el.classList.add('disabled');
    }
  });
}

// Export for use in other scripts
if (typeof window !== 'undefined') {
  window.RoleAuth = {
    ROLES,
    getCurrentUser,
    hasRole,
    getUserRole,
    isAdmin,
    isManager,
    isTechnician,
    
    // Tickets
    canViewAllTickets,
    canViewOwnTickets,
    canCreateTicket,
    canAssignTickets,
    canCloseTickets,
    canUpdateTicketStatus,
    
    // Requisitions
    canViewAllRequisitions,
    canViewOwnRequisitions,
    canCreateRequisition,
    canApproveRequisition,
    canIssueParts,
    canRecordUsage,
    canReturnParts,
    canConfirmReturn,
    canFulfillRequisition,
    
    // Spare Parts
    canViewSpareParts,
    canManageSpareParts,
    canEditStock,
    
    // Users
    canManageUsers,
    canViewUsers,
    
    // Reports
    canViewReports,
    canExportReports,
    
    // Others
    canHandleTransport,
    canHandleAccounting,
    canHandleProcurement,
    canManageNCR,
    canManageSettings,
    
    // Workflow
    hasWorkflowPermission,
    
    // UI Helpers
    showForRoles,
    enableForRoles
  };
}
