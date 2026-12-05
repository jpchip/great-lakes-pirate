import * as THREE from 'three';
import { ShipCamera, type ShipPose, type SurfaceSampler } from '../gameplay/camera/ship-camera';

/**
 * Drives the sailing camera (gameplay/camera/ship-camera) from the mouse and copies it
 * into the three.js camera. The cursor stays free (plan 02 §2): drag with the left or
 * middle button to orbit, wheel to zoom, hold the Spyglass input (right mouse) to look
 * where the cursor points and drag to pan it. Right mouse never opens the browser menu
 * over the game.
 */
export class CameraRig {
  readonly ship = new ShipCamera();
  /** Spyglass on toggle instead of hold (plan 13 §9). */
  spyglassToggle = false;
  /** Whether the Spyglass input is down; main wires it to the input action map. */
  spyglassDown: () => boolean = () => false;
  /** Pause menu open: ignore the mouse and drop the spyglass. */
  suspended = false;

  private dx = 0;
  private dy = 0;
  private wheel = 0;
  private readonly cursor = new THREE.Vector2();
  /** Set when the mouse moves; main reads and clears it to hand control back from the pad. */
  mouseMoved = false;
  private wasDown = false;
  private toggled = false;
  private readonly look = new THREE.Vector3();
  private readonly ray = { origin: { x: 0, y: 0, z: 0 }, dir: { x: 0, y: 0, z: -1 } };
  private readonly element: HTMLElement;
  private readonly detach: () => void;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    element: HTMLElement,
  ) {
    this.element = element;
    let lastX = 0;
    let lastY = 0;
    const onDown = (e: PointerEvent): void => {
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent): void => {
      this.mouseMoved = true;
      const rect = element.getBoundingClientRect();
      this.cursor.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
      // Any held button drags: left or middle orbits, right pans the spyglass.
      if (e.buttons !== 0 && !this.suspended) {
        this.dx += e.clientX - lastX;
        this.dy += e.clientY - lastY;
      }
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onWheel = (e: WheelEvent): void => {
      if (this.suspended) return;
      e.preventDefault();
      // Lines or pages from a mouse, pixels from a trackpad: about one notch per 100 px.
      const scale = e.deltaMode === 1 ? 1 / 3 : e.deltaMode === 2 ? 3 : 1 / 100;
      this.wheel += Math.max(-3, Math.min(3, e.deltaY * scale));
    };
    const onContextMenu = (e: Event): void => e.preventDefault();
    element.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('contextmenu', onContextMenu);
    this.detach = () => {
      element.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('contextmenu', onContextMenu);
    };
  }

  /**
   * The cursor's ray from the camera as last drawn (zone axes, a unit direction): aim mode
   * lays the gun where it meets the water (Phase 6 piece B).
   */
  cursorRay(): {
    origin: { x: number; y: number; z: number };
    dir: { x: number; y: number; z: number };
  } {
    this.look.set(this.cursor.x, this.cursor.y, 0.5).unproject(this.camera);
    this.look.sub(this.camera.position).normalize();
    const { origin, dir } = this.ray;
    origin.x = this.camera.position.x;
    origin.y = this.camera.position.y;
    origin.z = this.camera.position.z;
    dir.x = this.look.x;
    dir.y = this.look.y;
    dir.z = this.look.z;
    return this.ray;
  }

  /** Puts the cursor at a screen point, -1..1 each way (the pad's aim cursor). */
  setCursorNdc(x: number, y: number): void {
    this.cursor.set(x, y);
  }

  /** Orbit the view by stick pixels, as a drag of the mouse would. */
  stickOrbit(dx: number, dy: number): void {
    if (this.suspended) return;
    this.dx += dx;
    this.dy += dy;
  }

  /** A world point on the screen, -1..1 each way, as the camera was last placed. */
  project(x: number, y: number, z: number, out: { x: number; y: number }): boolean {
    this.look.set(x, y, z).project(this.camera);
    out.x = this.look.x;
    out.y = this.look.y;
    return this.look.z > 0 && this.look.z < 1;
  }

  /** A gunsight cursor over the water while aiming. */
  setAimCursor(on: boolean): void {
    this.element.style.cursor = on ? 'crosshair' : '';
  }

  dispose(): void {
    this.detach();
  }

  /** Feed the mouse into the camera, place it, and copy it to the three.js camera. */
  update(pose: ShipPose, surface: SurfaceSampler, frameSeconds: number): void {
    const cam = this.ship;
    this.updateSpyglass();
    // Drag right swings the view right; in the chase view that orbits the boom left.
    cam.orbit(cam.spyglass ? this.dx : -this.dx, this.dy);
    cam.zoom(this.wheel);
    this.dx = 0;
    this.dy = 0;
    this.wheel = 0;
    cam.update(pose, surface, frameSeconds);

    this.camera.position.set(cam.position.x, cam.position.y, cam.position.z);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(cam.target.x, cam.target.y, cam.target.z);
    if (cam.roll !== 0) this.camera.rotateZ(-cam.roll);
    if (Math.abs(this.camera.fov - cam.fovDeg) > 0.01) {
      this.camera.fov = cam.fovDeg;
      this.camera.updateProjectionMatrix();
    }
  }

  private updateSpyglass(): void {
    const down = !this.suspended && this.spyglassDown();
    let on: boolean;
    if (this.suspended) {
      this.toggled = false;
      on = false;
    } else if (this.spyglassToggle) {
      if (down && !this.wasDown) this.toggled = !this.toggled;
      on = this.toggled;
    } else {
      on = down;
    }
    this.wasDown = down;
    if (on && !this.ship.spyglass) {
      // Look where the cursor points in the chase view.
      this.look.set(this.cursor.x, this.cursor.y, 0.5).unproject(this.camera);
      this.look.sub(this.camera.position).normalize();
      this.ship.setSpyglass(true, { origin: this.camera.position, dir: this.look });
    } else if (!on && this.ship.spyglass) {
      this.ship.setSpyglass(false);
    }
  }
}
