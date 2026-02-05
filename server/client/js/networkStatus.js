// =================== NETWORK STATUS HELPER ===================

// Check if online
function isOnline() {
  return navigator.onLine;
}

// Show offline indicator
function showOfflineIndicator() {
  const statusEl = document.getElementById('status');
  if (statusEl) {
    statusEl.innerText = 'Offline 🔴';
    statusEl.style.color = '#ff4444';
  }
  
  // Add offline class to body for styling
  document.body.classList.add('offline-mode');
}

// Show online indicator
function showOnlineIndicator() {
  const statusEl = document.getElementById('status');
  if (statusEl) {
    statusEl.innerText = 'Online 🟢';
    statusEl.style.color = '#44ff44';
  }
  
  // Remove offline class from body
  document.body.classList.remove('offline-mode');
}

// Update network status display
function updateNetworkStatus() {
  if (isOnline()) {
    showOnlineIndicator();
  } else {
    showOfflineIndicator();
  }
}

// Export globally
window.networkStatus = {
  isOnline,
  showOfflineIndicator,
  showOnlineIndicator,
  updateNetworkStatus
};
