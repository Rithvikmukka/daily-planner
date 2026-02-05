// =================== ACTION BUILDER ===================

// Generate UUID for frontend
function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  } else {
    // Fallback for older browsers
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}

// Get device ID
function getDeviceId() {
  let id = localStorage.getItem("device_id");
  if (!id) {
    id = generateUUID();
    localStorage.setItem("device_id", id);
  }
  return id;
}

// Create standardized offline action
function createOfflineAction(type, payload) {
  return {
    action_id: generateUUID(),
    type: type,
    payload: payload,
    device_id: getDeviceId(),
    timestamp: new Date().toISOString(),
    status: 'pending', // pending, processing, synced, failed
    synced: false,
    retry_count: 0,
    last_error: null
  };
}

// Export globally
window.actionBuilder = {
  generateUUID,
  getDeviceId,
  createOfflineAction
};
