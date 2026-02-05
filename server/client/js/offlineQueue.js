// =================== OFFLINE QUEUE STORAGE ===================

const OFFLINE_ACTIONS_KEY = 'offline_actions';

// Action Types
const ACTION_TYPES = {
  CREATE_TASK: 'CREATE_TASK',
  UPDATE_TASK: 'UPDATE_TASK',
  DELETE_TASK: 'DELETE_TASK',
  CREATE_PROJECT: 'CREATE_PROJECT',
  UPDATE_PROJECT: 'UPDATE_PROJECT',
  DELETE_PROJECT: 'DELETE_PROJECT'
};

// Get queue from localStorage
function getQueue() {
  try {
    const queue = localStorage.getItem(OFFLINE_ACTIONS_KEY);
    return queue ? JSON.parse(queue) : [];
  } catch (error) {
    console.error('Failed to read offline queue:', error);
    return [];
  }
}

// Add action to queue with deduplication
function addToQueue(action) {
  try {
    const queue = getQueue();
    
    // Check for duplicate action by action_id
    const existingIndex = queue.findIndex(existing => existing.action_id === action.action_id);
    if (existingIndex !== -1) {
      console.log('Duplicate action detected, ignoring:', action.action_id);
      return false;
    }
    
    // Check for duplicate operations on same entity
    const duplicateOperation = queue.find(existing => 
      existing.type === action.type && 
      existing.payload.id === action.payload.id &&
      !existing.synced
    );
    if (duplicateOperation) {
      console.log('Duplicate operation detected, replacing:', action.action_id);
      // Replace the existing unsynced action
      queue[queue.indexOf(duplicateOperation)] = action;
    } else {
      // Add new action
      queue.push(action);
    }
    
    localStorage.setItem(OFFLINE_ACTIONS_KEY, JSON.stringify(queue));
    console.log('Action added to offline queue:', action);
    return true;
  } catch (error) {
    console.error('Failed to add action to queue:', error);
    return false;
  }
}

// Update entire queue
function updateQueue(queue) {
  try {
    localStorage.setItem(OFFLINE_ACTIONS_KEY, JSON.stringify(queue));
    return true;
  } catch (error) {
    console.error('Failed to update queue:', error);
    return false;
  }
}

// Remove synced actions
function removeSyncedActions() {
  try {
    const queue = getQueue();
    const unsyncedActions = queue.filter(action => !action.synced);
    updateQueue(unsyncedActions);
    return unsyncedActions;
  } catch (error) {
    console.error('Failed to remove synced actions:', error);
    return getQueue();
  }
}

// Clear entire queue (debug helper)
function clearQueue() {
  try {
    localStorage.removeItem(OFFLINE_ACTIONS_KEY);
    console.log('Offline queue cleared');
    return true;
  } catch (error) {
    console.error('Failed to clear queue:', error);
    return false;
  }
}

// Get actions by status
function getActionsByStatus(status) {
  const queue = getQueue();
  return queue.filter(action => action.status === status);
}

// Get failed actions for retry
function getFailedActions() {
  return getActionsByStatus('failed');
}

// Get pending actions count
function getPendingCount() {
  return getActionsByStatus('pending').length;
}

// Get processing actions count
function getProcessingCount() {
  return getActionsByStatus('processing').length;
}

// Get failed actions count
function getFailedCount() {
  return getActionsByStatus('failed').length;
}

// Export globally
window.offlineQueue = {
  getQueue,
  addToQueue,
  updateQueue,
  removeSyncedActions,
  clearQueue,
  getUnsyncedCount: getPendingCount, // Keep for compatibility
  getActionsByStatus,
  getFailedActions,
  getPendingCount,
  getProcessingCount,
  getFailedCount,
  ACTION_TYPES
};
