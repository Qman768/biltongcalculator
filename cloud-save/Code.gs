// Biltong Calculator cloud save, stored in your own Google account.
// Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
// To update the code later without changing the link: Deploy > Manage deployments > edit > Version: New version.
// Anyone with the web app link can read and replace this data, so keep the link private.

const SCRIPT_VERSION = 2; // 2 adds named slots (e.g. "rice"); no slot is the original biltong data
const CHUNK_CHARS = 2000; // property values are capped at 9 KB, and characters can be up to 4 bytes
const SNAPSHOT_DAYS = 3; // daily copies kept in case a bad save overwrites good data
const props = PropertiesService.getScriptProperties();

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.info) return json_(JSON.stringify({ version: SCRIPT_VERSION }));
  const prefix = slotPrefix_(p.slot);
  if (p.list) return json_(props.getProperty(prefix + 'snapshots') || '[]');
  return json_(read_(prefix + (p.date ? 'snap_' + p.date : 'current')) || '{}');
}

function doPost(e) {
  const text = e.postData.contents;
  const payload = JSON.parse(text);
  if (!payload || typeof payload.data !== 'object') throw new Error('Not a biltong backup');
  const prefix = slotPrefix_(payload.slot);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    write_(prefix + 'current', text);
    snapshot_(prefix, text);
  } finally {
    lock.releaseLock();
  }
  return json_(JSON.stringify({ ok: true, savedAt: payload.savedAt }));
}

function slotPrefix_(slot) {
  if (!slot) return '';
  if (!/^[a-z]{1,20}$/.test(slot)) throw new Error('Bad slot name');
  return slot + '_';
}

function snapshot_(prefix, text) {
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const listKey = prefix + 'snapshots';
  const dates = JSON.parse(props.getProperty(listKey) || '[]').filter((d) => d !== today);
  dates.push(today);
  while (dates.length > SNAPSHOT_DAYS) remove_(prefix + 'snap_' + dates.shift());
  write_(prefix + 'snap_' + today, text);
  props.setProperty(listKey, JSON.stringify(dates));
}

function write_(key, text) {
  const oldCount = Number(props.getProperty(key + '_n') || 0);
  const count = Math.ceil(text.length / CHUNK_CHARS);
  const values = {};
  values[key + '_n'] = String(count);
  for (let i = 0; i < count; i++) values[key + '_' + i] = text.slice(i * CHUNK_CHARS, (i + 1) * CHUNK_CHARS);
  props.setProperties(values);
  for (let i = count; i < oldCount; i++) props.deleteProperty(key + '_' + i);
}

function read_(key) {
  const count = Number(props.getProperty(key + '_n') || 0);
  let text = '';
  for (let i = 0; i < count; i++) text += props.getProperty(key + '_' + i) || '';
  return text;
}

function remove_(key) {
  const count = Number(props.getProperty(key + '_n') || 0);
  for (let i = 0; i < count; i++) props.deleteProperty(key + '_' + i);
  props.deleteProperty(key + '_n');
}

function json_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}
