// -----------------------------------------------------------------------------
// Client of the SmartThings Find web service (smartthingsfind.samsung.com),
// the same service the Home Assistant integration reads. Samsung publishes no
// official API for it: the client reuses the session cookie (JSESSIONID) of a
// browser logged in to the service, like the web page does.
//
// The network goes through an injectable `fetch`, so tests never touch it.
// Parsing is deliberately tolerant: a missing field gives `null`, never a throw.
// -----------------------------------------------------------------------------

export const FIND_BASE_URL = 'https://smartthingsfind.samsung.com';

export class FindAuthError extends Error {}

const num = (value) => {
  const n = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  return Number.isFinite(n) ? n : null;
};

/**
 * Turn a Find device and its operation list into a tracker.
 * `id` is the identifier Samsung gives the device: it keys the external_id.
 */
export function parseTracker(device, details = {}) {
  const operations = Array.isArray(details.operation) ? details.operation : [];
  const located = operations.find((op) => op?.oprnType === 'LOCATION' && num(op.latitude) !== null);
  const withBattery = operations.find((op) => num(op?.battery) !== null);
  const battery = num(withBattery?.battery ?? device.battery);
  return {
    id: String(device.dvceID ?? device.dvceId),
    name: String(device.modelName || device.dvceName || device.dvceID),
    label: String(device.dvceName || device.modelName || device.dvceID),
    latitude: located ? num(located.latitude) : null,
    longitude: located ? num(located.longitude) : null,
    battery: battery === null ? null : Math.min(100, Math.max(0, Math.round(battery))),
    updatedAt: located?.timestamp ?? located?.lastUpdate ?? null,
  };
}

export function createFindClient({ sessionId, fetchImpl = fetch }) {
  const cookie = `JSESSIONID=${sessionId}`;
  let csrf = null;

  async function request(path, { method = 'POST', body } = {}) {
    const response = await fetchImpl(`${FIND_BASE_URL}${path}`, {
      method,
      headers: {
        Cookie: cookie,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(csrf ? { _csrf: csrf } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    if (response.status === 401 || response.status === 403) {
      throw new FindAuthError('The SmartThings Find session expired');
    }
    if (!response.ok) {
      throw new Error(`SmartThings Find answered HTTP ${response.status}`);
    }
    return { response, data: await response.json().catch(() => ({})) };
  }

  async function ensureSession() {
    if (!sessionId) throw new FindAuthError('No SmartThings Find session configured');
    if (csrf) return;
    const { response } = await request('/chkLogin.do', { method: 'GET' });
    csrf = response.headers.get('_csrf');
    if (!csrf) throw new FindAuthError('The SmartThings Find session is not logged in');
  }

  return {
    /** Every tracker of the account, with its last known location and battery. */
    async listTrackers() {
      await ensureSession();
      const { data } = await request('/device/getDeviceList.do', { body: {} });
      const devices = Array.isArray(data.deviceList) ? data.deviceList : [];
      const trackers = [];
      for (const device of devices) {
        const { data: details } = await request('/device/selectDevice.do', {
          body: { dvceId: device.dvceID ?? device.dvceId, removeDevice: [] },
        });
        trackers.push(parseTracker(device, details));
      }
      return trackers;
    },
  };
}
