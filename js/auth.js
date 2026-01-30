/**
 * Authentication & Permission System
 * Fasicare Service Desk - Dynamic Permission System
 * 
 * Source of Truth: Backend API (/api/auth/login, /api/auth/me)
 * NO hardcoded permissions allowed!
 */

const API_BASE_URL = window.location.origin;

// ============================================
// Storage Keys
// ============================================
const STORAGE_KEYS = {
    TOKEN: 'auth_token',
    USER: 'user',
    PERMISSIONS: 'permissions'
};

// ============================================
// Authentication State
// ============================================

/**
 * Get auth token from localStorage
 */
function getToken() {
    return localStorage.getItem(STORAGE_KEYS.TOKEN);
}

/**
 * Get current user from localStorage
 */
function getCurrentUser() {
    const userStr = localStorage.getItem(STORAGE_KEYS.USER);
    if (!userStr) return null;
    
    try {
        return JSON.parse(userStr);
    } catch (e) {
        console.error('Error parsing user data:', e);
        return null;
    }
}

/**
 * Get user permissions from localStorage
 * This is the ONLY source of truth for permissions
 */
function getPermissions() {
    const permsStr = localStorage.getItem(STORAGE_KEYS.PERMISSIONS);
    if (!permsStr) return [];
    
    try {
        return JSON.parse(permsStr);
    } catch (e) {
        console.error('Error parsing permissions:', e);
        return [];
    }
}

/**
 * Save auth data to localStorage
 */
function saveAuthData(token, user, permissions) {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.PERMISSIONS, JSON.stringify(permissions));
}

/**
 * Clear auth data from localStorage
 */
function clearAuthData() {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.PERMISSIONS);
}

/**
 * Check if user is authenticated
 */
function isAuthenticated() {
    return !!getToken() && !!getCurrentUser();
}

// ============================================
// Permission Checks (Dynamic - from Backend)
// ============================================

/**
 * Check if user has specific permission
 * @param {string} permissionCode - Permission code (e.g., 'tickets.view')
 * @returns {boolean}
 */
function can(permissionCode) {
    const permissions = getPermissions();
    return permissions.includes(permissionCode);
}

/**
 * Check if user has ANY of the specified permissions (OR logic)
 * @param {string[]} permissionCodes - Array of permission codes
 * @returns {boolean}
 */
function canAny(...permissionCodes) {
    const permissions = getPermissions();
    return permissionCodes.some(code => permissions.includes(code));
}

/**
 * Check if user has ALL of the specified permissions (AND logic)
 * @param {string[]} permissionCodes - Array of permission codes
 * @returns {boolean}
 */
function canAll(...permissionCodes) {
    const permissions = getPermissions();
    return permissionCodes.every(code => permissions.includes(code));
}

/**
 * Check if user has specific role
 * Note: Role checks should be minimal - prefer permission checks
 */
function hasRole(role) {
    const user = getCurrentUser();
    if (!user || !user.role) return false;
    
    if (Array.isArray(role)) {
        return role.includes(user.role);
    }
    return user.role === role;
}

// ============================================
// API Calls
// ============================================

/**
 * Login user
 * @param {string} email 
 * @param {string} password 
 * @returns {Promise<{success: boolean, token?: string, user?: object, permissions?: string[], message?: string}>}
 */
async function login(email, password) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (data.success && data.token) {
            // Save auth data from login response
            saveAuthData(data.token, data.user, data.permissions || []);
            return data;
        }

        return data;
    } catch (error) {
        console.error('Login error:', error);
        return {
            success: false,
            message: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ'
        };
    }
}

/**
 * Logout user
 */
function logout() {
    clearAuthData();
    window.location.href = '/login-test.html';
}

/**
 * Refresh user permissions from /api/auth/me
 * Call this after permission changes
 */
async function refreshPermissions() {
    const token = getToken();
    if (!token) return false;

    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (data.success && data.permissions) {
            // Update only permissions (keep token and user)
            localStorage.setItem(STORAGE_KEYS.PERMISSIONS, JSON.stringify(data.permissions));
            return true;
        }

        return false;
    } catch (error) {
        console.error('Refresh permissions error:', error);
        return false;
    }
}

// ============================================
// UI Helpers
// ============================================

/**
 * Hide element if user doesn't have permission
 * @param {string} elementId - Element ID
 * @param {string} permissionCode - Required permission
 */
function hideIfNoPerm(elementId, permissionCode) {
    if (!can(permissionCode)) {
        const element = document.getElementById(elementId);
        if (element) {
            element.style.display = 'none';
        }
    }
}

/**
 * Show element only if user has permission
 * @param {string} elementId - Element ID
 * @param {string} permissionCode - Required permission
 */
function showIfHasPerm(elementId, permissionCode) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    if (can(permissionCode)) {
        element.style.display = '';
    } else {
        element.style.display = 'none';
    }
}

/**
 * Disable element if user doesn't have permission
 * @param {string} elementId - Element ID
 * @param {string} permissionCode - Required permission
 */
function disableIfNoPerm(elementId, permissionCode) {
    if (!can(permissionCode)) {
        const element = document.getElementById(elementId);
        if (element) {
            element.disabled = true;
            element.style.opacity = '0.5';
            element.style.cursor = 'not-allowed';
        }
    }
}

// ============================================
// Page Protection
// ============================================

/**
 * Require authentication to access page
 * Redirect to login if not authenticated
 */
function requireAuth(redirectUrl = '/login-test.html') {
    if (!isAuthenticated()) {
        window.location.href = redirectUrl;
        return false;
    }
    return true;
}

/**
 * Require specific permission to access page
 * Show 403 or redirect if no permission
 * @param {string|string[]} permissionCode - Required permission(s)
 * @param {boolean} showForbidden - Show 403 page instead of redirect
 */
function requirePermission(permissionCode, showForbidden = false) {
    // First check auth
    if (!requireAuth()) return false;

    // Check permission
    const hasAccess = Array.isArray(permissionCode)
        ? canAny(...permissionCode)
        : can(permissionCode);

    if (!hasAccess) {
        if (showForbidden) {
            showForbiddenPage(permissionCode);
        } else {
            alert('คุณไม่มีสิทธิ์เข้าถึงหน้านี้');
            window.location.href = getDefaultPageByRole();
        }
        return false;
    }

    return true;
}

/**
 * Get default page by user role
 */
function getDefaultPageByRole() {
    const user = getCurrentUser();
    if (!user || !user.role) {
        return '/dashboard-test.html';
    }

    const roleDefaultPages = {
        'admin': '/dashboard-test.html',
        'manager': '/dashboard-test.html',
        'technician': '/technician-dashboard.html',
        'transport_installer': '/technician-dashboard.html',
        'warehouse': '/requisitions.html',
        'support': '/support-dashboard.html',
        'ncr_owner': '/ncr-management.html',
        'accounting': '/ncr-disassembled-parts.html'
    };

    return roleDefaultPages[user.role] || '/dashboard-test.html';
}

/**
 * Show 403 Forbidden page
 */
function showForbiddenPage(requiredPermission) {
    const defaultPage = getDefaultPageByRole();
    
    document.body.innerHTML = `
        <div class="min-h-screen flex items-center justify-center bg-gray-100">
            <div class="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
                <div class="text-red-500 text-6xl mb-4">
                    <i class="fas fa-lock"></i>
                </div>
                <h1 class="text-3xl font-bold text-gray-800 mb-2">403</h1>
                <h2 class="text-xl text-gray-600 mb-4">ไม่มีสิทธิ์เข้าถึง</h2>
                <p class="text-gray-600 mb-6">
                    คุณไม่มีสิทธิ์เข้าถึงหน้านี้
                </p>
                <div class="bg-gray-100 p-4 rounded mb-6 text-left">
                    <p class="text-sm text-gray-600 mb-2"><strong>ผู้ใช้:</strong> ${getCurrentUser()?.username || 'N/A'}</p>
                    <p class="text-sm text-gray-600 mb-2"><strong>Role:</strong> ${getCurrentUser()?.role || 'N/A'}</p>
                    <p class="text-sm text-gray-600"><strong>สิทธิ์ที่ต้องการ:</strong> ${Array.isArray(requiredPermission) ? requiredPermission.join(' หรือ ') : requiredPermission}</p>
                </div>
                <button 
                    onclick="window.location.href='${defaultPage}'" 
                    class="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-6 rounded">
                    กลับสู่หน้าหลัก
                </button>
            </div>
        </div>
    `;
}

// ============================================
// Export to window
// ============================================
window.Auth = {
    // State
    getToken,
    getCurrentUser,
    getPermissions,
    isAuthenticated,
    getDefaultPageByRole,
    
    // Permission checks
    can,
    canAny,
    canAll,
    hasRole,
    
    // API
    login,
    logout,
    refreshPermissions,
    
    // UI helpers
    hideIfNoPerm,
    showIfHasPerm,
    disableIfNoPerm,
    
    // Page protection
    requireAuth,
    requirePermission,
    showForbiddenPage
};

console.log('✅ Auth system loaded (Dynamic permissions from backend)');
