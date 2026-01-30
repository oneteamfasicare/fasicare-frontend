/**
 * API Configuration for Fasicare Service Desk
 * 
 * This file centralizes API URL configuration for all frontend pages.
 * Automatically detects environment (localhost vs production).
 */

const CONFIG = {
  // Production API URL (will be set after backend deployment)
  // TODO: Update this URL after deploying backend to Render/Railway/VPS
  PRODUCTION_API_URL: 'https://api.fasicarefsd.com/api',
  
  // Development API URL
  DEVELOPMENT_API_URL: 'http://localhost:3000/api',
  
  // Current API URL (auto-detected)
  API_URL: null,
  
  // Request timeout (milliseconds)
  TIMEOUT: 30000,
  
  // File upload settings
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_FILE_TYPES: [
    'image/jpeg',
    'image/png', 
    'image/gif',
    'image/webp',
    'application/pdf',
    'video/mp4',
    'video/quicktime'
  ],
  
  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  
  // Auto-refresh intervals
  DASHBOARD_REFRESH_INTERVAL: 60000, // 1 minute
  TICKET_LIST_REFRESH_INTERVAL: 30000 // 30 seconds
};

// Auto-detect environment
(function() {
  const hostname = window.location.hostname;
  
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.')) {
    // Development environment
    CONFIG.API_URL = CONFIG.DEVELOPMENT_API_URL;
    console.log('🔧 Development Mode: API =', CONFIG.API_URL);
  } else if (hostname.includes('sandbox.novita.ai')) {
    // Sandbox environment (testing)
    CONFIG.API_URL = 'https://3000-imf8oxd6mzfrt9etdihk1-0e616f0a.sandbox.novita.ai/api';
    console.log('🧪 Sandbox Mode: API =', CONFIG.API_URL);
  } else {
    // Production environment
    CONFIG.API_URL = CONFIG.PRODUCTION_API_URL;
    console.log('🚀 Production Mode: API =', CONFIG.API_URL);
  }
})();

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}
