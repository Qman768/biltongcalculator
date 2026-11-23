// Biltong Calculator cloud save, stored in your own Google account.
// Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
// Anyone with the web app link can read and replace this data, so keep the link private.

const CHUNK_CHARS = 2000; // property values are capped at 9 KB, and characters can be up to 4 bytes
const SNAPSHOT_DAYS = 3; // daily copies kept in case a bad save overwrites good data
const props = PropertiesService.getScriptProperties();

function doGet(e) {
  const date = e && e.parameter && e.parameter.date;
  if (e && e.parameter && e.parameter.list) {
    return json_(props.getProperty('snapshots') || '[]');
  }
  return json_(read_(date ? 'snap_' + date : 'current') || '{}');
}

function doPost(e) {
  const text = e.postData.contents;
  const payload = JSON.parse(text);
  if (!payload || typeof payload.data !== 'object') throw new Error('Not a biltong backup');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    write_('current', text);
    snapshot_(text);
  } finally {
    lock.releaseLock();
  }
  return json_(JSON.stringify({ ok: true, savedAt: payload.savedAt }));
}

function snapshot_(text) {
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const dates = JSON.parse(props.getProperty('snapshots') || '[]').filter((d) => d !== today);
  dates.push(today);
  while (dates.length > SNAPSHOT_DAYS) remove_('snap_' + dates.shift());
  write_('snap_' + today, text);
  props.setProperty('snapshots', JSON.stringify(dates));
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
