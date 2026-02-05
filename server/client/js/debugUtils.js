// =================== DEBUG UTILITIES ===================

// Create debug panel
function createDebugPanel() {
  const panel = document.createElement('div');
  panel.id = 'debug-panel';
  panel.style.cssText = `
    position: fixed;
    top: 10px;
    right: 10px;
    background: #333;
    color: white;
    padding: 15px;
    border-radius: 5px;
    font-family: monospace;
    font-size: 12px;
    z-index: 9999;
    min-width: 250px;
    max-width: 300px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
  `;
  
  panel.innerHTML = `
    <h4 style="margin: 0 0 10px 0; color: #4CAF50;">🔧 Debug Panel</h4>
    <div style="margin-bottom: 10px;">
      <strong>Queue:</strong> <span id="queue-count">0</span> items
    </div>
    <div style="margin-bottom: 10px;">
      <strong>Pending:</strong> <span id="pending-count">0</span>
    </div>
    <div style="margin-bottom: 10px;">
      <strong>Processing:</strong> <span id="processing-count">0</span>
    </div>
    <div style="margin-bottom: 10px;">
      <strong>Failed:</strong> <span id="failed-count">0</span>
    </div>
    <div style="margin-bottom: 10px;">
      <strong>Network:</strong> <span id="network-status">Unknown</span>
    </div>
    <div style="margin-bottom: 10px;">
      <strong>Syncing:</strong> <span id="sync-status">No</span>
    </div>
    <div style="margin-bottom: 15px;">
      <strong>Device ID:</strong> <span id="device-id">Unknown</span>
    </div>
    <button onclick="showQueue()" style="width: 100%; margin-bottom: 5px; padding: 5px; background: #555; color: white; border: none; border-radius: 3px; cursor: pointer;">Show Queue</button>
    <button onclick="clearQueue()" style="width: 100%; margin-bottom: 5px; padding: 5px; background: #f44336; color: white; border: none; border-radius: 3px; cursor: pointer;">Clear Queue</button>
    <button onclick="forceSync()" style="width: 100%; margin-bottom: 5px; padding: 5px; background: #2196F3; color: white; border: none; border-radius: 3px; cursor: pointer;">Force Sync</button>
    <button onclick="testOfflineFlow()" style="width: 100%; margin-bottom: 5px; padding: 5px; background: #FF9800; color: white; border: none; border-radius: 3px; cursor: pointer;">Test Offline Flow</button>
    <button onclick="testSyncFailureRecovery()" style="width: 100%; margin-bottom: 5px; padding: 5px; background: #FF5722; color: white; border: none; border-radius: 3px; cursor: pointer;">Test Failure Recovery</button>
    <button onclick="testDuplicatePrevention()" style="width: 100%; margin-bottom: 5px; padding: 5px; background: #E91E63; color: white; border: none; border-radius: 3px; cursor: pointer;">Test Duplicates</button>
    <button onclick="testDeviceIdIsolation()" style="width: 100%; margin-bottom: 5px; padding: 5px; background: #9C27B0; color: white; border: none; border-radius: 3px; cursor: pointer;">Test Device Isolation</button>
    <button onclick="testMultiTabCoordination()" style="width: 100%; margin-bottom: 5px; padding: 5px; background: #673AB7; color: white; border: none; border-radius: 3px; cursor: pointer;">Test Multi-Tab</button>
    <button onclick="toggleOfflineMode()" style="width: 100%; padding: 5px; background: #9E9E9E; color: white; border: none; border-radius: 3px; cursor: pointer;">Toggle Offline</button>
    <button onclick="toggleDebugPanel()" style="width: 100%; margin-top: 5px; padding: 5px; background: #666; color: white; border: none; border-radius: 3px; cursor: pointer;">Hide Panel</button>
  `;
  
  document.body.appendChild(panel);
  updateDebugInfo();
}

// Test offline → online flow
function testOfflineFlow() {
  console.log('🧪 Starting Offline → Online Flow Test...');
  
  // Step 1: Simulate offline
  window.networkStatus.showOfflineIndicator();
  console.log('📴 Step 1: Simulated offline mode');
  
  // Step 2: Create test data
  setTimeout(() => {
    console.log('📝 Step 2: Creating test data...');
    
    // Create test project
    const projectInput = document.getElementById('projectName');
    projectInput.value = 'Test Project - Offline Flow';
    document.querySelector('.add-project button').click();
    
    // Create test tasks
    setTimeout(() => {
      const taskInput = document.getElementById('taskInput');
      taskInput.value = 'Test Task 1 - Offline';
      document.querySelector('.add-task button').click();
      
      setTimeout(() => {
        taskInput.value = 'Test Task 2 - Offline';
        document.querySelector('.add-task button').click();
        
        setTimeout(() => {
          taskInput.value = 'Test Task 3 - Offline';
          document.querySelector('.add-task button').click();
          
          console.log('✅ Step 3: Test data created');
          console.log('📊 Queue status:', {
            pending: window.offlineQueue.getPendingCount(),
            processing: window.offlineQueue.getProcessingCount(),
            failed: window.offlineQueue.getFailedCount()
          });
          
          // Step 4: Simulate coming back online
          setTimeout(() => {
            console.log('📶 Step 4: Simulating coming back online...');
            window.networkStatus.showOnlineIndicator();
            window.syncManager.attemptSync();
            
            // Step 5: Check results
            setTimeout(() => {
              console.log('🔍 Step 5: Checking sync results...');
              const queue = window.offlineQueue.getQueue();
              const synced = queue.filter(a => a.status === 'synced').length;
              const failed = queue.filter(a => a.status === 'failed').length;
              
              console.log('📊 Final Results:');
              console.log(`- Synced: ${synced}`);
              console.log(`- Failed: ${failed}`);
              console.log(`- Remaining: ${queue.length - synced - failed}`);
              
              if (synced > 0 && failed === 0) {
                console.log('✅ OFFLINE → ONLINE SYNC TEST PASSED!');
              } else {
                console.log('❌ OFFLINE → ONLINE SYNC TEST FAILED!');
              }
            }, 3000);
          }, 2000);
        }, 500);
      }, 500);
    }, 1000);
  }, 1000);
}

// Update debug information
function updateDebugInfo() {
  const queueCount = document.getElementById('queue-count');
  const pendingCount = document.getElementById('pending-count');
  const processingCount = document.getElementById('processing-count');
  const failedCount = document.getElementById('failed-count');
  const networkStatus = document.getElementById('network-status');
  const syncStatus = document.getElementById('sync-status');
  const deviceId = document.getElementById('device-id');
  
  if (queueCount) queueCount.textContent = window.offlineQueue.getUnsyncedCount();
  if (pendingCount) pendingCount.textContent = window.offlineQueue.getPendingCount();
  if (processingCount) processingCount.textContent = window.offlineQueue.getProcessingCount();
  if (failedCount) failedCount.textContent = window.offlineQueue.getFailedCount();
  if (networkStatus) networkStatus.textContent = window.networkStatus.isOnline() ? 'Online' : 'Offline';
  if (syncStatus) {
    const syncInfo = window.syncManager.getSyncStatus();
    syncStatus.textContent = syncInfo.isSyncing ? 'Yes' : 'No';
  }
  if (deviceId) deviceId.textContent = window.actionBuilder.getDeviceId().substring(0, 8) + '...';
}

// Test sync failure recovery
function testSyncFailureRecovery() {
  console.log('🧪 Starting Sync Failure Recovery Test...');
  
  // Step 1: Create test data offline
  window.networkStatus.showOfflineIndicator();
  console.log('📴 Step 1: Simulated offline mode');
  
  setTimeout(() => {
    console.log('📝 Step 2: Creating test data...');
    
    // Create test task
    const taskInput = document.getElementById('taskInput');
    taskInput.value = 'Test Task - Failure Recovery';
    document.querySelector('.add-task button').click();
    
    setTimeout(() => {
      console.log('✅ Step 3: Test data created');
      console.log('📊 Queue status:', {
        pending: window.offlineQueue.getPendingCount(),
        processing: window.offlineQueue.getProcessingCount(),
        failed: window.offlineQueue.getFailedCount()
      });
      
      // Step 4: Simulate server failure by breaking safeRequest
      console.log('� Step 4: Simulating server failure...');
      const originalFetch = window.fetch;
      window.fetch = () => Promise.reject(new Error('Simulated server failure'));
      
      // Step 5: Attempt sync (should fail)
      setTimeout(() => {
        console.log('🔄 Step 5: Attempting sync (should fail)...');
        window.networkStatus.showOnlineIndicator();
        window.syncManager.attemptSync();
        
        // Step 6: Check failure handling
        setTimeout(() => {
          console.log('🔍 Step 6: Checking failure handling...');
          const queue = window.offlineQueue.getQueue();
          const failed = queue.filter(a => a.status === 'failed').length;
          const pending = queue.filter(a => a.status === 'pending').length;
          
          console.log('📊 Failure Results:');
          console.log(`- Failed: ${failed}`);
          console.log(`- Pending: ${pending}`);
          
          // Step 7: Restore server and retry
          console.log('🔧 Step 7: Restoring server and retrying...');
          window.fetch = originalFetch;
          
          setTimeout(() => {
            console.log('🔄 Step 8: Retrying sync...');
            window.syncManager.attemptSync();
            
            // Step 9: Check recovery
            setTimeout(() => {
              console.log('🔍 Step 9: Checking recovery...');
              const finalQueue = window.offlineQueue.getQueue();
              const synced = finalQueue.filter(a => a.status === 'synced').length;
              const finalFailed = finalQueue.filter(a => a.status === 'failed').length;
              
              console.log('📊 Recovery Results:');
              console.log(`- Synced: ${synced}`);
              console.log(`- Failed: ${finalFailed}`);
              
              if (synced > 0 && finalFailed === 0) {
                console.log('✅ SYNC FAILURE RECOVERY TEST PASSED!');
              } else {
                console.log('❌ SYNC FAILURE RECOVERY TEST FAILED!');
                showQueue();
              }
            }, 3000);
          }, 1000);
        }, 2000);
      }, 1000);
    }, 1000);
  }, 1000);
}

// Update debug information
function updateDebugInfo() {
  const queueCount = document.getElementById('queue-count');
  const pendingCount = document.getElementById('pending-count');
  const processingCount = document.getElementById('processing-count');
  const failedCount = document.getElementById('failed-count');
  const networkStatus = document.getElementById('network-status');
  const syncStatus = document.getElementById('sync-status');
  const deviceId = document.getElementById('device-id');
  
  if (queueCount) queueCount.textContent = window.offlineQueue.getUnsyncedCount();
  if (pendingCount) pendingCount.textContent = window.offlineQueue.getPendingCount();
  if (processingCount) processingCount.textContent = window.offlineQueue.getProcessingCount();
  if (failedCount) failedCount.textContent = window.offlineQueue.getFailedCount();
  if (networkStatus) networkStatus.textContent = window.networkStatus.isOnline() ? 'Online' : 'Offline';
  if (syncStatus) {
    const syncInfo = window.syncManager.getSyncStatus();
    syncStatus.textContent = syncInfo.isSyncing ? 'Yes' : 'No';
  }
  if (deviceId) deviceId.textContent = window.actionBuilder.getDeviceId().substring(0, 8) + '...';
}

// Test duplicate prevention
function testDuplicatePrevention() {
  console.log('🧪 Starting Duplicate Prevention Test...');
  
  // Clear queue first
  window.offlineQueue.clearQueue();
  
  // Step 1: Create same task multiple times rapidly
  console.log('📝 Step 1: Creating duplicate tasks rapidly...');
  const taskInput = document.getElementById('taskInput');
  const originalValue = 'Test Task - Duplicate Prevention';
  
  // Create task 5 times rapidly
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      taskInput.value = originalValue;
      document.querySelector('.add-task button').click();
      console.log(`📝 Created task ${i + 1}/5`);
    }, i * 100);
  }
  
  // Step 2: Check deduplication after all creations
  setTimeout(() => {
    console.log('🔍 Step 2: Checking deduplication results...');
    const queue = window.offlineQueue.getQueue();
    const taskActions = queue.filter(a => a.type === window.offlineQueue.ACTION_TYPES.CREATE_TASK);
    
    console.log('� Deduplication Results:');
    console.log(`- Total CREATE_TASK actions: ${taskActions.length}`);
    console.log(`- Expected: 1 (latest)`);
    console.log(`- Actual: ${taskActions.length}`);
    
    // Step 3: Test checkbox rapid toggling
    console.log('🔄 Step 3: Testing rapid checkbox updates...');
    
    // Find first task and toggle checkbox rapidly
    const firstTask = taskActions[0];
    if (firstTask) {
      const checkboxes = document.querySelectorAll('#taskList input[type="checkbox"]');
      if (checkboxes.length > 0) {
        const checkbox = checkboxes[0];
        
        // Toggle checkbox 5 times rapidly
        for (let i = 0; i < 5; i++) {
          setTimeout(() => {
            checkbox.checked = !checkbox.checked;
            checkbox.dispatchEvent(new Event('change'));
            console.log(`🔄 Toggled checkbox ${i + 1}/5`);
          }, i * 100);
        }
      }
    }
    
    // Step 4: Check update deduplication
    setTimeout(() => {
      console.log('🔍 Step 4: Checking update deduplication...');
      const finalQueue = window.offlineQueue.getQueue();
      const updateActions = finalQueue.filter(a => a.type === window.offlineQueue.ACTION_TYPES.UPDATE_TASK);
      
      console.log('📊 Update Deduplication Results:');
      console.log(`- Total UPDATE_TASK actions: ${updateActions.length}`);
      console.log(`- Expected: 1 (latest)`);
      console.log(`- Actual: ${updateActions.length}`);
      
      // Step 5: Test note rapid editing
      console.log('📝 Step 5: Testing rapid note editing...');
      const noteInput = document.getElementById('dailyNote');
      const noteTexts = ['Note 1', 'Note 2', 'Note 3', 'Note 4', 'Note 5'];
      
      noteTexts.forEach((text, i) => {
        setTimeout(() => {
          noteInput.value = text;
          noteInput.dispatchEvent(new Event('input'));
          console.log(`📝 Edited note ${i + 1}/5: "${text}"`);
        }, i * 100);
      });
      
      // Step 6: Final verification
      setTimeout(() => {
        console.log('🔍 Step 6: Final verification...');
        
        const totalActions = window.offlineQueue.getQueue().length;
        const createCount = window.offlineQueue.getQueue().filter(a => a.type === window.offlineQueue.ACTION_TYPES.CREATE_TASK).length;
        const updateCount = window.offlineQueue.getQueue().filter(a => a.type === window.offlineQueue.ACTION_TYPES.UPDATE_TASK).length;
        
        console.log('📊 Final Results:');
        console.log(`- Total actions: ${totalActions}`);
        console.log(`- CREATE_TASK: ${createCount} (expected: 1)`);
        console.log(`- UPDATE_TASK: ${updateCount} (expected: 1)`);
        
        // Success criteria
        const success = createCount === 1 && updateCount === 1;
        
        if (success) {
          console.log('✅ DUPLICATE PREVENTION TEST PASSED!');
        } else {
          console.log('❌ DUPLICATE PREVENTION TEST FAILED!');
          console.log('📋 Queue contents:');
          window.offlineQueue.getQueue().forEach((action, i) => {
            console.log(`  ${i + 1}. ${action.type}: ${action.action_id}`);
          });
        }
        
        // Show queue for debugging
        showQueue();
      }, 2000);
    }, 1000);
  }, 1000);
}

// Test device ID isolation
function testDeviceIdIsolation() {
  console.log('🧪 Starting Device ID Isolation Test...');
  
  // Step 1: Show current device ID
  const currentDeviceId = window.actionBuilder.getDeviceId();
  console.log('📱 Current Device ID:', currentDeviceId);
  
  // Step 2: Clear queue for clean test
  window.offlineQueue.clearQueue();
  console.log('🗑️ Queue cleared for clean test');
  
  // Step 3: Create test data with current device
  console.log('📝 Step 3: Creating test data with current device...');
  
  // Create test project
  const projectInput = document.getElementById('projectName');
  projectInput.value = `Test Project - Device ${currentDeviceId.substring(0, 8)}`;
  document.querySelector('.add-project button').click();
  
  setTimeout(() => {
    // Create test task
    const taskInput = document.getElementById('taskInput');
    taskInput.value = `Test Task - Device ${currentDeviceId.substring(0, 8)}`;
    document.querySelector('.add-task button').click();
    
    setTimeout(() => {
      console.log('✅ Step 4: Test data created');
      
      // Step 5: Check queue contents
      const queue = window.offlineQueue.getQueue();
      console.log('� Queue Analysis:');
      console.log(`- Total actions: ${queue.length}`);
      console.log(`- Device ID in actions: ${queue.every(a => a.device_id === currentDeviceId) ? 'CONSISTENT' : 'INCONSISTENT'}`);
      
      queue.forEach((action, i) => {
        console.log(`  ${i + 1}. ${action.type}: ${action.device_id.substring(0, 8)}...`);
      });
      
      // Step 6: Simulate different device (temporarily change device ID)
      console.log('🔄 Step 6: Simulating different device...');
      const originalDeviceId = localStorage.getItem('device_id');
      const simulatedDeviceId = 'simulated-device-' + Date.now();
      localStorage.setItem('device_id', simulatedDeviceId);
      
      // Clear actionBuilder cache
      delete window.actionBuilder.deviceIdCache;
      
      setTimeout(() => {
        const newDeviceId = window.actionBuilder.getDeviceId();
        console.log('📱 Simulated Device ID:', newDeviceId);
        
        // Step 7: Create data with "different" device
        console.log('📝 Step 7: Creating data with simulated device...');
        
        const taskInput2 = document.getElementById('taskInput');
        taskInput2.value = `Test Task - Device ${newDeviceId.substring(0, 8)}`;
        document.querySelector('.add-task button').click();
        
        setTimeout(() => {
          console.log('✅ Step 8: Simulated device data created');
          
          // Step 9: Check device isolation
          const finalQueue = window.offlineQueue.getQueue();
          const deviceIds = [...new Set(finalQueue.map(a => a.device_id))];
          
          console.log('🔍 Step 9: Checking device isolation...');
          console.log('📊 Device Isolation Results:');
          console.log(`- Unique device IDs: ${deviceIds.length}`);
          console.log(`- Expected: 2 (original + simulated)`);
          console.log(`- Actual: ${deviceIds.length}`);
          
          deviceIds.forEach((id, i) => {
            const actions = finalQueue.filter(a => a.device_id === id);
            console.log(`  Device ${i + 1} (${id.substring(0, 8)}...): ${actions.length} actions`);
          });
          
          // Step 10: Restore original device ID
          console.log('🔧 Step 10: Restoring original device ID...');
          if (originalDeviceId) {
            localStorage.setItem('device_id', originalDeviceId);
          } else {
            localStorage.removeItem('device_id');
          }
          delete window.actionBuilder.deviceIdCache;
          
          // Step 11: Final verification
          setTimeout(() => {
            const restoredDeviceId = window.actionBuilder.getDeviceId();
            console.log('📱 Restored Device ID:', restoredDeviceId);
            
            const success = deviceIds.length === 2 && restoredDeviceId === currentDeviceId;
            
            if (success) {
              console.log('✅ DEVICE ID ISOLATION TEST PASSED!');
            } else {
              console.log('❌ DEVICE ID ISOLATION TEST FAILED!');
            }
            
            console.log('📋 Test Summary:');
            console.log('- Original device:', currentDeviceId.substring(0, 8) + '...');
            console.log('- Simulated device:', simulatedDeviceId.substring(0, 8) + '...');
            console.log('- Devices isolated:', deviceIds.length === 2);
            console.log('- Original restored:', restoredDeviceId === currentDeviceId);
            
            // Show final queue
            showQueue();
          }, 500);
        }, 500);
      }, 500);
    }, 500);
  }, 500);
}

// Test multi-tab coordination
function testMultiTabCoordination() {
  console.log('🧪 Starting Multi-Tab Coordination Test...');
  
  // Step 1: Clear queue for clean test
  window.offlineQueue.clearQueue();
  console.log('🗑️ Queue cleared for clean test');
  
  // Step 2: Create initial data in "tab 1"
  console.log('📝 Step 2: Creating initial data (simulating tab 1)...');
  
  const taskInput = document.getElementById('taskInput');
  taskInput.value = 'Multi-Tab Test Task - Tab 1';
  document.querySelector('.add-task button').click();
  
  setTimeout(() => {
    console.log('✅ Step 3: Initial data created');
    
    // Step 3: Simulate tab 2 going offline
    console.log('📴 Step 4: Simulating tab 2 going offline...');
    window.networkStatus.showOfflineIndicator();
    
    setTimeout(() => {
      // Step 4: Create data in "tab 2" while offline
      console.log('📝 Step 5: Creating data in tab 2 (offline mode)...');
      
      const taskInput2 = document.getElementById('taskInput');
      taskInput2.value = 'Multi-Tab Test Task - Tab 2 (Offline)';
      document.querySelector('.add-task button').click();
      
      setTimeout(() => {
        console.log('✅ Step 6: Tab 2 data created offline');
        
        // Step 5: Check queue state
        const queue = window.offlineQueue.getQueue();
        console.log('📊 Queue State Analysis:');
        console.log(`- Total actions: ${queue.length}`);
        console.log(`- Pending actions: ${window.offlineQueue.getPendingCount()}`);
        
        queue.forEach((action, i) => {
          console.log(`  ${i + 1}. ${action.type}: ${action.payload.title} (${action.status})`);
        });
        
        // Step 6: Simulate tab 1 coming online and syncing
        console.log('📶 Step 7: Simulating tab 1 coming online and syncing...');
        window.networkStatus.showOnlineIndicator();
        window.syncManager.attemptSync();
        
        setTimeout(() => {
          console.log('✅ Step 8: Tab 1 sync completed');
          
          // Step 7: Simulate tab 2 coming online and syncing
          console.log('📶 Step 9: Simulating tab 2 coming online and syncing...');
          
          // Simulate some time passing between tabs
          setTimeout(() => {
            window.syncManager.attemptSync();
            
            setTimeout(() => {
              console.log('✅ Step 10: Tab 2 sync completed');
              
              // Step 8: Final verification
              console.log('🔍 Step 11: Final verification...');
              
              const finalQueue = window.offlineQueue.getQueue();
              const synced = finalQueue.filter(a => a.status === 'synced').length;
              const failed = finalQueue.filter(a => a.status === 'failed').length;
              const pending = finalQueue.filter(a => a.status === 'pending').length;
              
              console.log('📊 Multi-Tab Results:');
              console.log(`- Synced: ${synced}`);
              console.log(`- Failed: ${failed}`);
              console.log(`- Pending: ${pending}`);
              console.log(`- Total: ${finalQueue.length}`);
              
              // Step 9: Test concurrent sync prevention
              console.log('🔄 Step 12: Testing concurrent sync prevention...');
              
              // Try to start sync while already syncing
              const syncPromise1 = window.syncManager.syncActions();
              const syncPromise2 = window.syncManager.syncActions();
              
              Promise.all([syncPromise1, syncPromise2]).then(results => {
                console.log('📊 Concurrent Sync Results:');
                results.forEach((result, i) => {
                  console.log(`  Sync ${i + 1}: ${result.success ? 'Success' : result.reason || 'Failed'}`);
                });
                
                const concurrentSyncPrevented = results.some(r => r.reason === 'Sync already in progress');
                
                // Step 10: Final assessment
                const success = synced >= 2 && failed === 0 && concurrentSyncPrevented;
                
                if (success) {
                  console.log('✅ MULTI-TAB COORDINATION TEST PASSED!');
                } else {
                  console.log('❌ MULTI-TAB COORDINATION TEST FAILED!');
                }
                
                console.log('📋 Test Summary:');
                console.log(`- Actions synced: ${synced}/2`);
                console.log(`- Concurrent sync prevented: ${concurrentSyncPrevented}`);
                console.log(`- No failures: ${failed === 0}`);
                console.log(`- Queue corruption: ${pending === 0}`);
                
                // Show final queue
                showQueue();
              });
            }, 1000);
          }, 1000);
        }, 2000);
      }, 1000);
    }, 1000);
  }, 1000);
}

// Show queue contents
function showQueue() {
  const queue = window.offlineQueue.getQueue();
  console.log('📋 Offline Queue Contents:', queue);
  const queueDetails = queue.map(a => `${a.type} (${a.status}): ${a.action_id.substring(0, 8)}... [${a.device_id.substring(0, 8)}...]`).join('\n');
  alert(`Queue has ${queue.length} actions:\n\n${queueDetails}`);
}

// Clear queue
function clearQueue() {
  if (confirm('Are you sure you want to clear the offline queue? This will delete all pending actions.')) {
    window.offlineQueue.clearQueue();
    updateDebugInfo();
    console.log('🗑️ Queue cleared');
  }
}

// Force sync
async function forceSync() {
  console.log('🔄 Forcing sync...');
  const result = await window.syncManager.syncActions();
  console.log('Sync result:', result);
  updateDebugInfo();
}

// Toggle offline mode (simulation)
let offlineMode = false;
function toggleOfflineMode() {
  offlineMode = !offlineMode;
  if (offlineMode) {
    window.networkStatus.showOfflineIndicator();
    console.log('📴 Offline mode simulated');
  } else {
    window.networkStatus.showOnlineIndicator();
    console.log('📶 Online mode simulated');
  }
  updateDebugInfo();
}

// Toggle debug panel visibility
function toggleDebugPanel() {
  const panel = document.getElementById('debug-panel');
  if (panel) {
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  }
}

// Auto-update debug info every 2 seconds
setInterval(updateDebugInfo, 2000);

// Export globally
window.debugUtils = {
  createDebugPanel,
  testOfflineFlow,
  testSyncFailureRecovery,
  testDuplicatePrevention,
  testDeviceIdIsolation,
  testMultiTabCoordination,
  showQueue,
  clearQueue,
  forceSync,
  toggleOfflineMode,
  toggleDebugPanel,
  updateDebugInfo
};

// Auto-create debug panel when page loads
if (typeof window !== 'undefined') {
  setTimeout(() => {
    window.debugUtils.createDebugPanel();
  }, 1000);
}
