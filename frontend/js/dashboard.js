const userName = document.getElementById('userName');
const greeting = document.getElementById('greeting');
const intro = document.getElementById('intro');
const cardTitle = document.getElementById('cardTitle');
const cardDescription = document.getElementById('cardDescription');
const drawButton = document.getElementById('drawButton');
const logoutButton = document.getElementById('logoutButton');
const wishItemInput = document.getElementById('wishItemInput');
const wishLinkTitleInput = document.getElementById('wishLinkTitleInput');
const wishLinkInput = document.getElementById('wishLinkInput');
const addWishlistItemButton = document.getElementById('addWishlistItemButton');
const myWishlistItems = document.getElementById('myWishlistItems');
const saveWishlistButton = document.getElementById('saveWishlistButton');
const wishlistCount = document.getElementById('wishlistCount');
const wishlistStatus = document.getElementById('wishlistStatus');
const recipientWishlist = document.getElementById('recipientWishlist');
const recipientWishlistItems = document.getElementById('recipientWishlistItems');

let wishlistEntries = [];
let editingIndex = null;

async function api(url, options = {}) {
  const response = await fetch(url, { credentials: 'include', ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) { window.location.href = '/'; throw new Error('Please sign in again.'); }
  if (!response.ok) throw new Error(data.message || 'Request failed.');
  return data;
}

function normalizeWish(entry) {
  if (typeof entry === 'string') return { item: entry, linkTitle: '', link: '' };
  return { item: String(entry?.item || ''), linkTitle: String(entry?.linkTitle || ''), link: String(entry?.link || '') };
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

function makeWishLink(entry) {
  const href = safeHttpUrl(entry.link);
  if (!href) return null;
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = entry.linkTitle || 'View link';
  link.className = 'wish-link';
  link.append(' ↗');
  return link;
}

function updateWishlistCount() {
  wishlistCount.textContent = `${wishlistEntries.length} / 10 wishes`;
}

function resetWishForm() {
  wishItemInput.value = '';
  wishLinkTitleInput.value = '';
  wishLinkInput.value = '';
  editingIndex = null;
  addWishlistItemButton.textContent = '＋  ADD TO WISHLIST';
}

function renderMyWishlist() {
  myWishlistItems.replaceChildren();
  wishlistEntries.forEach((entry, index) => {
    const li = document.createElement('li');
    const gift = document.createElement('span');
    gift.className = 'wish-item-name';
    gift.textContent = entry.item;
    li.appendChild(gift);
    const link = makeWishLink(entry);
    if (link) li.appendChild(link);

    const actions = document.createElement('span');
    actions.className = 'wish-item-actions';
    const edit = document.createElement('button');
    edit.type = 'button'; edit.className = 'wish-edit'; edit.textContent = 'Edit';
    edit.setAttribute('aria-label', `Edit ${entry.item}`);
    edit.addEventListener('click', () => {
      wishItemInput.value = entry.item;
      wishLinkTitleInput.value = entry.linkTitle;
      wishLinkInput.value = entry.link;
      editingIndex = index;
      addWishlistItemButton.textContent = '✓  UPDATE WISH';
      wishItemInput.focus();
    });
    const remove = document.createElement('button');
    remove.type = 'button'; remove.className = 'wish-delete'; remove.textContent = 'Delete';
    remove.setAttribute('aria-label', `Delete ${entry.item}`);
    remove.addEventListener('click', () => {
      wishlistEntries.splice(index, 1);
      if (editingIndex === index) resetWishForm();
      else if (editingIndex !== null && editingIndex > index) editingIndex--;
      renderMyWishlist();
      wishlistStatus.textContent = 'Item removed from the list. Save your wishlist to keep this change.';
    });
    actions.append(edit, remove);
    li.appendChild(actions);
    myWishlistItems.appendChild(li);
  });
  updateWishlistCount();
}

function renderRecipientWishlist(items = []) {
  recipientWishlistItems.replaceChildren();
  const entries = items.map(normalizeWish).filter(entry => entry.item.trim());
  if (!entries.length) {
    const li = document.createElement('li'); li.textContent = 'No wishlist items shared.'; recipientWishlistItems.appendChild(li);
  } else entries.forEach(entry => {
    const li = document.createElement('li');
    const name = document.createElement('span'); name.textContent = entry.item; li.appendChild(name);
    const link = makeWishLink(entry); if (link) li.appendChild(link);
    recipientWishlistItems.appendChild(li);
  });
  recipientWishlist.hidden = false;
}

function showDraw(recipient) {
  greeting.innerHTML = 'The secret<br><em>is yours.</em>';
  intro.textContent = 'Your exchange-gift assignment is ready.';
  cardTitle.textContent = 'You are giving a gift to';
  cardDescription.textContent = recipient.name;
  cardDescription.className = 'recipient-name';
  drawButton.hidden = true;
  renderRecipientWishlist(recipient.wishlist || []);
  document.querySelector('.small-note').textContent = 'Your assignment is saved. Keep it a secret!';
  const pill = document.createElement('div'); pill.className = 'secret-pill'; pill.textContent = '🔒 ONLY YOU CAN SEE THIS';
  document.getElementById('drawCard').appendChild(pill);
}

async function loadDashboard() {
  try {
    const [me, draw, wishlist] = await Promise.all([api('/api/auth/me'), api('/api/draw/mine'), api('/api/draw/wishlist')]);
    userName.textContent = me.participant.name;
    wishlistEntries = (wishlist.wishlist || []).map(normalizeWish).filter(entry => entry.item.trim());
    renderMyWishlist();
    if (draw.drawn && draw.recipient) showDraw(draw.recipient);
  } catch (error) { if (error.message !== 'Please sign in again.') cardDescription.textContent = error.message; }
}

addWishlistItemButton.addEventListener('click', () => {
  const item = wishItemInput.value.trim();
  const linkTitle = wishLinkTitleInput.value.trim();
  const link = wishLinkInput.value.trim();
  if (!item) { wishlistStatus.textContent = 'Please enter a gift idea.'; wishItemInput.focus(); return; }
  if (link && !safeHttpUrl(link)) { wishlistStatus.textContent = 'Please enter a valid http or https link.'; wishLinkInput.focus(); return; }
  const entry = { item, linkTitle: link ? (linkTitle || 'View link') : '', link };
  if (editingIndex === null) {
    if (wishlistEntries.length >= 10) { wishlistStatus.textContent = 'You can add up to 10 wishes.'; return; }
    wishlistEntries.push(entry);
  } else wishlistEntries[editingIndex] = entry;
  resetWishForm();
  renderMyWishlist();
  wishlistStatus.textContent = 'Wishlist updated. Select SAVE WISHLIST to keep your changes.';
});

saveWishlistButton.addEventListener('click', async () => {
  saveWishlistButton.disabled = true; wishlistStatus.textContent = 'Saving…';
  try {
    const result = await api('/api/draw/wishlist', { method: 'PUT', body: JSON.stringify({ items: wishlistEntries }) });
    wishlistEntries = (result.wishlist || wishlistEntries).map(normalizeWish);
    renderMyWishlist();
    wishlistStatus.textContent = 'Your wishlist has been saved.';
  } catch (error) { wishlistStatus.textContent = error.message; }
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
