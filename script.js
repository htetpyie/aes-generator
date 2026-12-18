const $ = (id) => document.getElementById(id);
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
let toastTimer;

function show(message) {
  const toast = $('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

function toBase64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value) {
  const normalized = value.trim();
  if (!normalized || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(normalized)) {
    throw new Error('Enter valid standard Base64 (with padding).');
  }
  return Uint8Array.from(atob(normalized), (char) => char.charCodeAt(0));
}

async function importKey() {
  const bytes = fromBase64($('key').value);
  if (bytes.length !== 32) throw new Error('AES-256 requires a 32-byte key (44 Base64 characters).');
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

function run(action) {
  return async () => {
    try { await action(); }
    catch (error) { show(error instanceof Error ? error.message : 'Operation failed.'); }
  };
}

function selectTab(name) {
  for (const tabName of ['encrypt', 'decrypt']) {
    const active = tabName === name;
    $(tabName + '-tab').classList.toggle('active', active);
    $(tabName + '-tab').setAttribute('aria-selected', String(active));
    $(tabName + '-tab').tabIndex = active ? 0 : -1;
    $(tabName + '-panel').hidden = !active;
  }
}

for (const name of ['encrypt', 'decrypt']) {
  $(name + '-tab').addEventListener('click', () => selectTab(name));
  $(name + '-tab').addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = name === 'encrypt' ? 'decrypt' : 'encrypt';
      selectTab(next);
      $(next + '-tab').focus();
    }
  });
}

$('generate').addEventListener('click', run(async () => {
  $('key').value = toBase64(crypto.getRandomValues(new Uint8Array(32)));
  $('key-status').textContent = '';
  show('New AES-256 key generated');
}));

$('encrypt').addEventListener('click', run(async () => {
  const key = await importKey();
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, key, encoder.encode($('plaintext').value)));
  const payload = new Uint8Array(nonce.length + ciphertext.length);
  payload.set(nonce);
  payload.set(ciphertext, nonce.length);
  $('encrypted').value = toBase64(payload);
  $('payload').value = $('encrypted').value;
  show('Value encrypted');
}));

$('decrypt').addEventListener('click', run(async () => {
  $('decrypted').value = '';
  const key = await importKey();
  const payload = fromBase64($('payload').value);
  if (payload.length < 28) throw new Error('Payload is too short. It needs a nonce and authentication tag.');
  try {
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: payload.slice(0, 12), tagLength: 128 }, key, payload.slice(12));
    $('decrypted').value = decoder.decode(plaintext);
    show('Value decrypted');
  } catch {
    throw new Error('Decryption failed. Check the key, payload, and format.');
  }
}));

document.querySelectorAll('[data-copy]').forEach((button) => button.addEventListener('click', run(async () => {
  const value = $(button.dataset.copy).value;
  if (!value) throw new Error('Nothing to copy yet.');
  await navigator.clipboard.writeText(value);
  show('Copied to clipboard');
})));

if (!globalThis.crypto?.subtle) {
  $('key-status').textContent = 'Web Crypto requires HTTPS or localhost.';
  $('generate').disabled = $('encrypt').disabled = $('decrypt').disabled = true;
}
