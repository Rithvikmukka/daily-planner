// =================== DEVICE ID ===================
function getDeviceId() {
  let id = localStorage.getItem("device_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("device_id", id);
  }
  return id;
}
const DEVICE_ID = getDeviceId();
console.log("Planner Device ID:", DEVICE_ID);

// =================== API FETCH WRAPPER ===================
const API = window.location.origin;

function apiFetch(path, options = {}) {
  return fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Device-ID": DEVICE_ID,
      ...(options.headers || {})
    }
  });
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
    const res = await apiFetch("/projects");
    const projects = await res.json();
    const select = document.getElementById('projectSelect');
    select.innerHTML = '<option value="">No Project</option>';
    projects.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.innerText = p.name;
      select.appendChild(opt);
    });
  } catch (err) {
    console.error(err);
    setStatus("Offline 🔴");
  }
}

async function addProject() {
  const input = document.getElementById('projectName');
  if (!input.value) return;
  await apiFetch("/projects", {
    method: "POST",
    body: JSON.stringify({ name: input.value })
  });
  input.value = '';
  loadProjects();
}

// =================== TASKS ===================
async function loadTasks() {
  try {
    const res = await apiFetch(`/tasks?date=${today}`);
    if (!res.ok) throw new Error(await res.text());
    const tasks = await res.json();

    const list = document.getElementById('taskList');
    list.innerHTML = '';

    tasks.forEach(t => {
      const li = document.createElement('li');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = t.completed === 1;
      checkbox.onchange = async () => {
        await apiFetch(`/tasks/${t.id}`, {
          method: "PUT",
          body: JSON.stringify({ completed: checkbox.checked })
        });
        loadTasks();
      };

      const span = document.createElement('span');
      span.innerText = t.title;
      li.appendChild(checkbox);
      li.appendChild(span);
      list.appendChild(li);
    });

    setStatus("Connected 🟢");
  } catch (err) {
    console.error(err);
    setStatus("Offline 🔴");
  }
}

async function addTask() {
  const input = document.getElementById('taskInput');
  const project_id = document.getElementById('projectSelect').value || null;
  const is_focus = document.getElementById('focusCheckbox').checked ? 1 : 0;

  if (!input.value) return;

  await apiFetch("/tasks", {
    method: "POST",
    body: JSON.stringify({ title: input.value, date: today, project_id, is_focus })
  });

  input.value = '';
  document.getElementById('focusCheckbox').checked = false;
  loadTasks();
}

// =================== DAILY NOTES ===================
const noteInput = document.getElementById('dailyNote');
let noteTimeout;
noteInput.addEventListener('input', () => {
  clearTimeout(noteTimeout);
  noteTimeout = setTimeout(async () => {
    await apiFetch("/notes", {
      method: "POST",
      body: JSON.stringify({ date: today, note: noteInput.value })
    });
  }, 800);
});

async function loadNote() {
  try {
    const res = await apiFetch(`/notes?date=${today}`);
    const data = await res.json();
    noteInput.value = data?.note || '';
  } catch {}
}

// =================== AUTO SYNC ===================
setInterval(() => {
  loadTasks();
  loadProjects();
}, 5000);

window.addEventListener("online", () => {
  loadTasks();
  loadProjects();
  loadNote();
});

window.addEventListener("focus", () => {
  loadTasks();
  loadProjects();
});

// =================== INITIAL LOAD ===================
loadProjects();
loadTasks();
loadNote();
