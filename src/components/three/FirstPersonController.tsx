import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BACKGROUND_NPCS } from '../../data/backgroundNpcs';
import { EMPLOYEE_LIST } from '../../data/employees';
import { resolvePlayerMovement } from '../../scene/officeCollision';
import type { NearbyTarget } from '../../types/office';

interface FirstPersonControllerProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  npcPositionsRef: React.MutableRefObject<Record<string, { x: number; z: number }>>;
  isDraggingRef: React.MutableRefObject<boolean>;
  onNearbyChange: (target: NearbyTarget | null) => void;
  onProximityGreet: (target: NearbyTarget) => void;
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

const EYE_HEIGHT = 1.65;
const WALK_SPEED = 4.1;
const EMPLOYEE_NEARBY_THRESHOLD = 3.8;
const NPC_NEARBY_THRESHOLD = 2.85;
const GREETING_ENTER_RADIUS = 2.6;
const GREETING_EXIT_RADIUS = 2.95;

export function FirstPersonController({
  playerPosRef,
  npcPositionsRef,
  isDraggingRef,
  onNearbyChange,
  onProximityGreet,
}: FirstPersonControllerProps) {
  const { camera, gl } = useThree();

  const keysRef = useRef<Record<string, boolean>>({});
  const targetYawRef = useRef(-0.14);
  const targetPitchRef = useRef(-0.03);
  const currentYawRef = useRef(-0.14);
  const currentPitchRef = useRef(-0.03);
  const currentRollRef = useRef(0);

  const pointerDownRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const dragAccumRef = useRef(0);
  const lastNearbyKeyRef = useRef<string | null>(null);
  const insideGreetingRadiusRef = useRef<Set<string>>(new Set());
  const walkCycleRef = useRef(0);

  // Initialize camera spawn position facing the office & feature wall/skyline
  useEffect(() => {
    playerPosRef.current.set(0.2, EYE_HEIGHT, 4.8);
    camera.position.copy(playerPosRef.current);
    _euler.set(currentPitchRef.current, currentYawRef.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(_euler);
  }, [camera, playerPosRef]);

  // Keyboard movement listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        return;
      }
      keysRef.current[e.code] = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onBlur = () => {
      keysRef.current = {};
      pointerDownRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Mouse drag-to-look listeners on canvas
  useEffect(() => {
    const domElement = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownRef.current = true;
      isDraggingRef.current = false;
      dragAccumRef.current = 0;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDownRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      dragAccumRef.current += Math.hypot(dx, dy);
      if (dragAccumRef.current > 6) {
        isDraggingRef.current = true;
      }

      const sensitivity = 0.0032;
      targetYawRef.current -= dx * sensitivity;
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current - dy * sensitivity,
        -1.05,
        1.05,
      );
    };

    const onPointerUp = () => {
      pointerDownRef.current = false;
      window.setTimeout(() => {
        isDraggingRef.current = false;
      }, 40);
    };

    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl.domElement, isDraggingRef]);

  useFrame((_, delta) => {
    const clampedDelta = Math.min(delta, 0.1);

    // Smooth camera damping for architectural walkthrough feel
    currentYawRef.current = THREE.MathUtils.damp(
      currentYawRef.current,
      targetYawRef.current,
      12,
      clampedDelta,
    );
    currentPitchRef.current = THREE.MathUtils.damp(
      currentPitchRef.current,
      targetPitchRef.current,
      12,
      clampedDelta,
    );

    const activeTag = (document.activeElement?.tagName ?? '').toUpperCase();
    const typing = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
    const keys = keysRef.current;

    const moveForward = !typing && (keys.KeyW || keys.ArrowUp) ? 1 : 0;
    const moveBackward = !typing && (keys.KeyS || keys.ArrowDown) ? 1 : 0;
    const moveRight = !typing && (keys.KeyD || keys.ArrowRight) ? 1 : 0;
    const moveLeft = !typing && (keys.KeyA || keys.ArrowLeft) ? 1 : 0;

    const zAxis = moveForward - moveBackward;
    const xAxis = moveRight - moveLeft;

    let isMoving = false;
    if (zAxis !== 0 || xAxis !== 0) {
      isMoving = true;
      _forward.set(-Math.sin(currentYawRef.current), 0, -Math.cos(currentYawRef.current));
      _right.set(Math.cos(currentYawRef.current), 0, -Math.sin(currentYawRef.current));

      _move
        .set(0, 0, 0)
        .addScaledVector(_forward, zAxis)
        .addScaledVector(_right, xAxis)
        .normalize()
        .multiplyScalar(WALK_SPEED * clampedDelta);

      const resolved = resolvePlayerMovement(
        playerPosRef.current.x + _move.x,
        playerPosRef.current.z + _move.z,
      );
      playerPosRef.current.x = resolved.x;
      playerPosRef.current.z = resolved.z;
    }

    // Subtle walking head-bob & micro strafe roll
    if (isMoving) {
      walkCycleRef.current += clampedDelta * 9.5;
    } else {
      walkCycleRef.current = THREE.MathUtils.damp(walkCycleRef.current, 0, 7, clampedDelta);
    }

    const bobOffset = isMoving ? Math.sin(walkCycleRef.current) * 0.024 : 0;
    const targetRoll = isMoving ? -xAxis * 0.008 : 0;
    currentRollRef.current = THREE.MathUtils.damp(
      currentRollRef.current,
      targetRoll,
      10,
      clampedDelta,
    );

    _euler.set(currentPitchRef.current, currentYawRef.current, currentRollRef.current, 'YXZ');
    camera.quaternion.setFromEuler(_euler);

    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      playerPosRef.current.x,
      14,
      clampedDelta,
    );
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      playerPosRef.current.z,
      14,
      clampedDelta,
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      EYE_HEIGHT + bobOffset,
      12,
      clampedDelta,
    );

    // Proximity check to Sarah, David, and all background coworkers + 2.6-unit voice greeting entry
    let closestTarget: NearbyTarget | null = null;
    let closestDist = Infinity;
    let newlyEnteredTarget: NearbyTarget | null = null;
    let newlyEnteredDist = Infinity;

    for (const emp of EMPLOYEE_LIST) {
      const dx = playerPosRef.current.x - emp.position[0];
      const dz = playerPosRef.current.z - emp.position[2];
      const dist = Math.hypot(dx, dz);
      if (dist < EMPLOYEE_NEARBY_THRESHOLD && dist < closestDist) {
        closestDist = dist;
        closestTarget = { kind: 'employee', employee: emp };
      }

      const greetKey = `employee:${emp.id}`;
      if (insideGreetingRadiusRef.current.has(greetKey)) {
        if (dist > GREETING_EXIT_RADIUS) {
          insideGreetingRadiusRef.current.delete(greetKey);
        }
      } else if (dist <= GREETING_ENTER_RADIUS) {
        insideGreetingRadiusRef.current.add(greetKey);
        if (dist < newlyEnteredDist) {
          newlyEnteredDist = dist;
          newlyEnteredTarget = { kind: 'employee', employee: emp };
        }
      }
    }

    for (const npc of BACKGROUND_NPCS) {
      const live = npcPositionsRef.current[npc.id];
      const nx = live ? live.x : npc.position[0];
      const nz = live ? live.z : npc.position[2];
      const dx = playerPosRef.current.x - nx;
      const dz = playerPosRef.current.z - nz;
      const dist = Math.hypot(dx, dz);
      if (dist < NPC_NEARBY_THRESHOLD && dist < closestDist) {
        closestDist = dist;
        closestTarget = { kind: 'npc', npc };
      }

      const greetKey = `npc:${npc.id}`;
      if (insideGreetingRadiusRef.current.has(greetKey)) {
        if (dist > GREETING_EXIT_RADIUS) {
          insideGreetingRadiusRef.current.delete(greetKey);
        }
      } else if (dist <= GREETING_ENTER_RADIUS) {
        insideGreetingRadiusRef.current.add(greetKey);
        if (dist < newlyEnteredDist) {
          newlyEnteredDist = dist;
          newlyEnteredTarget = { kind: 'npc', npc };
        }
      }
    }

    const nextKey = closestTarget
      ? closestTarget.kind === 'employee'
        ? `employee:${closestTarget.employee.id}`
        : `npc:${closestTarget.npc.id}`
      : null;

    if (nextKey !== lastNearbyKeyRef.current) {
      lastNearbyKeyRef.current = nextKey;
      onNearbyChange(closestTarget);
    }

    if (newlyEnteredTarget) {
      onProximityGreet(newlyEnteredTarget);
    }
  });

  return null;
}
