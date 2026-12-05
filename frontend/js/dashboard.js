const userName = document.getElementById('userName');
const greeting = document.getElementById('greeting');
const intro = document.getElementById('intro');
const cardTitle = document.getElementById('cardTitle');
const cardDescription = document.getElementById('cardDescription');
const drawButton = document.getElementById('drawButton');
const logoutButton = document.getElementById('logoutButton');
const wishlistInput = document.getElementById('wishlistInput');
const saveWishlistButton = document.getElementById('saveWishlistButton');
const wishlistCount = document.getElementById('wishlistCount');
const wishlistStatus = document.getElementById('wishlistStatus');
const recipientWishlist = document.getElementById('recipientWishlist');
const recipientWishlistItems = document.getElementById('recipientWishlistItems');

async function api(url, options = {}) {
  const response = await fetch(url, { credentials: 'include', ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) { window.location.href = '/'; throw new Error('Please sign in again.'); }
  if (!response.ok) throw new Error(data.message || 'Request failed.');
  return data;
}

function renderRecipientWishlist(items = []) {
  recipientWishlistItems.replaceChildren();
  if (!items.length) { const li = document.createElement('li'); li.textContent = 'No wishlist items shared.'; recipientWishlistItems.appendChild(li); }
  else items.forEach(item => { const li = document.createElement('li'); li.textContent = item; recipientWishlistItems.appendChild(li); });
  recipientWishlist.hidden = false;
}
function updateWishlistCount() { const count = wishlistInput.value.split('\n').map(x => x.trim()).filter(Boolean).length; wishlistCount.textContent = `${count} / 10 wishes`; }

function showDraw(recipient) {
  greeting.innerHTML = 'The secret<br><em>is yours.</em>';
  intro.textContent = 'Your exchange-gift assignment is ready.';
  cardTitle.textContent = 'You are giving a gift to';
  cardDescription.outerHTML = `<p class="recipient-name" id="cardDescription">${escapeHtml(recipient.name)}</p>`;
  drawButton.hidden = true;
  renderRecipientWishlist(recipient.wishlist || []);
  document.querySelector('.small-note').textContent = 'Your assignment is saved. Keep it a secret!';
  const pill = document.createElement('div'); pill.className = 'secret-pill'; pill.textContent = '🔒 ONLY YOU CAN SEE THIS';
  document.getElementById('drawCard').appendChild(pill);
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }

async function loadDashboard() {
  try {
    const [me, draw, wishlist] = await Promise.all([api('/api/auth/me'), api('/api/draw/mine'), api('/api/draw/wishlist')]);
    userName.textContent = me.participant.name;
    wishlistInput.value = (wishlist.wishlist || []).join('\n');
    updateWishlistCount();
    if (draw.drawn && draw.recipient) showDraw(draw.recipient);
  } catch (error) { if (error.message !== 'Please sign in again.') cardDescription.textContent = error.message; }
}

wishlistInput.addEventListener('input', updateWishlistCount);
saveWishlistButton.addEventListener('click', async () => {
  const items = wishlistInput.value.split('\n').map(item => item.trim()).filter(Boolean);
  if (items.length > 10) { wishlistStatus.textContent = 'You can add up to 10 wishes.'; return; }
  saveWishlistButton.disabled = true; wishlistStatus.textContent = 'Saving…';
  try { await api('/api/draw/wishlist', { method: 'PUT', body: JSON.stringify({ items }) }); wishlistStatus.textContent = 'Your wishlist has been saved.'; }
  catch (error) { wishlistStatus.textContent = error.message; }
  finally { saveWishlistButton.disabled = false; }
});

drawButton.addEventListener('click', async () => {
  drawButton.disabled = true; drawButton.textContent = 'DRAWING…';
  try { const result = await api('/api/draw/bunot', { method: 'POST', body: '{}' }); showDraw(result.recipient); }
  catch (error) { cardDescription.textContent = error.message; drawButton.disabled = false; drawButton.innerHTML = 'TRY AGAIN <span>✧</span>'; }
});
logoutButton.addEventListener('click', async () => {
  try { await api('/api/auth/logout', { method: 'POST', body: '{}' }); } finally { window.location.href = '/'; }
});
loadDashboard();
