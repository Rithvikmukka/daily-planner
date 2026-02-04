// =================== IMPORTS ===================
// Note: In vanilla JS, we load scripts via HTML, so these are available globally

// =================== INITIALIZE CONNECTION ===================
if (!window.connectionManager) {
  window.connectionManager = window.initConnectionManager(window.safeRequest);
}

// Start health monitoring if available
if (window.connectionManager.startHealthChecks) {
  window.connectionManager.startHealthChecks();
}

// =================== STATUS ===================
const statusEl = document.getElementById('status');
function setStatus(text) {
  if (statusEl) statusEl.innerText = text;
}

// =================== TODAY ===================
const today = new Date().toISOString().split('T')[0];
document.getElementById('date').innerText = today;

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
    // Remove "Connected 🟢" - let connection manager handle status
  } catch (error) {
    console.error('Failed to load projects:', error);
    setStatus("Failed to load projects");
  }
}

async function addProject() {
  const input = document.getElementById('projectName');
  const button = input.nextElementSibling;
  
  if (!input.value) return;
  
  try {
    button.disabled = true;
    button.textContent = "Adding...";
    await safeRequest.request("/projects", {
      method: "POST",
      body: JSON.stringify({ name: input.value })
    });
    input.value = '';
    loadProjects();
  } catch (error) {
    console.error('Failed to add project:', error);
    setStatus("Failed to add project");
  } finally {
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
          await safeRequest.request(`/tasks/${t.id}`, {
            method: "PUT",
            body: JSON.stringify({ completed: checkbox.checked })
          });
          loadTasks();
        } catch (error) {
          console.error('Failed to update task:', error);
          setStatus("Failed to update task");
          // Revert checkbox on error
          checkbox.checked = !checkbox.checked;
        }
      };

      const span = document.createElement('span');
      span.innerText = t.title;
      li.appendChild(checkbox);
      li.appendChild(span);
      list.appendChild(li);
    });

    // Remove "Connected 🟢" - let connection manager handle status
  } catch (error) {
    console.error('Failed to load tasks:', error);
    setStatus("Failed to load tasks");
  }
}

async function addTask() {
  const input = document.getElementById('taskInput');
  const button = input.nextElementSibling.nextElementSibling;
  const project_id = document.getElementById('projectSelect').value || null;
  const is_focus = document.getElementById('focusCheckbox').checked ? 1 : 0;

  if (!input.value) return;

  try {
    button.disabled = true;
    button.textContent = "Adding...";
    await safeRequest.request("/tasks", {
      method: "POST",
      body: JSON.stringify({ title: input.value, date: today, project_id, is_focus })
    });

    input.value = '';
    document.getElementById('focusCheckbox').checked = false;
    loadTasks();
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
      await safeRequest.request("/notes", {
        method: "POST",
        body: JSON.stringify({ date: today, note: noteInput.value })
      });
      setStatus("Note saved");
      setTimeout(() => {
        // Remove status reset - let connection manager handle
      }, 1000);
    } catch (error) {
      console.error('Failed to save note:', error);
      setStatus("Failed to save note");
    }
  }, 800);
});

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
  setStatus("Connected 🟢");
  loadTasks();
  loadProjects();
  loadNote();
});

window.connectionManager.on('onDisconnect', () => {
  setStatus("Disconnected 🔴");
});

window.connectionManager.on('onReconnect', () => {
  setStatus("Reconnected 🟢");
  loadTasks();
  loadProjects();
  loadNote();
});

// =================== EVENT-BASED REFRESHES ===================
window.addEventListener("online", () => {
  window.connectionManager.checkConnection();
});

window.addEventListener("focus", () => {
  if (window.connectionManager.isConnected()) {
    loadTasks();
    loadProjects();
  }
});

// =================== INITIAL LOAD ===================
// Load initial data
loadProjects();
loadTasks();
loadNote();
