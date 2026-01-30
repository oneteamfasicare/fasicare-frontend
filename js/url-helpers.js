/**
 * URL Helper Functions for Hybrid Deployment
 * 
 * These functions help resolve file URLs correctly for both
 * development (localhost) and production (Cloudflare + Backend API)
 */

/**
 * Get the base URL for backend API (without /api suffix)
 * @returns {string} Base backend URL
 */
function getBackendBaseUrl() {
  if (typeof CONFIG === 'undefined') {
    console.error('CONFIG not loaded! Make sure config.js is included.');
    return 'http://localhost:3000';
  }
  // Remove /api from the end
  return CONFIG.API_URL.replace(/\/api$/, '');
}

/**
 * Resolve file source URL for uploads
 * Handles both relative paths and full URLs
 * 
 * @param {object|string} fileData - File data object or path string
 * @returns {string} Full URL to the file
 */
function resolveFileUrl(fileData) {
  // Handle string input
  if (typeof fileData === 'string') {
    const path = fileData.trim();
    
    // Already a full URL
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    
    // Relative path - prepend backend URL
    const cleanPath = path.startsWith('/') ? path : '/' + path;
    return getBackendBaseUrl() + cleanPath;
  }
  
  // Handle object input (legacy format)
  const fd = String(fileData?.file_data || '');
  if (fd) {
    if (fd.startsWith('http://') || fd.startsWith('https://')) {
      return fd;
    }
    const cleanFd = fd.startsWith('/') ? fd : '/' + fd;
    return getBackendBaseUrl() + cleanFd;
  }
  
  const fp = String(fileData?.file_path || '').replaceAll('\\', '/').replace(/^\\/+/, '');
  if (fp) {
    return getBackendBaseUrl() + '/' + fp;
  }
  
  return '';
}

/**
 * Resolve upload file URL
 * @param {string} path - Upload path (e.g., 'uploads/tickets/image.jpg')
 * @returns {string} Full URL
 */
function resolveUploadUrl(path) {
  if (!path) return '';
  
  // Already full URL
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  
  // Ensure path starts with /
  const cleanPath = path.startsWith('/') ? path : '/' + path;
  return getBackendBaseUrl() + cleanPath;
}

/**
 * Check if file is an image by extension
 * @param {object} fileData - File data object
 * @returns {boolean}
 */
function isImageFile(fileData) {
  const s = `${fileData?.file_name || ''} ${fileData?.file_path || ''}`.toLowerCase();
  return /\.(png|jpe?g|webp|gif|bmp)$/i.test(s);
}

/**
 * Check if file is a video by extension
 * @param {object} fileData - File data object
 * @returns {boolean}
 */
function isVideoFile(fileData) {
  const s = `${fileData?.file_name || ''} ${fileData?.file_path || ''}`.toLowerCase();
  return /\.(mp4|webm|mov|avi|mkv)$/i.test(s);
}

// Export for compatibility
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getBackendBaseUrl,
    resolveFileUrl,
    resolveUploadUrl,
    isImageFile,
    isVideoFile
  };
}
