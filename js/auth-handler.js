/**
 * Global 401 Unauthorized Handler
 * Add this script to any page that makes authenticated API calls
 */

// Axios interceptor for 401 errors
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear auth data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Show alert and redirect
      Swal.fire({
        icon: 'warning',
        title: 'Session หมดอายุ',
        text: 'กรุณา Login ใหม่อีกครั้ง',
        confirmButtonText: 'ไปหน้า Login',
        allowOutsideClick: false
      }).then(() => {
        window.location.href = '/login-test.html';
      });
    }
    return Promise.reject(error);
  }
);

// Check token on page load
function checkAuthOnLoad() {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  if (!token || !user.id) {
    Swal.fire({
      icon: 'warning',
      title: 'กรุณา Login',
      text: 'คุณต้อง Login ก่อนเข้าใช้งาน',
      confirmButtonText: 'ไปหน้า Login',
      allowOutsideClick: false
    }).then(() => {
      window.location.href = '/login-test.html';
    });
    return false;
  }
  return true;
}
