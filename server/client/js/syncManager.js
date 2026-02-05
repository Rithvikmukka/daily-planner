// =================== SYNC MANAGER ===================

// Sync lock to prevent concurrent operations
let isSyncing = false;

// Send action to server based on type
async function sendToServer(action) {
  const { type, payload } = action;
  const headers = {
    "Content-Type": "application/json",
    "X-Device-ID": action.device_id
  };

  try {
    let response;
    
    switch (type) {
      case window.offlineQueue.ACTION_TYPES.CREATE_TASK:
        response = await fetch(`/api/tasks`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });
        break;
        
      case window.offlineQueue.ACTION_TYPES.UPDATE_TASK:
        response = await fetch(`/api/tasks/${payload.id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            completed: payload.completed,
            is_focus: payload.is_focus
          })
        });
        break;
        
      case window.offlineQueue.ACTION_TYPES.DELETE_TASK:
        response = await fetch(`/api/tasks/${payload.id}`, {
          method: 'DELETE',
          headers
        });
        break;
        
      case window.offlineQueue.ACTION_TYPES.CREATE_PROJECT:
        response = await fetch(`/api/projects`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });
        break;
        
      case window.offlineQueue.ACTION_TYPES.UPDATE_PROJECT:
        response = await fetch(`/api/projects/${payload.id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            name: payload.name
          })
        });
        break;
        
      case window.offlineQueue.ACTION_TYPES.DELETE_PROJECT:
        response = await fetch(`/api/projects/${payload.id}`, {
          method: 'DELETE',
          headers
        });
        break;
        
      default:
        throw new Error(`Unknown action type: ${type}`);
    }
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
    
  } catch (error) {
    console.error(`Failed to sync action ${action.action_id}:`, error);
    throw error;
  }
}

// Sync all unsynced actions with lock mechanism
async function syncActions() {
  // Prevent concurrent sync operations
  if (isSyncing) {
    console.log('Sync already in progress, skipping');
    return { success: false, reason: 'Sync already in progress' };
  }

  try {
    isSyncing = true;
    console.log('🔄 Starting sync process...');
    
    const queue = window.offlineQueue.getQueue();
    const unsyncedActions = queue.filter(action => !action.synced);
    
    if (unsyncedActions.length === 0) {
      console.log('No actions to sync');
      return { success: true, synced: 0 };
    }
    
    console.log(`Syncing ${unsyncedActions.length} actions...`);
    
    let syncedCount = 0;
    
    // Process actions sequentially
    for (const action of unsyncedActions) {
      try {
        // Mark as processing
        action.status = 'processing';
        window.offlineQueue.updateQueue(queue);
        
        await sendToServer(action);
        
        // Mark as synced
        action.synced = true;
        action.status = 'synced';
        syncedCount++;
        
        console.log(`Successfully synced action: ${action.action_id}`);
        
      } catch (error) {
        console.error(`Failed to sync action ${action.action_id}, stopping sync:`, error);
        
        // Mark as failed
        action.status = 'failed';
        window.offlineQueue.updateQueue(queue);
        
        // Stop on first failure as per requirements
        break;
      }
    }
    
    // Update queue with final status
    window.offlineQueue.updateQueue(queue);
    
    // Remove synced actions
    window.offlineQueue.removeSyncedActions();
    
    console.log(`Sync completed: ${syncedCount}/${unsyncedActions.length} actions synced`);
    
    return { 
      success: syncedCount === unsyncedActions.length, 
      synced: syncedCount,
      total: unsyncedActions.length 
    };
    
  } catch (error) {
    console.error('Sync failed:', error);
    return { success: false, error: error.message };
  } finally {
    isSyncing = false;
    console.log('🔄 Sync process completed');
  }
}

// Check if currently syncing
function getSyncStatus() {
  return {
    isSyncing,
    queueCount: window.offlineQueue.getUnsyncedCount()
  };
}

// Check if online and attempt sync
function attemptSync() {
  if (navigator.onLine) {
    syncActions();
  } else {
    console.log('Device offline, skipping sync');
  }
}

// Export globally
window.syncManager = {
  syncActions,
  sendToServer,
  attemptSync,
  getSyncStatus
};
