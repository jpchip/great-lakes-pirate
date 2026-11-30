import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  NIGHT_GROUND_FLOOR,
  NIGHT_RIM_FLOOR,
  NIGHT_SKY_FLOOR,
  StyleLighting,
} from '../src/render/style/stylized-material';

/** The night readability floor: a moonless night keeps a dim ambient, day is untouched. */
describe('style lighting night floor', () => {
  const key = new THREE.DirectionalLight(0x9fb6dc, 0);

  it('lifts a moonless night to the floor', () => {
    const lighting = new StyleLighting();
    const hemi = new THREE.HemisphereLight(0x26324c, 0x04070a, 0.22);
    lighting.fromSceneLights(hemi, key, new THREE.Color(0, 0, 0), 1.3);
    const u = lighting.uniforms;
    expect(u.uSkyAmbient.value.equals(NIGHT_SKY_FLOOR)).toBe(true);
    expect(u.uGroundAmbient.value.equals(NIGHT_GROUND_FLOOR)).toBe(true);
    expect(u.uRimColor.value.equals(NIGHT_RIM_FLOOR)).toBe(true);
  });

  it('leaves daylight as the scene lights set it', () => {
    const lighting = new StyleLighting();
    const hemi = new THREE.HemisphereLight(0xe6eef3, 0x2e3e48, 1.5);
    lighting.fromSceneLights(hemi, key, new THREE.Color(0.2, 0.2, 0.2), 1.3);
    const sky = hemi.color.clone().multiplyScalar((1.5 * 1.3) / Math.PI);
    expect(lighting.uniforms.uSkyAmbient.value.equals(sky)).toBe(true);
  });
});
