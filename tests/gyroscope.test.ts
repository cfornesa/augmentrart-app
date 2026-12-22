import test from 'node:test';
import assert from 'node:assert/strict';
import { orientationLook, lookChange, hasOrientationReading, isPermissionGatedIOS, type Orientation } from '../src/core/gyroscope.js';

const pose = (alpha: number, beta = 90, gamma = 0): Orientation => ({ alpha, beta, gamma });
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' != ' + expected);

test('only complete finite orientation readings establish sensor availability', () => {
  assert.equal(hasOrientationReading(pose(0)), true);
  assert.equal(hasOrientationReading({ alpha: null, beta: null, gamma: null }), false);
  assert.equal(hasOrientationReading({ alpha: 0, beta: 90, gamma: NaN }), false);
  assert.equal(hasOrientationReading({ alpha: Infinity, beta: 90, gamma: 0 }), false);
});

test('permission-gated iOS can offer the tap before readings arrive', () => {
  assert.equal(isPermissionGatedIOS('iPhone', 5, true), true);
  assert.equal(isPermissionGatedIOS('MacIntel', 5, true), true);
  assert.equal(isPermissionGatedIOS('MacIntel', 0, true), false);
  assert.equal(isPermissionGatedIOS('Win32', 0, true), false);
  assert.equal(isPermissionGatedIOS('iPhone', 5, false), false);
});

test('upright phone looks level and turning and tilting change only look direction', () => {
  const upright = orientationLook(pose(0));
  close(upright.yaw, 0); close(upright.pitch, 0);
  const turn = lookChange(upright, orientationLook(pose(30, 110)));
  close(turn.yaw, 30); close(turn.pitch, 20);
  close(lookChange(orientationLook(pose(350)), orientationLook(pose(10))).yaw, 20);
  close(lookChange(orientationLook(pose(10)), orientationLook(pose(350))).yaw, -20);
});

test('rotation around the phone back axis does not roll the view', () => {
  const a = orientationLook(pose(30, 90, 0));
  const b = orientationLook(pose(-60, 0, 90));
  close(lookChange(a, b).yaw, 0);
  close(lookChange(a, b).pitch, 0);
  const flat = orientationLook(pose(0, 0, 30));
  close(flat.pitch, -60);
});
