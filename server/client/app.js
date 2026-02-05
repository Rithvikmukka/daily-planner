// =================== IMPORTS ===================
// Note: In vanilla JS, we load scripts via HTML, so these are available globally

// =================== INITIALIZATION ===================
document.addEventListener("DOMContentLoaded", () => {
  // =================== TODAY ===================
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('date').innerText = today;

  // =================== STATUS ===================
  const statusEl = document.getElementById('status');
  function setStatus(text) {
    if (statusEl) statusEl.innerText = text;
  }

  // Make setStatus globally available
  window.setStatus = setStatus;

  // =================== INITIALIZE CONNECTION ===================
  if (window.initConnectionManager && window.safeRequest) {
    window.connectionManager = window.initConnectionManager(window.safeRequest);
  } else {
    console.error('Connection manager or safe request not available');
  }

  // Start health monitoring if available
  if (window.connectionManager && window.connectionManager.startHealthChecks) {
    window.connectionManager.startHealthChecks();
  }

  // =================== PROJECTS ===================
  async function loadProjects() {
    try {
      setStatus("Loading projects...");
      const projects = await safeRequest.request("/projects");
      const select = document.getElementById('projectSelect');
      select.innerHTML = '<option value="">No Project</option>';
      projects.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.innerText = p.name;
        select.appendChild(opt);
      });
    } catch (error) {
      console.error('Failed to load projects:', error);
      setStatus("Failed to load projects");
    }
  }

  async function addProject() {
    const input = document.getElementById('projectName');
    const button = document.querySelector('.add-project button');
    
    if (!input.value) return;

    try {
      button.disabled = true;
      button.textContent = "Adding...";
      
      const response = await safeRequest.request("/projects", {
        method: "POST",
        body: JSON.stringify({ name: input.value })
      });

      input.value = '';
      button.disabled = false;
      button.textContent = "Add Project";
      
      await loadProjects();
    } catch (error) {
      console.error('Failed to add project:', error);
      setStatus("Failed to add project");
      button.disabled = false;
      button.textContent = "Add Project";
    }
  }

  // =================== TASKS ===================
  async function loadTasks() {
    try {
      setStatus("Loading tasks...");
      const tasks = await safeRequest.request(`/tasks?date=${today}`);

      const list = document.getElementById('taskList');
      list.innerHTML = '';

      tasks.forEach(t => {
        const li = document.createElement('li');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = t.completed === 1;
        checkbox.onchange = async () => {
          try {
            // Create offline action for task update
            const action = window.actionBuilder.createOfflineAction(
              window.offlineQueue.ACTION_TYPES.UPDATE_TASK,
              {
                id: t.id,
                completed: checkbox.checked ? 1 : 0
              }
            );
            
            // Add to queue
            window.offlineQueue.addToQueue(action);
            
            // Attempt sync
            window.syncManager.attemptSync();
            
          } catch (error) {
            console.error('Failed to update task:', error);
            setStatus("Failed to update task");
            checkbox.checked = !checkbox.checked;
          }
        };

        const span = document.createElement('span');
        span.innerText = t.title;
        
        // Add delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '×';
        deleteBtn.style.cssText = `
          margin-left: 10px;
          background: #ff4444;
          color: white;
          border: none;
          border-radius: 3px;
          padding: 2px 6px;
          cursor: pointer;
          font-size: 12px;
          font-weight: bold;
        `;
        deleteBtn.onclick = async (e) => {
          e.stopPropagation();
          
          if (confirm('Delete this task?')) {
            try {
              // Create offline action for task deletion
              const action = window.actionBuilder.createOfflineAction(
                window.offlineQueue.ACTION_TYPES.DELETE_TASK,
                {
                  id: t.id
                }
              );
              
              // Add to queue
              window.offlineQueue.addToQueue(action);
              
              // Remove from UI immediately (optimistic)
              li.remove();
              
              // Attempt sync
              window.syncManager.attemptSync();
              
            } catch (error) {
              console.error('Failed to delete task:', error);
              setStatus("Failed to delete task");
            }
          }
        };
        
        li.appendChild(checkbox);
        li.appendChild(span);
        li.appendChild(deleteBtn);
        list.appendChild(li);
      });
    } catch (error) {
      console.error('Failed to load tasks:', error);
      setStatus("Failed to load tasks");
    }
  }

  async function addTask() {
    const input = document.getElementById('taskInput');
    const button = document.querySelector('.add-task button');
    const project_id = document.getElementById('projectSelect').value || null;
    const is_focus = document.getElementById('focusCheckbox').checked ? 1 : 0;

    if (!input.value) return;

    // Check if required modules are loaded
    if (!window.actionBuilder || !window.offlineQueue || !window.syncManager) {
      console.error('Required modules not loaded:', {
        actionBuilder: !!window.actionBuilder,
        offlineQueue: !!window.offlineQueue,
        syncManager: !!window.syncManager
      });
      setStatus("Error: Modules not loaded");
      return;
    }

    // Generate UUID for new task
    const taskId = window.actionBuilder.generateUUID();
    const taskTitle = input.value;

    try {
      button.disabled = true;
      button.textContent = "Adding...";
      
      // Create offline action
      const action = window.actionBuilder.createOfflineAction(
        window.offlineQueue.ACTION_TYPES.CREATE_TASK,
        {
          id: taskId,
          title: taskTitle,
          date: today,
          project_id: project_id,
          is_focus: is_focus
        }
      );
      
      // Add to queue
      const added = window.offlineQueue.addToQueue(action);
      
      // Update UI immediately (optimistic)
      const list = document.getElementById('taskList');
      const li = document.createElement('li');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = false;
      checkbox.onchange = async () => {
        try {
          // Create offline action for task update
          const updateAction = window.actionBuilder.createOfflineAction(
            window.offlineQueue.ACTION_TYPES.UPDATE_TASK,
            {
              id: taskId,
              completed: checkbox.checked ? 1 : 0
            }
          );
          
          // Add to queue
          window.offlineQueue.addToQueue(updateAction);
          
          // Attempt sync
          window.syncManager.attemptSync();
          
        } catch (error) {
          console.error('Failed to update task:', error);
          setStatus("Failed to update task");
          checkbox.checked = !checkbox.checked;
        }
      };
      
      const span = document.createElement('span');
      span.innerText = taskTitle;
      
      // Add delete button
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = '×';
      deleteBtn.style.cssText = `
        margin-left: 10px;
        background: #ff4444;
        color: white;
        border: none;
        border-radius: 3px;
        padding: 2px 6px;
        cursor: pointer;
        font-size: 12px;
        font-weight: bold;
      `;
      deleteBtn.onclick = async (e) => {
        e.stopPropagation();
        
        if (confirm('Delete this task?')) {
          try {
            // Create offline action for task deletion
            const action = window.actionBuilder.createOfflineAction(
              window.offlineQueue.ACTION_TYPES.DELETE_TASK,
              {
                id: taskId
              }
            );
            
            // Add to queue
            window.offlineQueue.addToQueue(action);
            
            // Remove from UI immediately (optimistic)
            li.remove();
            
            // Attempt sync
            window.syncManager.attemptSync();
            
          } catch (error) {
            console.error('Failed to delete task:', error);
            setStatus("Failed to delete task");
          }
        }
      };
      
      li.appendChild(checkbox);
      li.appendChild(span);
      li.appendChild(deleteBtn);
      list.appendChild(li);
      
      // Clear inputs
      input.value = '';
      document.getElementById('focusCheckbox').checked = false;
      
      // Attempt sync
      window.syncManager.attemptSync();
      
    } catch (error) {
      console.error('Failed to add task:', error);
      setStatus("Failed to add task");
    } finally {
      button.disabled = false;
      button.textContent = "Add";
    }
  }

  // =================== DAILY NOTES ===================
  const noteInput = document.getElementById('dailyNote');
  let noteTimeout;
  
  noteInput.addEventListener('input', () => {
    clearTimeout(noteTimeout);
    noteTimeout = setTimeout(async () => {
      try {
        setStatus("Saving note...");
        
        // Notes are handled differently - they use upsert logic
        await safeRequest.request("/notes", {
          method: "POST",
          body: JSON.stringify({ date: today, note: noteInput.value })
        });
        
        setStatus("Note saved");
      } catch (error) {
        console.error('Failed to save note:', error);
        setStatus("Failed to save note");
      }
    }, 800);
  });

  // Manual save function for the Save Note button
  async function saveNote() {
    try {
      setStatus("Saving note...");
      
      // Clear any pending auto-save
      clearTimeout(noteTimeout);
      
      // Save immediately
      await safeRequest.request("/notes", {
        method: "POST",
        body: JSON.stringify({ date: today, note: noteInput.value })
      });
      
      setStatus("Note saved");
    } catch (error) {
      console.error('Failed to save note:', error);
      setStatus("Failed to save note");
    }
  }

  async function loadNote() {
    try {
      const data = await safeRequest.request(`/notes?date=${today}`);
      noteInput.value = data?.note || '';
    } catch (error) {
      console.error('Failed to load note:', error);
      // Note loading failure is not critical, don't show error
    }
  }

  // =================== CONNECTION EVENT HANDLING ===================
  window.connectionManager.on('onConnect', () => {
    setStatus("Connected ");
    window.networkStatus.showOnlineIndicator();
    loadTasks();
    loadProjects();
    loadNote();
    // Trigger sync when coming online
    window.syncManager.attemptSync();
  });

  window.connectionManager.on('onDisconnect', () => {
    setStatus("Disconnected ");
    window.networkStatus.showOfflineIndicator();
  });

  window.connectionManager.on('onReconnect', () => {
    setStatus("Reconnected ");
    window.networkStatus.showOnlineIndicator();
    loadTasks();
    loadProjects();
    loadNote();
    // Trigger sync when reconnecting
    window.syncManager.attemptSync();
  });

  // =================== EVENT-BASED REFRESHES ===================
  window.addEventListener("online", () => {
    window.networkStatus.showOnlineIndicator();
    window.connectionManager.checkConnection();
    // Trigger sync when coming back online
    window.syncManager.attemptSync();
  });

  window.addEventListener("offline", () => {
    window.networkStatus.showOfflineIndicator();
  });

  window.addEventListener("focus", () => {
    if (window.connectionManager.isConnected()) {
      loadTasks();
      loadProjects();
    }
  });

  // =================== AUTO SYNC TRIGGERS ===================
  // Periodic background sync every 30 seconds
  setInterval(() => {
    if (window.networkStatus.isOnline()) {
      window.syncManager.attemptSync();
    }
  }, 30000);

  // =================== INITIAL LOAD ===================
  // Initialize network status
  window.networkStatus.updateNetworkStatus();

  // Load initial data
  loadProjects();
  loadTasks();
  loadNote();

  // Attempt initial sync
  window.syncManager.attemptSync();

  // =================== GLOBAL FUNCTION EXPORTS ===================
  // Make all UI functions globally accessible for HTML onclick handlers
  window.addTask = addTask;
  window.addProject = addProject;
  window.saveNote = saveNote;
  window.loadTasks = loadTasks;
  window.loadProjects = loadProjects;
  window.loadNote = loadNote;
});
