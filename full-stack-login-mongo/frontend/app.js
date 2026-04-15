const API_BASE = (window.API_BASE || '').replace(/\/$/, '');

document.getElementById('apiBase').textContent = API_BASE || '(same origin)';

const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const formLogin = document.getElementById('form-login');
const formRegister = document.getElementById('form-register');
const messageEl = document.getElementById('message');

function showMessage(text, kind) {
  messageEl.textContent = text;
  messageEl.classList.remove('ok', 'bad');
  if (kind) messageEl.classList.add(kind);
}

function setTab(which) {
  const loginActive = which === 'login';
  tabLogin.classList.toggle('active', loginActive);
  tabRegister.classList.toggle('active', !loginActive);
  formLogin.classList.toggle('hidden', !loginActive);
  formRegister.classList.toggle('hidden', loginActive);
  showMessage('', null);
}

tabLogin.addEventListener('click', () => setTab('login'));
tabRegister.addEventListener('click', () => setTab('register'));

async function postJson(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

formRegister.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(formRegister);
  const username = String(fd.get('username') || '');
  const password = String(fd.get('password') || '');

  showMessage('Registering...', null);
  const result = await postJson('/api/auth/register', { username, password });

  if (result.ok) {
    showMessage('Account created. You can now log in.', 'ok');
    setTab('login');
    formRegister.reset();
    return;
  }

  showMessage(result.data.error || `Register failed (${result.status})`, 'bad');
});

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(formLogin);
  const username = String(fd.get('username') || '');
  const password = String(fd.get('password') || '');

  showMessage('Logging in...', null);
  const result = await postJson('/api/auth/login', { username, password });

  if (result.ok) {
    showMessage('Login successful.', 'ok');
    formLogin.reset();
    return;
  }

  showMessage(result.data.error || `Login failed (${result.status})`, 'bad');
});
