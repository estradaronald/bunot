const form = document.getElementById('loginForm');
const errorBox = document.getElementById('loginError');
const button = document.getElementById('loginButton');

(async function checkSession() {
  try {
    const response = await fetch('/api/auth/me', { credentials: 'include' });
    if (response.ok) window.location.href = '/dashboard';
  } catch (_) {}
})();

form.addEventListener('submit', async event => {
  event.preventDefault(); errorBox.textContent = ''; button.disabled = true; button.textContent = 'Signing in…';
  try {
    const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ username: form.username.value, password: form.password.value }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Unable to sign in.');
    window.location.href = '/dashboard';
  } catch (error) { errorBox.textContent = error.message; button.disabled = false; button.innerHTML = 'Sign in <span>→</span>'; }
});
