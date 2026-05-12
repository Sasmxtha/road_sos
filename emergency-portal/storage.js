// ================================================================
//  RoadSOS — Local Storage (replaces SQLite)
// ================================================================

export function initStorage() {
  if (!localStorage.getItem('contacts')) localStorage.setItem('contacts', '[]');
}

export function getProfile() {
  try { return JSON.parse(localStorage.getItem('profile') || 'null'); } catch { return null; }
}

export function saveProfile(profile) {
  localStorage.setItem('profile', JSON.stringify(profile));
}

export function getContacts() {
  try { return JSON.parse(localStorage.getItem('contacts') || '[]'); } catch { return []; }
}

export function saveContact(contact) {
  const contacts = getContacts();
  contacts.push(contact);
  localStorage.setItem('contacts', JSON.stringify(contacts));
}

export function deleteContact(index) {
  const contacts = getContacts();
  contacts.splice(index, 1);
  localStorage.setItem('contacts', JSON.stringify(contacts));
}
