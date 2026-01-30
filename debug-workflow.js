// Debug Workflow Script
// เปิด Console (F12) และวาง script นี้ใน requisition-detail.html

console.log('=== Workflow Debug Info ===');

// 1. Check requisition data
console.log('Requisition Data:', window.requisition);
console.log('Status:', window.requisition?.status);

// 2. Check permissions
const permissions = JSON.parse(localStorage.getItem('permissions') || '[]');
console.log('Permissions:', permissions);
console.log('Has record_details?', permissions.includes('requisitions.record_details'));

// 3. Check user
const user = JSON.parse(localStorage.getItem('user') || '{}');
console.log('User:', user);
console.log('Role:', user.role);

// 4. Check if workflow script loaded
console.log('renderWorkflowActions exists?', typeof renderWorkflowActions !== 'undefined');
console.log('hasWorkflowPermission exists?', typeof hasWorkflowPermission !== 'undefined');
console.log('REQUISITION_STATUSES:', typeof REQUISITION_STATUSES !== 'undefined' ? REQUISITION_STATUSES : 'NOT LOADED');

// 5. Check container
console.log('workflow-actions container:', document.getElementById('workflow-actions'));

// 6. Try to render
if (typeof renderWorkflowActions === 'function' && window.requisition) {
  console.log('Calling renderWorkflowActions...');
  renderWorkflowActions(window.requisition);
} else {
  console.error('Cannot render workflow actions!');
}
