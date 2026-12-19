import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';
import { FindAuthError, parseTracker, createFindClient } from '../src/find.js';
import { buildDevice, buildStates } from '../src/devices/tracker.js';
import {
  TrackerService,
  TRACKER_MOVED_TRIGGER,
  TRACKER_BATTERY_LOW_TRIGGER,
  distanceMeters,
} from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS, TRACKERS_OVERVIEW_WIDGET, refreshWidgets } from '../src/widgets.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((e) => e.key);

// A fake SmartThings Find: `world.trackers` is what the account holds.
function fakeFind(world) {
  return async (url, init = {}) => {
    const { pathname } = new URL(url);
    const json = (body, status = 200, headers = {}) =>
      new Response(JSON.stringify(body), { status, headers });
    if (!String(init.headers?.Cookie).includes('good')) return json({}, 401);
    if (pathname === '/chkLogin.do') return json({}, 200, { _csrf: 'token' });
    if (pathname === '/device/getDeviceList.do') {
      return json({
        deviceList: world.trackers.map(({ dvceID, dvceName }) => ({ dvceID, dvceName })),
      });
    }
    const { dvceId } = JSON.parse(init.body);
    const t = world.trackers.find((x) => x.dvceID === dvceId);
    return json({
      operation: [{ oprnType: 'LOCATION', latitude: t.lat, longitude: t.lon, battery: t.battery }],
    });
  };
}

const newWorld = () => ({
  trackers: [{ dvceID: 'abc123', dvceName: 'Keys', lat: 48.8566, lon: 2.3522, battery: 80 }],
});
const setup = (world = newWorld(), session = 'good') => {
  const gladys = createFakeGladys();
  const service = new TrackerService(gladys, { fetchImpl: fakeFind(world) });
  service.setConfig(normalizeConfig({ session_id: session }));
  return { gladys, service, world };
};

test('config: defaults, coercion and trimming', () => {
  assert.equal(normalizeConfig().battery_alert, DEFAULT_CONFIG.battery_alert);
  const config = normalizeConfig({
    session_id: ' abc ',
    battery_alert: '15',
    poll_frequency: '600',
  });
  assert.equal(config.session_id, 'abc');
  assert.equal(config.battery_alert, 15);
  assert.equal(config.poll_frequency, 600);
});

test('parseTracker tolerates missing data', () => {
  const tracker = parseTracker({ dvceID: 'x' }, {});
  assert.deepEqual([tracker.latitude, tracker.battery], [null, null]);
  assert.equal(parseTracker({ dvceID: 'x' }, { operation: [{ battery: 140 }] }).battery, 100);
});

test('the client rejects an expired session', async () => {
  const client = createFindClient({ sessionId: 'bad', fetchImpl: fakeFind(newWorld()) });
  await assert.rejects(client.listTrackers(), FindAuthError);
});

test('Gladys accepts the discovery payload and every feature has its columns', async () => {
  const { gladys, service } = setup();
  await service.discover();
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.external_id, gladys.externalIds('tracker', 'abc123').device);
  for (const f of device.features) {
    assert.ok(Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
    assert.equal(typeof f.read_only, 'boolean');
    assert.equal(typeof f.has_feedback, 'boolean');
  }
  assert.equal(buildDevice(gladys, service.trackers[0]).features.length, 2);
});

test('refresh publishes battery and location', async () => {
  const { gladys, service } = setup();
  await service.refresh();
  const states = buildStates(gladys, service.trackers[0]);
  assert.equal(states.length, 2);
  assert.equal(
    states.find((s) => s.device_feature_external_id.endsWith('location')).text,
    '48.856600,2.352200',
  );
});

test('events: the first read fires nothing, a move and a battery drop fire once', async () => {
  const { gladys, service, world } = setup();
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0);

  world.trackers[0].lat += 0.0001; // ~11 m: noise
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0);

  world.trackers[0].lat += 0.01; // ~1.1 km
  world.trackers[0].battery = 10;
  await service.refresh();
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRACKER_MOVED_TRIGGER, TRACKER_BATTERY_LOW_TRIGGER],
  );

  await service.refresh(); // still low, not moving
  assert.equal(gladys.fake.sceneEvents.length, 2);
});

test('event data only carries declared keys, device is an external_id', async () => {
  const { gladys, service, world } = setup();
  await service.refresh();
  world.trackers[0].lat += 0.01;
  world.trackers[0].battery = 5;
  await service.refresh();
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const k of Object.keys(data)) assert.ok(declared.includes(k), `${key}.${k}`);
    assert.equal(data.device, gladys.externalIds('tracker', 'abc123').device);
  }
});

test('refreshes triggered by a scene action or widget never fire events', async () => {
  const { gladys, service, world } = setup();
  await service.refresh();
  world.trackers[0].lat += 0.01;
  const outputs = await SCENE_ACTIONS.refresh_trackers(service);
  assert.deepEqual(outputs, { count: 1 });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await service.refresh(); // the move is still reported afterwards
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('locate_tracker returns declared outputs, found:false for an unknown tracker', async () => {
  const { gladys, service } = setup();
  const device = gladys.externalIds('tracker', 'abc123').device;
  const out = await SCENE_ACTIONS.locate_tracker(service, { fields: { device } });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'locate_tracker').outputs);
  assert.deepEqual(Object.keys(out).sort(), declared.sort());
  assert.equal(out.battery, 80);
  assert.deepEqual(await SCENE_ACTIONS.locate_tracker(service, { fields: { device: 'nope' } }), {
    found: false,
  });
});

test('a failing read is retried at the next poll, an early poll is skipped', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const { service, world } = setup(newWorld(), 'bad');
  await assert.rejects(service.onPoll(), FindAuthError);
  service.setConfig(normalizeConfig({ session_id: 'good' }));
  assert.equal(await service.onPoll(), true);
  t.mock.timers.tick(60_000);
  assert.equal(await service.onPoll(), false, 'interval is 300 s');
  t.mock.timers.tick(250_000);
  assert.equal(await service.onPoll(), true);
  assert.ok(world);
});

test('distanceMeters', () => {
  const d = distanceMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 });
  assert.ok(Math.abs(d - 111_195) < 100);
});

test('widget content is valid, empty or not, and its button refreshes', async () => {
  const { gladys, service } = setup();
  const widget = WIDGETS[TRACKERS_OVERVIEW_WIDGET];
  assert.deepEqual(validateWidgetContent(await widget.get(service)), []);
  await service.refresh();
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
  const button = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(service, { actionKey: button.action.key });
  assert.ok(toast.en.length <= 200);
  await assert.rejects(widget.action(service, { actionKey: 'x' }), /Unknown widget action/);
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
