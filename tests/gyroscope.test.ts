import test from 'node:test';
import assert from 'node:assert/strict';
import { orientationLook, lookChange, type Orientation } from '../src/core/gyroscope.js';

const pose = (alpha: number, beta = 90, gamma = 0): Orientation => ({ alpha, beta, gamma });
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' != ' + expected);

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
