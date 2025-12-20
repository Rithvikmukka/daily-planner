const API = ''; // empty because frontend is served by same server

const today = new Date().toISOString().split('T')[0];
document.getElementById('date').innerText = today;

async function loadTasks() {
  const res = await fetch(`/tasks?date=${today}`);
  const tasks = await res.json();

  const list = document.getElementById('taskList');
  list.innerHTML = '';

  tasks.forEach(t => {
    const li = document.createElement('li');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = t.completed === 1;

    checkbox.onchange = async () => {
      await fetch(`/tasks/${t.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: checkbox.checked })
      });
      loadTasks();
    };

    const span = document.createElement('span');
    span.innerText = t.title;
    span.style.marginLeft = '8px';

    if (t.completed === 1) {
      span.style.textDecoration = 'line-through';
      span.style.opacity = '0.6';
    }

    const del = document.createElement('button');
    del.innerText = '❌';
    del.style.marginLeft = '10px';
    del.onclick = async () => {
      await fetch(`/tasks/${t.id}`, { method: 'DELETE' });
      loadTasks();
    };

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(del);
    list.appendChild(li);
  });
}

async function addTask() {
  const input = document.getElementById('taskInput');
  if (!input.value) return;

  await fetch(`/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: input.value,
      date: today
    })
  });

  input.value = '';
  loadTasks();
}

loadTasks();
