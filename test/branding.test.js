import {test} from 'node:test';
import assert from 'node:assert/strict';
import {removeWhiteMatte} from '../src/branding.js';
test('white and near-white matte becomes transparent; blue and silver remain',()=>{
 const pixels=new Uint8ClampedArray([255,255,255,255,248,247,246,255,7,94,234,255,130,130,130,255,222,228,235,255]);
 removeWhiteMatte(pixels);
 assert.deepEqual([...pixels.slice(0,8)],[255,255,255,0,248,247,246,0]);
 assert.deepEqual([...pixels.slice(8,16)],[7,94,234,255,130,130,130,255]);
 assert.ok(pixels[19]>0&&pixels[19]<255);
});
