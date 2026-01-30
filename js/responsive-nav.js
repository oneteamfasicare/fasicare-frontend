/**
 * FASICARE Service Desk — Responsive Nav (2 Rows + Dropdown)
 * ✅ BG: #0FA89E
 * ✅ Logout: SweetAlert2 confirm
 */

console.log('[FSD NAV] Swal typeof =', typeof Swal);

// ---------------------------
// State
// ---------------------------
let isMobileMenuOpen = false;
let openDropdownKey = null;
let openAccordionKey = null;

// ---------------------------
// Utils
// ---------------------------
function getCurrentUserFromStorage() {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  try { return JSON.parse(userStr); }
  catch (e) { console.error('Error parsing user:', e); return null; }
}

function getRoleTextThai(role) {
  const roleTexts = {
    admin: 'ผู้ดูแลระบบ',
    manager: 'ผู้จัดการ',
    technician: 'ช่างเทคนิค',
    transport_installer: 'ขนส่งพร้อมติดตั้งและซ่อมหน้างาน',
    support: 'ฝ่ายสนับสนุน',
    unknown: 'ไม่ระบุ'
  };
  return roleTexts[role] || role;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function isActiveHref(href) {
  try { return window.location.pathname === href; }
  catch { return false; }
}

// ---------------------------
// Responsive helpers
// ---------------------------
function isMobileViewport() {
  return window.matchMedia('(max-width: 800px)').matches;
}

// ---------------------------
// ✅ Logout with SweetAlert2
// ---------------------------
function logout() {
  if (typeof Swal === 'undefined') {
    alert('❌ SweetAlert2 ยังไม่ถูกโหลด\nให้ใส่ <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script> ก่อน nav.js');
    return;
  }

  Swal.fire({
    title: 'ยืนยันการออกจากระบบ',
    text: 'คุณต้องการออกจากระบบ Fasicare Service Desk ใช่หรือไม่?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'ออกจากระบบ',
    cancelButtonText: 'ยกเลิก',
    reverseButtons: true,
    focusCancel: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#6b7280'
  }).then((result) => {
    if (!result.isConfirmed) return;

    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('auth_token');
    sessionStorage.clear();

    Swal.fire({
      title: 'ออกจากระบบแล้ว',
      icon: 'success',
      timer: 1000,
      showConfirmButton: false
    });

    setTimeout(() => {
      window.location.href = '/';
    }, 1000);
  });
}

// ---------------------------
// Menu Model with Permission Check
// ---------------------------
function getMenuModel(role) {
  const menu = [];
  
  // ⭐ Helper function to check permissions
  // Use role-based access control
  const hasRole = (...roles) => {
    const userRole = role?.toLowerCase();
    return roles.some(r => r.toLowerCase() === userRole);
  };
  
  const hasWorkflowPermission = (action) => {
    // For ncr_owner: grant requisitions, spare_parts, and NCR access
    if (role === 'ncr_owner') {
      if (action === 'menu.requisitions.view') return true;
      if (action === 'menu.spare_parts.view') return true;
      if (action === 'menu.ncr.view') return true;
      return false;
    }
    
    // For accounting: grant requisitions, spare_parts, NCR, and sales_orders access
    if (role === 'accounting') {
      if (action === 'menu.requisitions.view') return true;
      if (action === 'menu.spare_parts.view') return true;
      if (action === 'menu.ncr.view') return true;
      if (action === 'menu.sales_orders.view') return true;
      return false;
    }
    
    // Fallback to RoleAuth if available
    return window.RoleAuth && window.RoleAuth.hasWorkflowPermission(action);
  };

  // Dashboard - Role-specific dashboards
  // ✅ Every role should see their dashboard (no permission check needed)
  if (role === 'admin' || role === 'manager') {
    // Admin/Manager: Dashboard ภาพรวมทั้งระบบ
    menu.push({ type: 'link', label: 'Dashboard', icon: 'fa-chart-line', href: '/dashboard-test.html' });
  } else if (role === 'warehouse') {
    // Warehouse: ใบเบิกอะไหล่ (ใช้ /requisitions.html แทน dashboard แยก)
    menu.push({ type: 'link', label: 'ใบเบิกอะไหล่', icon: 'fa-clipboard-list', href: '/requisitions.html' });
  } else if (role === 'ncr_owner') {
    // NCR Owner: ใบเบิกอะไหล่ (main page)
    menu.push({ type: 'link', label: 'ใบเบิกอะไหล่', icon: 'fa-clipboard-list', href: '/requisitions.html' });
  } else if (role === 'accounting') {
    // Accounting: ใบเบิกอะไหล่ (main page)
    menu.push({ type: 'link', label: 'ใบเบิกอะไหล่', icon: 'fa-clipboard-list', href: '/requisitions.html' });
  } else if (role === 'technician' || role === 'transport_installer') {
    // Technician: งานของฉัน
    menu.push({ type: 'link', label: 'งานของฉัน', icon: 'fa-tasks', href: '/technician-dashboard.html' });
  } else if (role === 'support') {
    // Support: ภาพรวมงาน
    menu.push({ type: 'link', label: 'ภาพรวมงาน', icon: 'fa-headset', href: '/support-dashboard.html' });
  }

  // ❌ REMOVED: Tickets menu (redundant with main dashboard)
  // Previously: menu.push({ type: 'link', label: 'Tickets', icon: 'fa-ticket-alt', href: '/tickets.html', permission: 'menu.tickets.view' });

  // Subsystems dropdown - Build children dynamically based on permissions
  // ✅ Can show as single link if only one item (forceLink: true)
  const subsystemsChildren = [];
  if (hasWorkflowPermission('menu.requisitions.view') && role !== 'warehouse' && role !== 'ncr_owner' && role !== 'accounting') {
    // Warehouse, NCR Owner, และ Accounting ไม่เห็นเมนูนี้ เพราะใช้ link หลักแล้ว
    subsystemsChildren.push({ label: 'ใบเบิกอะไหล่', icon: 'fa-clipboard-list', href: '/requisitions.html', permission: 'menu.requisitions.view' });
  }
  
  // Sales Orders
  if (hasRole('admin', 'manager', 'accounting')) {
    subsystemsChildren.push({ label: 'Sales Orders', icon: 'fa-shopping-cart', href: '/sales-orders-management.html', permission: 'menu.sales_orders.view' });
  }
  
  // ✅ Smart menu rendering: single item = link, multiple items = dropdown
  if (subsystemsChildren.length === 1) {
    // Show as single link (no dropdown)
    menu.push({
      type: 'link',
      label: subsystemsChildren[0].label,
      icon: subsystemsChildren[0].icon,
      href: subsystemsChildren[0].href,
    });
  } else if (subsystemsChildren.length > 1) {
    // Show as dropdown
    menu.push({
      type: 'dropdown',
      key: 'subsystems',
      label: 'ระบบย่อย',
      icon: 'fa-cubes',
      children: subsystemsChildren,
    });
  }

  // Spare Parts - Check menu.spare_parts.view permission
  if (hasWorkflowPermission('menu.spare_parts.view')) {
    menu.push({ type: 'link', label: 'คลังอะไหล่', icon: 'fa-box', href: '/spare-parts.html', permission: 'menu.spare_parts.view' });
  }

  // NCR Management - Only for ncr_owner, admin, manager, accounting
  if (hasRole('ncr_owner', 'admin', 'manager', 'accounting')) {
    const ncrChildren = [];
    
    // NCR Management - จัดการ NCR (ไปที่ ncr-disassembled-parts.html)
    ncrChildren.push({ label: 'จัดการ NCR', icon: 'fa-exclamation-triangle', href: '/ncr-disassembled-parts.html' });
    
    // NCR Disassembled Parts - รายการอะไหล่ถอดจากสินค้าอื่น (ลบออกเพราะซ้ำ)
    // ncrChildren.push({ label: 'อะไหล่ถอดจากสินค้าอื่น', icon: 'fa-tools', href: '/ncr-disassembled-parts.html' });
    
    // Show as single link (only one item now)
    if (ncrChildren.length === 1) {
      menu.push({
        type: 'link',
        label: ncrChildren[0].label,
        icon: ncrChildren[0].icon,
        href: ncrChildren[0].href,
      });
    } else if (ncrChildren.length > 1) {
      menu.push({
        type: 'dropdown',
        key: 'ncr',
        label: 'NCR',
        icon: 'fa-exclamation-triangle',
        children: ncrChildren,
      });
    }
  }

  // Admin Tools dropdown - Build children dynamically
  const adminChildren = [];
  if (hasWorkflowPermission('menu.users.view')) {
    adminChildren.push({ label: 'จัดการผู้ใช้', icon: 'fa-users-cog', href: '/users-management.html', permission: 'menu.users.view' });
  }
  if (hasRole('admin')) {
    adminChildren.push({ label: 'บทบาท & สิทธิ์', icon: 'fa-user-shield', href: '/roles-management.html', permission: 'menu.roles.view' });
  }
  if (hasWorkflowPermission('menu.settings.view')) {
    adminChildren.push({ label: 'ตั้งค่าระบบ', icon: 'fa-cog', href: '/settings.html', permission: 'menu.settings.view' });
  }
  
  if (adminChildren.length > 0) {
    menu.push({
      type: 'dropdown',
      key: 'admin_tools',
      label: 'ผู้ดูแลระบบ',
      icon: 'fa-shield-alt',
      children: adminChildren,
    });
  }

  // Survey dropdown - Build children dynamically
  // ✅ Smart menu: single item = link, multiple items = dropdown
  const surveyChildren = [];
  if (hasRole('admin', 'manager')) {
    surveyChildren.push({ label: 'รายการแบบสอบถาม', icon: 'fa-list', href: '/surveys-list.html', permission: 'menu.surveys.view' });
  }
  if (hasRole('admin')) {
    surveyChildren.push({ label: 'ตั้งค่าแบบสอบถาม', icon: 'fa-sliders-h', href: '/survey-settings.html', permission: 'menu.survey_settings.view' });
  }
  
  if (surveyChildren.length === 1) {
    menu.push({
      type: 'link',
      label: surveyChildren[0].label,
      icon: surveyChildren[0].icon,
      href: surveyChildren[0].href,
    });
  } else if (surveyChildren.length > 1) {
    menu.push({
      type: 'dropdown',
      key: 'survey',
      label: 'แบบสอบถาม',
      icon: 'fa-clipboard-check',
      children: surveyChildren,
    });
  }

  // KPI dropdown - Build children dynamically
  // ✅ Smart menu: single item = link, multiple items = dropdown
  const kpiChildren = [];
  if (hasRole('admin', 'manager')) {
    kpiChildren.push({ label: 'KPI Admin', icon: 'fa-chart-line', href: '/admin-kpi.html', permission: 'menu.kpi.view' });
    kpiChildren.push({ label: 'KPI Technician', icon: 'fa-tools', href: '/technician-kpi.html', permission: 'menu.kpi.view' });
    kpiChildren.push({ label: 'KPI Transport', icon: 'fa-truck', href: '/transport-kpi.html', permission: 'menu.kpi.view' });
  }
  
  if (kpiChildren.length === 1) {
    menu.push({
      type: 'link',
      label: kpiChildren[0].label,
      icon: kpiChildren[0].icon,
      href: kpiChildren[0].href,
    });
  } else if (kpiChildren.length > 1) {
    menu.push({
      type: 'dropdown',
      key: 'kpi',
      label: 'KPI',
      icon: 'fa-chart-bar',
      children: kpiChildren,
    });
  }

  // Reports dropdown - Build children dynamically
  // ✅ Smart menu: single item = link, multiple items = dropdown
  const reportsChildren = [];
  if (hasWorkflowPermission('menu.reports.view')) {
    reportsChildren.push({ label: 'รายการสินค้าและอะไหล่', icon: 'fa-box', href: '/product-parts-simple.html', permission: 'menu.reports.view' });
    reportsChildren.push({ label: 'ข้อมูลบริษัท', icon: 'fa-building', href: '/company-settings.html', permission: 'menu.reports.view' });
    reportsChildren.push({ label: 'เงื่อนไขบริการ', icon: 'fa-file-contract', href: '/terms-settings.html', permission: 'menu.reports.view' });
  }
  
  // Sales Orders - Only for admin, manager, procurement
  if (hasRole('admin', 'manager', 'procurement')) {
    reportsChildren.push({ label: 'จัดการ Sales Orders', icon: 'fa-shopping-cart', href: '/sales-orders-management.html', permission: 'menu.sales_orders.view' });
  }
  
  // Employee Scores - Only for admin, manager
  if (hasRole('admin', 'manager')) {
    reportsChildren.push({ label: 'คะแนนพนักงาน', icon: 'fa-star', href: '/employee-scores.html', permission: 'menu.employee_scores.view' });
  }
  
  if (reportsChildren.length === 1) {
    menu.push({
      type: 'link',
      label: reportsChildren[0].label,
      icon: reportsChildren[0].icon,
      href: reportsChildren[0].href,
    });
  } else if (reportsChildren.length > 1) {
    menu.push({
      type: 'dropdown',
      key: 'reports',
      label: 'รายงาน',
      icon: 'fa-file-alt',
      children: reportsChildren,
    });
  }

  console.log('✅ Menu built with', menu.length, 'items based on permissions');
  return menu;
}

// ---------------------------
// Render Desktop Menu
// ---------------------------
function renderDesktopMenu(menu) {
  return menu.map(item => {
    if (item.type === 'link') {
      const active = isActiveHref(item.href) ? 'nav-item--active' : '';
      return `
        <a href="${item.href}" class="nav-item ${active}">
          <i class="fas ${item.icon}"></i><span>${item.label}</span>
        </a>
      `;
    }

    const isOpen = openDropdownKey === item.key;
    return `
      <div class="nav-dd ${isOpen ? 'is-open' : ''}" data-dd="${item.key}">
        <button class="nav-item nav-item--dd" type="button" data-dd-btn="${item.key}" aria-expanded="${isOpen ? 'true' : 'false'}">
          <i class="fas ${item.icon}"></i>
          <span>${item.label}</span>
          <i class="fas fa-chevron-down nav-caret"></i>
        </button>

        <div class="nav-dd__panel" data-dd-panel="${item.key}">
          ${item.children.map(ch => `
            <a class="nav-dd__link ${isActiveHref(ch.href) ? 'is-active' : ''}" href="${ch.href}">
              <i class="fas ${ch.icon}"></i><span>${ch.label}</span>
            </a>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
}

// ---------------------------
// Render Mobile Menu
// ---------------------------
function renderMobileMenu(menu) {
  return menu.map(item => {
    if (item.type === 'link') {
      return `
        <a class="m-item ${isActiveHref(item.href) ? 'is-active' : ''}" href="${item.href}">
          <i class="fas ${item.icon}"></i><span>${item.label}</span>
        </a>
      `;
    }

    const isOpen = openAccordionKey === item.key;
    return `
      <div class="m-acc ${isOpen ? 'is-open' : ''}">
        <button class="m-acc__btn" type="button" data-acc-btn="${item.key}" aria-expanded="${isOpen ? 'true' : 'false'}">
          <i class="fas ${item.icon}"></i><span>${item.label}</span>
          <i class="fas fa-chevron-down m-caret"></i>
        </button>
        <div class="m-acc__panel">
          ${item.children.map(ch => `
            <a class="m-sub ${isActiveHref(ch.href) ? 'is-active' : ''}" href="${ch.href}">
              <i class="fas ${ch.icon}"></i><span>${ch.label}</span>
            </a>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
}

// ---------------------------
// HTML Builder
// ---------------------------
function createResponsiveNav() {
  const currentUser = getCurrentUserFromStorage();
  const userName = escapeHtml(currentUser?.full_name || currentUser?.name || 'ผู้ใช้');
  const userRole = currentUser?.role || 'unknown';

  const menu = getMenuModel(userRole);

  return `
    <header class="fsd-nav">
      <div class="fsd-nav__top">
        <a class="fsd-brand" href="/">
          <img class="fsd-brand__logo" src="/images/fasicare-logo.jpg" alt="Fasicare" />
          <div class="fsd-brand__text">
            <div class="fsd-brand__title">Fasicare Service Desk</div>
            <div class="fsd-brand__subtitle">${getRoleTextThai(userRole)}</div>
          </div>
        </a>

        <div class="fsd-actions">
          <div class="fsd-user fsd-hide-mobile">
            <i class="fas fa-user-circle fsd-user__icon"></i>
            <div class="fsd-user__meta">
              <div class="fsd-user__name">${userName}</div>
              <div class="fsd-user__role">${getRoleTextThai(userRole)}</div>
            </div>
          </div>

          <button onclick="logout()" class="fsd-btn fsd-btn--danger fsd-hide-mobile" type="button">
            <i class="fas fa-sign-out-alt"></i>
            <span>ออกจากระบบ</span>
          </button>

          <button onclick="toggleMobileMenu()" class="fsd-btn fsd-btn--ghost fsd-hide-desktop" type="button" aria-label="Open menu">
            <i class="fas ${isMobileMenuOpen ? 'fa-times' : 'fa-bars'}"></i>
          </button>
        </div>
      </div>

      <nav class="fsd-nav__menu fsd-hide-mobile">
        <div class="fsd-nav__menuInner">
          ${renderDesktopMenu(menu)}
        </div>
      </nav>

      <div id="mobile-menu" class="fsd-mobile fsd-hide-desktop ${isMobileMenuOpen ? 'is-open' : ''}">
        <div class="fsd-mobile__inner">
          <div class="fsd-mobile__user">
            <i class="fas fa-user-circle"></i>
            <div>
              <div class="fsd-mobile__name">${userName}</div>
              <div class="fsd-mobile__role">${getRoleTextThai(userRole)}</div>
            </div>
          </div>

          <div class="fsd-mobile__links">
            ${renderMobileMenu(menu)}
          </div>

          <button onclick="logout()" class="fsd-btn fsd-btn--danger fsd-btn--block" type="button">
            <i class="fas fa-sign-out-alt"></i>
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </div>
    </header>
  `;
}

// ---------------------------
// Toggle mobile menu
// ---------------------------
function toggleMobileMenu() {
  isMobileMenuOpen = !isMobileMenuOpen;

  // ✅ เปิด mobile → ปิด dropdown desktop กันเพี้ยน
  if (isMobileMenuOpen) openDropdownKey = null;

  rerenderNav();
}

// ---------------------------
// Bind events
// ---------------------------
function bindNavEvents() {
  // Desktop dropdown
  document.querySelectorAll('[data-dd-btn]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const key = btn.getAttribute('data-dd-btn');
      openDropdownKey = (openDropdownKey === key) ? null : key;
      rerenderNav();
    });
  });

  // ✅ click outside: ต้องทำทุกครั้ง (ห้าม once)
  document.addEventListener('click', (e) => {
    const clickedInside = e.target.closest('.nav-dd');
    const clickedBtn = e.target.closest('[data-dd-btn]');
    if (!clickedInside && !clickedBtn && openDropdownKey) {
      openDropdownKey = null;
      rerenderNav();
    }
  });

  // Mobile accordion
  document.querySelectorAll('[data-acc-btn]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const key = btn.getAttribute('data-acc-btn');
      openAccordionKey = (openAccordionKey === key) ? null : key;
      rerenderNav();
    });
  });
}

function rerenderNav() {
  const holder = document.getElementById('nav-placeholder');
  if (!holder) return;
  holder.innerHTML = createResponsiveNav();
  injectNavStyles();
  // ✅ ป้องกัน bind ซ้ำซ้อน: ใช้ requestAnimationFrame ให้ DOM พร้อม
  requestAnimationFrame(bindNavEvents);
}

// ---------------------------
// Styles
// ---------------------------
function injectNavStyles() {
  if (document.getElementById('fsd-nav-styles')) return;

  const style = document.createElement('style');
  style.id = 'fsd-nav-styles';
  style.textContent = `
    .fsd-nav{ position: sticky; top: 0; z-index: 50; background: #0FA89E; color: #fff; box-shadow: 0 6px 18px rgba(0,0,0,.12); }
    .fsd-nav__top{ display:flex; align-items:center; justify-content:space-between; padding: 10px 16px; gap: 12px; }

    .fsd-brand{ display:flex; align-items:center; gap: 10px; text-decoration:none; color:#fff; min-width: 0; }
    .fsd-brand__logo{ width: 38px; height: 38px; border-radius: 999px; background: #fff; padding: 3px; object-fit: contain; flex: 0 0 auto; }
    .fsd-brand__text{ display:flex; flex-direction:column; line-height: 1.1; min-width:0; }
    .fsd-brand__title{ font-weight: 900; font-size: 18px; white-space: nowrap; overflow:hidden; text-overflow: ellipsis; max-width: 52vw; }
    .fsd-brand__subtitle{ font-size: 12px; opacity: .85; white-space: nowrap; overflow:hidden; text-overflow: ellipsis; max-width: 52vw; }

    .fsd-actions{ display:flex; align-items:center; gap: 10px; min-width: 0; }
    .fsd-user{ display:flex; align-items:center; gap: 8px; min-width: 0; }
    .fsd-user__icon{ font-size: 22px; }
    .fsd-user__meta{ display:flex; flex-direction:column; line-height:1.1; min-width:0; }
    .fsd-user__name{ font-weight: 800; max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fsd-user__role{ font-size: 12px; opacity: .85; }

    .fsd-btn{ display:inline-flex; align-items:center; gap: 8px; border:none; cursor:pointer; padding: 10px 14px; border-radius: 14px; font-weight: 900; font-size: 14px; color:#fff; white-space: nowrap; transition: transform .05s ease, background .15s ease; }
    .fsd-btn:active{ transform: translateY(1px); }
    .fsd-btn--danger{ background:#ef4444; }
    .fsd-btn--danger:hover{ background:#dc2626; }
    .fsd-btn--ghost{ background: rgba(255,255,255,.18); }
    .fsd-btn--ghost:hover{ background: rgba(255,255,255,.26); }
    .fsd-btn--block{ width:100%; justify-content:center; }

    /* Desktop menu row */
    .fsd-nav__menu{ display:flex; align-items:center; justify-content:center; gap: 6px; padding: 8px 16px 10px; border-top: 1px solid rgba(255,255,255,.25); overflow: visible; }
    .fsd-nav__menuInner{ display:inline-flex; align-items:center; justify-content:center; gap: 6px; overflow: visible; }

    .nav-item{ display:inline-flex; align-items:center; gap: 8px; padding: 8px 12px; border-radius: 12px; font-weight: 800; font-size: 13px; color: #fff; text-decoration:none; white-space: nowrap; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12); }
    .nav-item:hover{ background: rgba(255,255,255,.16); border-color: rgba(255,255,255,.18); }
    .nav-item--active{ background: rgba(255,255,255,.22); border-color: rgba(255,255,255,.22); }

    .nav-dd{ position: relative; }
    .nav-caret{ font-size: 12px; opacity: .85; margin-left: 2px; }
    .nav-dd__panel{ position: absolute; top: calc(100% + 8px); left: 0; min-width: 260px; background: #ffffff; color: #111827; border-radius: 14px; box-shadow: 0 12px 28px rgba(0,0,0,.18); padding: 8px; display: none; z-index: 200; }
    .nav-dd.is-open .nav-dd__panel{ display:block; }
    .nav-dd__link{ display:flex; align-items:center; gap: 10px; padding: 10px 10px; border-radius: 12px; text-decoration:none; color:#111827; font-weight: 800; font-size: 13px; }
    .nav-dd__link:hover{ background:#f3f4f6; }
    .nav-dd__link.is-active{ background:#e5f7f6; color:#0b7f78; }

    /* Mobile panel: ✅ ใช้ is-open แทน hidden */
    .fsd-mobile{
      border-top: 1px solid rgba(255,255,255,.25);
      padding: 0 16px;
      background: #0FA89E;
      max-height: 0;
      overflow: hidden;
      transition: max-height .22s ease;
    }
    .fsd-mobile.is-open{
      max-height: 80vh; /* กันจอยาว */
      padding: 12px 16px 14px;
    }
    .fsd-mobile__inner{ display:flex; flex-direction:column; gap: 10px; }

    .fsd-mobile__user{ display:flex; align-items:center; gap: 10px; padding: 10px 12px; border-radius: 14px; background: rgba(255,255,255,.10); border: 1px solid rgba(255,255,255,.14); }
    .fsd-mobile__user i{ font-size: 22px; }
    .fsd-mobile__name{ font-weight: 900; }
    .fsd-mobile__role{ font-size: 12px; opacity: .85; }

    .m-item, .m-acc__btn, .m-sub{
      display:flex; align-items:center; gap: 10px;
      padding: 12px 12px; border-radius: 14px;
      color:#fff; text-decoration:none; font-weight: 900;
      background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12);
    }
    .m-item:hover, .m-acc__btn:hover, .m-sub:hover{ background: rgba(255,255,255,.16); border-color: rgba(255,255,255,.18); }
    .m-item.is-active, .m-sub.is-active{ background: rgba(255,255,255,.22); border-color: rgba(255,255,255,.22); }

    .m-acc__btn{ width: 100%; justify-content: flex-start; cursor:pointer; }
    .m-caret{ margin-left:auto; font-size: 12px; opacity: .85; }
    .m-acc__panel{ display:none; margin-top: 8px; padding-left: 14px; flex-direction:column; gap: 8px; }
    .m-acc.is-open .m-acc__panel{ display:flex; }
    .m-sub{ background: rgba(255,255,255,.06); border-style: dashed; }

    /* Visibility helpers */
    .fsd-hide-mobile{ display:flex; }
    .fsd-hide-desktop{ display:none; }

    @media (max-width: 800px){
      .fsd-hide-mobile{ display:none !important; }
      .fsd-hide-desktop{ display:inline-flex !important; }

      /* ✅ บนมือถือ: แถวเมนูล่างไม่ต้องโชว์ */
      .fsd-nav__menu{ display:none !important; }

      .fsd-brand__subtitle{ display:none; }
      .fsd-brand__title{ max-width: 58vw; }
    }
    @media (max-width: 640px){
      .fsd-nav__top{ padding: 10px 12px; }
      .fsd-btn{ padding: 10px 12px; }
      .fsd-brand__title{ font-size: 16px; }
    }
  `;
  document.head.appendChild(style);
}

// ---------------------------
// Init + responsive auto-fix
// ---------------------------
function initResponsiveNav() {
  const holder = document.getElementById('nav-placeholder');
  if (!holder) {
    console.warn('nav-placeholder not found');
    return;
  }

  // ⭐ Wait for RoleAuth to be ready
  const checkAndRender = () => {
    if (window.RoleAuth && typeof window.RoleAuth.hasRole === 'function') {
      console.log('✅ RoleAuth ready, rendering nav with permissions');
      injectNavStyles();
      holder.innerHTML = createResponsiveNav();
      bindNavEvents();
    } else {
      console.log('⏳ Waiting for RoleAuth...');
      setTimeout(checkAndRender, 50); // Retry after 50ms
    }
  };

  checkAndRender();

  // ✅ เมื่อย่อ/ขยายหน้าจอ: ปิด state ที่ไม่เข้ากัน
  window.addEventListener('resize', () => {
    if (isMobileViewport()) {
      openDropdownKey = null; // desktop dd ไม่ควรค้าง
    } else {
      // กลับ desktop ให้ปิด mobile panel กันค้าง
      isMobileMenuOpen = false;
      openAccordionKey = null;
    }
    rerenderNav();
  }, { passive: true });
}

// expose globals
window.initResponsiveNav = initResponsiveNav;
window.toggleMobileMenu = toggleMobileMenu;
window.logout = logout;
