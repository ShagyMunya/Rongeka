import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountDashboard} from '../src/dashboard.js';
test('dashboard module loads without syntax errors',()=>{assert.equal(typeof mountDashboard,'function')});
