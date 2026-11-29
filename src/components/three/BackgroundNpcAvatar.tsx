import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { EMPLOYEE_LIST } from '../../data/employees';
import { resolvePlayerMovement } from '../../scene/officeCollision';
import { createKnitTexture, createPlaidTexture } from '../../scene/textures';
import type { BackgroundNpcProfile } from '../../types/office';

// Pre-allocated math scratch objects for smooth steering & separation (zero per-frame GC)
const _posVec = new THREE.Vector3();
const _dirVec = new THREE.Vector3();
const _sepVec = new THREE.Vector3();
const _desiredVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _targetQuat = new THREE.Quaternion();

// Shared lightweight geometries across all 6 background coworkers for 60 FPS performance
const SHARED_GEOS = {
  hitCylinder: new THREE.CylinderGeometry(0.35, 0.35, 1.85, 8),
  shoeSole: new THREE.SphereGeometry(0.054, 10, 8),
  shoeUpper: new THREE.SphereGeometry(0.052, 10, 8),
  legWalking: new THREE.CylinderGeometry(0.072, 0.054, 0.74, 12),
  thighSeated: new THREE.CylinderGeometry(0.072, 0.062, 0.42, 10),
  shinSeated: new THREE.CylinderGeometry(0.058, 0.048, 0.44, 10),
  pelvis: new THREE.SphereGeometry(0.145, 14, 10),
  torso: new THREE.CylinderGeometry(0.165, 0.138, 0.48, 16),
  shoulders: new THREE.SphereGeometry(0.155, 14, 10),
  shirtCollar: new THREE.CylinderGeometry(0.088, 0.06, 0.34, 12),
  upperArm: new THREE.CapsuleGeometry(0.044, 0.19, 6, 10),
  forearm: new THREE.CapsuleGeometry(0.038, 0.17, 6, 10),
  hand: new THREE.SphereGeometry(0.038, 10, 8),
  neck: new THREE.CylinderGeometry(0.048, 0.056, 0.1, 10),
  head: new THREE.SphereGeometry(0.142, 16, 14),
  eye: new THREE.SphereGeometry(0.015, 8, 8),
  hairShort: new THREE.SphereGeometry(0.147, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
  hairFull: new THREE.SphereGeometry(0.148, 16, 14),
  hairBobSide: new THREE.CapsuleGeometry(0.044, 0.16, 6, 8),
  hairBun: new THREE.SphereGeometry(0.062, 12, 10),
  glassesRim: new THREE.TorusGeometry(0.026, 0.0038, 6, 14),
  lapel: new THREE.CapsuleGeometry(0.016, 0.19, 6, 8),
  eyeSclera: new THREE.SphereGeometry(0.017, 10, 10),
  eyebrow: new THREE.CapsuleGeometry(0.0038, 0.022, 4, 6),
  smile: new THREE.CapsuleGeometry(0.0038, 0.028, 4, 6),
};

interface BackgroundNpcAvatarProps {
  profile: BackgroundNpcProfile;
  index: number;
  isNearby?: boolean;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  npcPositionsRef: React.MutableRefObject<Record<string, { x: number; z: number }>>;
  isDraggingRef: React.MutableRefObject<boolean>;
  onSelect: (profile: BackgroundNpcProfile) => void;
  localPosition?: [number, number, number];
  localRotationY?: number;
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function BackgroundNpcAvatar({
  profile,
  index,
  isNearby = false,
  playerPosRef,
  npcPositionsRef,
  isDraggingRef,
  onSelect,
  localPosition,
  localRotationY,
}: BackgroundNpcAvatarProps) {
  const [hovered, setHovered] = useState(false);
  const [isWithinLabelRange, setIsWithinLabelRange] = useState(false);
  const withinRangeRef = useRef(false);

  const outfitTexture = useMemo(() => {
    if (profile.outfitStyle === 'plaid') {
      return createPlaidTexture(profile.jacketColor, '#0ea5e9', '#f8fafc');
    }
    if (profile.outfitStyle === 'sweater') {
      return createKnitTexture(profile.jacketColor);
    }
    return null;
  }, [profile.outfitStyle, profile.jacketColor]);

  useEffect(() => {
    return () => {
      outfitTexture?.dispose();
    };
  }, [outfitTexture]);

  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);

  // Walking patrol state (refs only — zero GC or React re-renders per frame)
  const posXRef = useRef(profile.position[0]);
  const posZRef = useRef(profile.position[2]);
  const yawRef = useRef(profile.rotationY);
  const wpIndexRef = useRef(0);
  const pauseTimerRef = useRef(profile.waypoints?.[0]?.pauseDuration ?? 1.5);
  const walkPhaseRef = useRef(index * 1.4);

  useEffect(() => {
    npcPositionsRef.current[profile.id] = {
      x: profile.position[0],
      z: profile.position[2],
    };
  }, [npcPositionsRef, profile.id, profile.position]);

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = 'pointer';
      return () => {
        document.body.style.cursor = 'auto';
      };
    }
    return undefined;
  }, [hovered]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.033);
    const t = state.clock.elapsedTime;
    const phase = index * 1.37;

    const playerDx = playerPosRef.current.x - posXRef.current;
    const playerDz = playerPosRef.current.z - posZRef.current;
    const distToPlayer = Math.hypot(playerDx, playerDz);
    const inLabelRange = distToPlayer <= 8.0;
    if (inLabelRange !== withinRangeRef.current) {
      withinRangeRef.current = inLabelRange;
      setIsWithinLabelRange(inLabelRange);
    }

    if (profile.mode === 'seated') {
      // Realistic seated typing animation, breathing & monitor gaze
      if (torsoRef.current) {
        torsoRef.current.position.y = 0.85 + Math.sin(t * 2.1 + phase) * 0.006;
        torsoRef.current.rotation.x = 0.1 + Math.sin(t * 0.85 + phase) * 0.012;
      }

      if (leftForearmRef.current && rightForearmRef.current) {
        leftForearmRef.current.rotation.x = -0.98 + Math.sin(t * 13.5 + phase) * 0.055;
        rightForearmRef.current.rotation.x = -0.98 + Math.cos(t * 14.2 + phase) * 0.055;
      }

      if (headRef.current) {
        // Subtle dual-monitor scanning & reading nods
        headRef.current.rotation.y = Math.sin(t * 0.65 + phase) * 0.12;
        headRef.current.rotation.x = 0.08 + Math.sin(t * 1.85 + phase) * 0.028;
      }
      return;
    }

    if (profile.mode === 'meeting-seated') {
      // Conference attendee: attentive head nods, posture shifts & periodic note-taking/typing
      const typingBurst = Math.sin(t * 0.48 + phase * 1.35) > 0.22;

      if (torsoRef.current) {
        torsoRef.current.position.y = 0.85 + Math.sin(t * 1.9 + phase) * 0.006;
        torsoRef.current.rotation.x = 0.06 + Math.sin(t * 0.55 + phase) * 0.035;
        torsoRef.current.rotation.y = Math.sin(t * 0.38 + phase) * 0.045;
      }

      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = THREE.MathUtils.damp(
          leftArmRef.current.rotation.x,
          typingBurst ? -0.64 : -0.52,
          6,
          delta,
        );
        rightArmRef.current.rotation.x = THREE.MathUtils.damp(
          rightArmRef.current.rotation.x,
          typingBurst ? -0.64 : -0.5,
          6,
          delta,
        );
      }

      if (leftForearmRef.current && rightForearmRef.current) {
        const targetLeft = typingBurst
          ? -0.98 + Math.sin(t * 12.2 + phase) * 0.055
          : -0.82 + Math.sin(t * 1.3 + phase) * 0.03;
        const targetRight = typingBurst
          ? -0.98 + Math.cos(t * 13.0 + phase) * 0.055
          : -0.78 + Math.cos(t * 1.4 + phase) * 0.035;

        leftForearmRef.current.rotation.x = THREE.MathUtils.damp(
          leftForearmRef.current.rotation.x,
          targetLeft,
          8,
          delta,
        );
        rightForearmRef.current.rotation.x = THREE.MathUtils.damp(
          rightForearmRef.current.rotation.x,
          targetRight,
          8,
          delta,
        );
      }

      if (headRef.current) {
        const targetPitch = typingBurst
          ? 0.14 + Math.sin(t * 2.2 + phase) * 0.025
          : 0.02 + Math.sin(t * 2.3 + phase) * 0.06; // attentive listening nods
        const targetYaw = typingBurst
          ? Math.sin(t * 0.8 + phase) * 0.06
          : Math.sin(t * 0.72 + phase) * 0.14;
        headRef.current.rotation.x = THREE.MathUtils.damp(
          headRef.current.rotation.x,
          targetPitch,
          6,
          delta,
        );
        headRef.current.rotation.y = THREE.MathUtils.damp(
          headRef.current.rotation.y,
          targetYaw,
          6,
          delta,
        );
      }
      return;
    }

    if (profile.mode === 'presenting') {
      // Presenting Engineering Lead: natural hand gestures, board glance & periodic head turns across team
      const boardGesture = Math.max(0, Math.sin(t * 0.75 + phase));

      if (torsoRef.current) {
        torsoRef.current.position.y = 1.05 + Math.sin(t * 2.0 + phase) * 0.008;
        torsoRef.current.rotation.y = Math.sin(t * 0.45 + phase) * 0.14;
      }

      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = THREE.MathUtils.damp(
          leftArmRef.current.rotation.x,
          -0.38 - boardGesture * 0.42,
          6,
          delta,
        );
        leftArmRef.current.rotation.z = THREE.MathUtils.damp(
          leftArmRef.current.rotation.z,
          0.18 + boardGesture * 0.24,
          6,
          delta,
        );
        rightArmRef.current.rotation.x = THREE.MathUtils.damp(
          rightArmRef.current.rotation.x,
          -0.32 + Math.sin(t * 1.9 + phase) * 0.16,
          7,
          delta,
        );
        rightArmRef.current.rotation.z = THREE.MathUtils.damp(
          rightArmRef.current.rotation.z,
          -0.14 - Math.cos(t * 1.4 + phase) * 0.08,
          7,
          delta,
        );
      }

      if (leftForearmRef.current && rightForearmRef.current) {
        leftForearmRef.current.rotation.x = THREE.MathUtils.damp(
          leftForearmRef.current.rotation.x,
          -0.55 - boardGesture * 0.25,
          6,
          delta,
        );
        rightForearmRef.current.rotation.x = THREE.MathUtils.damp(
          rightForearmRef.current.rotation.x,
          -0.78 + Math.cos(t * 2.3 + phase) * 0.22,
          7,
          delta,
        );
      }

      if (headRef.current) {
        // Scan naturally across Elena, Sam, Tariq and glance back toward presentation display
        headRef.current.rotation.y = THREE.MathUtils.damp(
          headRef.current.rotation.y,
          Math.sin(t * 0.65 + phase) * 0.34,
          5,
          delta,
        );
        headRef.current.rotation.x = THREE.MathUtils.damp(
          headRef.current.rotation.x,
          Math.sin(t * 2.1 + phase) * 0.05,
          6,
          delta,
        );
      }
      return;
    }

    // Smooth vector-based waypoint patrol with personal-space separation & quaternion slerp
    const waypoints = profile.waypoints;
    if (!waypoints || waypoints.length === 0 || !rootRef.current) return;

    const currentWp = waypoints[wpIndexRef.current];
    const dx = currentWp.x - posXRef.current;
    const dz = currentWp.z - posZRef.current;
    const distToWp = Math.hypot(dx, dz);

    let isWalking = false;

    if (pauseTimerRef.current > 0) {
      pauseTimerRef.current = Math.max(0, pauseTimerRef.current - delta);
      const lookYaw =
        isNearby && distToPlayer < 2.2
          ? Math.atan2(playerDx, playerDz)
          : typeof currentWp.lookAngle === 'number'
            ? currentWp.lookAngle
            : yawRef.current;
      const angleDiff = shortestAngleDiff(yawRef.current, lookYaw);
      yawRef.current += angleDiff * (1 - Math.exp(-5.5 * delta));
      _targetQuat.setFromAxisAngle(_upAxis, yawRef.current);
      rootRef.current.quaternion.slerp(_targetQuat, 1 - Math.exp(-6.5 * delta));

      if (pauseTimerRef.current === 0) {
        wpIndexRef.current = (wpIndexRef.current + 1) % waypoints.length;
      }
    } else if (distToWp < 0.2) {
      if (currentWp.pauseDuration && currentWp.pauseDuration > 0) {
        pauseTimerRef.current = currentWp.pauseDuration;
      } else {
        wpIndexRef.current = (wpIndexRef.current + 1) % waypoints.length;
      }
    } else {
      isWalking = true;
      _dirVec.set(dx / distToWp, 0, dz / distToWp);
      _desiredVec.copy(_dirVec);
      _sepVec.set(0, 0, 0);

      // Personal-space separation (minDistance = 0.9) against coworkers, Sarah/David, and player
      const minNpcDist = 0.9;
      for (const [otherId, otherPos] of Object.entries(npcPositionsRef.current)) {
        if (otherId === profile.id) continue;
        const ox = posXRef.current - otherPos.x;
        const oz = posZRef.current - otherPos.z;
        const oDist = Math.hypot(ox, oz);
        if (oDist < minNpcDist && oDist > 0.0001) {
          const weight = ((minNpcDist - oDist) / minNpcDist) * 1.45;
          _sepVec.x += (ox / oDist) * weight;
          _sepVec.z += (oz / oDist) * weight;
        }
      }

      const minAnchorDist = 1.05;
      for (const emp of EMPLOYEE_LIST) {
        const ex = posXRef.current - emp.position[0];
        const ez = posZRef.current - emp.position[2];
        const eDist = Math.hypot(ex, ez);
        if (eDist < minAnchorDist && eDist > 0.0001) {
          const weight = ((minAnchorDist - eDist) / minAnchorDist) * 1.6;
          _sepVec.x += (ex / eDist) * weight;
          _sepVec.z += (ez / eDist) * weight;
        }
      }

      if (distToPlayer < minAnchorDist && distToPlayer > 0.0001) {
        const px = posXRef.current - playerPosRef.current.x;
        const pz = posZRef.current - playerPosRef.current.z;
        const weight = ((minAnchorDist - distToPlayer) / minAnchorDist) * 1.6;
        _sepVec.x += (px / distToPlayer) * weight;
        _sepVec.z += (pz / distToPlayer) * weight;
      }

      _desiredVec.add(_sepVec);
      if (_desiredVec.lengthSq() > 0.0001) {
        _desiredVec.normalize();
      } else {
        _desiredVec.copy(_dirVec);
      }

      const targetYaw = Math.atan2(_desiredVec.x, _desiredVec.z);
      const angleDiff = shortestAngleDiff(yawRef.current, targetYaw);
      yawRef.current += angleDiff * (1 - Math.exp(-6.5 * delta));
      _targetQuat.setFromAxisAngle(_upAxis, yawRef.current);
      rootRef.current.quaternion.slerp(_targetQuat, 1 - Math.exp(-6.5 * delta));

      // Smoothly modulate forward speed slightly while rotating around corners
      const turnSlow = Math.max(0.45, Math.cos(Math.min(Math.abs(angleDiff), Math.PI * 0.6) * 0.65));
      const speed = (profile.walkSpeed ?? 0.75) * turnSlow;

      _posVec.set(posXRef.current, 0, posZRef.current).addScaledVector(_desiredVec, speed * delta);
      const clamped = resolvePlayerMovement(_posVec.x, _posVec.z, 0.36);
      posXRef.current = clamped.x;
      posZRef.current = clamped.z;

      walkPhaseRef.current += delta * 4.8;
    }

    npcPositionsRef.current[profile.id] = {
      x: posXRef.current,
      z: posZRef.current,
    };

    rootRef.current.position.set(posXRef.current, 0, posZRef.current);

    const legSwing = isWalking ? Math.sin(walkPhaseRef.current) * 0.42 : 0;
    const armSwing = isWalking ? Math.sin(walkPhaseRef.current) * 0.32 : 0;

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.damp(
        leftLegRef.current.rotation.x,
        legSwing,
        12,
        delta,
      );
      rightLegRef.current.rotation.x = THREE.MathUtils.damp(
        rightLegRef.current.rotation.x,
        -legSwing,
        12,
        delta,
      );
    }

    if (leftArmRef.current && rightArmRef.current) {
      const greetingGesture = !isWalking && isNearby;
      const targetLeftArm = greetingGesture ? -0.14 : -armSwing;
      const targetRightArm = greetingGesture
        ? -0.38 + Math.sin(t * 2.5 + phase) * 0.1
        : armSwing;

      leftArmRef.current.rotation.x = THREE.MathUtils.damp(
        leftArmRef.current.rotation.x,
        targetLeftArm,
        10,
        delta,
      );
      rightArmRef.current.rotation.x = THREE.MathUtils.damp(
        rightArmRef.current.rotation.x,
        targetRightArm,
        10,
        delta,
      );

      if (leftForearmRef.current) {
        const targetLeftForearm = greetingGesture ? -0.22 : -0.15;
        leftForearmRef.current.rotation.x = THREE.MathUtils.damp(
          leftForearmRef.current.rotation.x,
          targetLeftForearm,
          10,
          delta,
        );
      }

      if (rightForearmRef.current) {
        const targetRightForearm = greetingGesture
          ? -0.78 + Math.cos(t * 2.5 + phase) * 0.14
          : -0.15;
        rightForearmRef.current.rotation.x = THREE.MathUtils.damp(
          rightForearmRef.current.rotation.x,
          targetRightForearm,
          10,
          delta,
        );
      }
    }

    if (torsoRef.current) {
      torsoRef.current.position.y =
        1.05 +
        (isWalking ? Math.abs(Math.sin(walkPhaseRef.current)) * 0.016 : Math.sin(t * 2.1 + phase) * 0.008);
    }

    if (headRef.current) {
      const idleLookY = isWalking
        ? Math.sin(t * 0.8 + phase) * 0.06
        : Math.sin(t * 1.1 + phase) * 0.14;
      const idleLookX = isWalking ? 0 : Math.sin(t * 2.2 + phase) * 0.04;
      headRef.current.rotation.y = THREE.MathUtils.damp(
        headRef.current.rotation.y,
        idleLookY,
        6,
        delta,
      );
      headRef.current.rotation.x = THREE.MathUtils.damp(
        headRef.current.rotation.x,
        idleLookX,
        6,
        delta,
      );
    }
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (isDraggingRef.current) return;
    onSelect(profile);
  };

  const isSeated = profile.mode === 'seated' || profile.mode === 'meeting-seated';
  const emissive = hovered || isNearby ? '#38bdf8' : '#000000';
  const emissiveIntensity = hovered ? 0.24 : isNearby ? 0.14 : 0;
  const torsoColor = outfitTexture ? '#ffffff' : profile.jacketColor;
  const showCollarShirt = profile.outfitStyle === 'blazer' || profile.outfitStyle === 'cardigan';

  return (
    <group
      ref={rootRef}
      position={localPosition ?? profile.position}
      rotation={[0, localRotationY ?? profile.rotationY, 0]}
    >
      <group
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
        }}
        onClick={handleClick}
      >
        {/* Invisible hit cylinder */}
        <mesh
          geometry={SHARED_GEOS.hitCylinder}
          position={[0, isSeated ? 0.78 : 0.88, 0]}
          visible={false}
        >
          <meshBasicMaterial />
        </mesh>

        <group>
              {/* LOWER BODY: Seated vs Walking */}
              {isSeated ? (
          <group>
            {/* Seated Pelvis centered cleanly on ergonomic chair seat cushion */}
            <mesh
              geometry={SHARED_GEOS.pelvis}
              position={[0, 0.51, -0.01]}
              scale={[1.1, 0.6, 0.8]}
              castShadow
            >
              <meshStandardMaterial color={profile.pantsColor} roughness={0.82} />
            </mesh>
            {[-0.092, 0.092].map((xPos, idx) => (
              <group key={idx} position={[xPos, 0.49, 0.0]}>
                <mesh
                  geometry={SHARED_GEOS.thighSeated}
                  position={[0, 0, 0.16]}
                  rotation={[Math.PI / 2, 0, 0]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.pantsColor} roughness={0.82} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.shinSeated}
                  position={[0, -0.22, 0.33]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.pantsColor} roughness={0.82} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.shoeSole}
                  position={[0, -0.465, 0.37]}
                  scale={[0.92, 0.4, 1.55]}
                  castShadow
                >
                  <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.shoeUpper}
                  position={[0, -0.44, 0.36]}
                  scale={[0.88, 0.65, 1.5]}
                  castShadow
                >
                  <meshStandardMaterial color="#0f172a" roughness={0.45} />
                </mesh>
              </group>
            ))}
          </group>
        ) : (
          <group>
            <mesh
              geometry={SHARED_GEOS.pelvis}
              position={[0, 0.82, 0]}
              scale={[1.12, 0.64, 0.78]}
              castShadow
            >
              <meshStandardMaterial color={profile.pantsColor} roughness={0.82} />
            </mesh>
            {[-0.09, 0.09].map((xPos, idx) => (
              <group
                key={idx}
                ref={idx === 0 ? leftLegRef : rightLegRef}
                position={[xPos, 0.81, 0]}
              >
                <mesh
                  geometry={SHARED_GEOS.legWalking}
                  position={[0, -0.37, 0]}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial
                    color={profile.pantsColor}
                    roughness={0.82}
                    emissive={emissive}
                    emissiveIntensity={emissiveIntensity * 0.4}
                  />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.shoeSole}
                  position={[0, -0.785, 0.035]}
                  scale={[0.92, 0.4, 1.55]}
                  castShadow
                >
                  <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.shoeUpper}
                  position={[0, -0.76, 0.03]}
                  scale={[0.88, 0.65, 1.5]}
                  castShadow
                >
                  <meshStandardMaterial color="#0f172a" roughness={0.45} />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {/* UPPER BODY: Torso, Arms, Head */}
        <group ref={torsoRef} position={[0, isSeated ? 0.85 : 1.05, isSeated ? -0.01 : 0]}>
          <mesh
            geometry={SHARED_GEOS.torso}
            scale={[1.2, 1.0, 0.72]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={outfitTexture ?? undefined}
              color={torsoColor}
              roughness={0.72}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh
            geometry={SHARED_GEOS.shoulders}
            position={[0, 0.2, 0]}
            scale={[1.35, 0.48, 0.7]}
            castShadow
          >
            <meshStandardMaterial
              map={outfitTexture ?? undefined}
              color={torsoColor}
              roughness={0.72}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {showCollarShirt && (
            <mesh
              geometry={SHARED_GEOS.shirtCollar}
              position={[0, 0.06, 0.082]}
              scale={[0.7, 1.0, 0.34]}
              castShadow
            >
              <meshStandardMaterial color={profile.shirtColor} roughness={0.6} />
            </mesh>
          )}
          {profile.outfitStyle === 'blazer' &&
            [-0.065, 0.065].map((lx, idx) => (
              <mesh
                key={`lapel-${idx}`}
                geometry={SHARED_GEOS.lapel}
                position={[lx, 0.11, 0.11]}
                rotation={[0.08, 0, idx === 0 ? -0.18 : 0.18]}
                castShadow
              >
                <meshStandardMaterial
                  color={profile.jacketColor}
                  roughness={0.62}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                />
              </mesh>
            ))}

          {/* Left Arm */}
          <group
            ref={leftArmRef}
            position={[-0.215, 0.17, 0]}
            rotation={isSeated ? [-0.62, 0, 0.06] : [0.04, 0, 0.09]}
          >
            <mesh geometry={SHARED_GEOS.upperArm} position={[0, -0.1, 0]} castShadow>
              <meshStandardMaterial
                map={outfitTexture ?? undefined}
                color={torsoColor}
                roughness={0.72}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
            <group
              ref={leftForearmRef}
              position={[0, -0.22, 0]}
              rotation={isSeated ? [-0.98, 0, 0.46] : [-0.15, 0, -0.05]}
            >
              <mesh geometry={SHARED_GEOS.forearm} position={[0, -0.095, 0]} castShadow>
                <meshStandardMaterial
                  map={outfitTexture ?? undefined}
                  color={torsoColor}
                  roughness={0.72}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                />
              </mesh>
              <mesh
                geometry={SHARED_GEOS.hand}
                position={[0, -0.21, 0.01]}
                scale={[0.85, 1.12, 0.7]}
                castShadow
              >
                <meshStandardMaterial color={profile.skinColor} roughness={0.62} />
              </mesh>
            </group>
          </group>

          {/* Right Arm */}
          <group
            ref={rightArmRef}
            position={[0.215, 0.17, 0]}
            rotation={isSeated ? [-0.62, 0, -0.06] : [0.04, 0, -0.09]}
          >
            <mesh geometry={SHARED_GEOS.upperArm} position={[0, -0.1, 0]} castShadow>
              <meshStandardMaterial
                map={outfitTexture ?? undefined}
                color={torsoColor}
                roughness={0.72}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
            <group
              ref={rightForearmRef}
              position={[0, -0.22, 0]}
              rotation={isSeated ? [-0.98, 0, -0.46] : [-0.15, 0, 0.05]}
            >
              <mesh geometry={SHARED_GEOS.forearm} position={[0, -0.095, 0]} castShadow>
                <meshStandardMaterial
                  map={outfitTexture ?? undefined}
                  color={torsoColor}
                  roughness={0.72}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                />
              </mesh>
              <mesh
                geometry={SHARED_GEOS.hand}
                position={[0, -0.21, 0.01]}
                scale={[0.85, 1.12, 0.7]}
                castShadow
              >
                <meshStandardMaterial color={profile.skinColor} roughness={0.62} />
              </mesh>
            </group>
          </group>

          {/* Neck */}
          <mesh geometry={SHARED_GEOS.neck} position={[0, 0.3, 0]} castShadow>
            <meshStandardMaterial color={profile.skinColor} roughness={0.62} />
          </mesh>

          {/* Head, Hair & Facial Features */}
          <group ref={headRef} position={[0, 0.455, 0]}>
            <mesh
              geometry={SHARED_GEOS.head}
              scale={[0.92, 1.07, 0.96]}
              castShadow
            >
              <meshStandardMaterial
                color={profile.skinColor}
                roughness={0.6}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity * 0.25}
              />
            </mesh>

            {/* Eyes (sclera + dark iris) + Eyebrows */}
            {[-0.046, 0.046].map((ex, idx) => (
              <group key={idx} position={[ex, 0.016, 0.124]}>
                <mesh geometry={SHARED_GEOS.eyeSclera} scale={[1.05, 0.85, 0.58]}>
                  <meshStandardMaterial color="#f8fafc" roughness={0.25} />
                </mesh>
                <mesh geometry={SHARED_GEOS.eye} position={[0, 0, 0.006]} scale={[0.64, 0.64, 0.64]}>
                  <meshStandardMaterial color="#1e293b" roughness={0.18} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.eyebrow}
                  position={[0, 0.03, 0.003]}
                  rotation={[0, 0, idx === 0 ? 0.06 : -0.06]}
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.8} />
                </mesh>
              </group>
            ))}

            {/* Subtle warm smile */}
            <mesh
              geometry={SHARED_GEOS.smile}
              position={[0, -0.052, 0.126]}
              rotation={[0.1, 0, Math.PI / 2]}
            >
              <meshStandardMaterial color="#a16254" roughness={0.6} />
            </mesh>

            {/* Optional Glasses */}
            {profile.hasGlasses && (
              <group position={[0, 0.016, 0.142]}>
                <mesh geometry={SHARED_GEOS.glassesRim} position={[-0.046, 0, 0]}>
                  <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.8} />
                </mesh>
                <mesh geometry={SHARED_GEOS.glassesRim} position={[0.046, 0, 0]}>
                  <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.8} />
                </mesh>
              </group>
            )}

            {/* Distinct Hairstyles */}
            {profile.hairStyle === 'short' && (
              <mesh
                geometry={SHARED_GEOS.hairShort}
                position={[0, 0.05, -0.018]}
                castShadow
              >
                <meshStandardMaterial color={profile.hairColor} roughness={0.78} />
              </mesh>
            )}
            {profile.hairStyle === 'parted' && (
              <group>
                <mesh
                  geometry={SHARED_GEOS.hairShort}
                  position={[0, 0.05, -0.018]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.75} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.hairBun}
                  position={[0.03, 0.125, 0.038]}
                  scale={[1.35, 0.52, 0.95]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.75} />
                </mesh>
              </group>
            )}
            {profile.hairStyle === 'bob' && (
              <group>
                <mesh
                  geometry={SHARED_GEOS.hairFull}
                  position={[0, 0.04, -0.032]}
                  scale={[0.98, 1.0, 0.96]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.72} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.hairBobSide}
                  position={[-0.108, -0.04, -0.014]}
                  rotation={[0.08, 0, 0.12]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.72} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.hairBobSide}
                  position={[0.108, -0.04, -0.014]}
                  rotation={[0.08, 0, -0.12]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.72} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.hairBun}
                  position={[0, -0.05, -0.095]}
                  scale={[1.65, 1.95, 0.95]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.72} />
                </mesh>
              </group>
            )}
            {profile.hairStyle === 'ponytail' && (
              <group>
                <mesh
                  geometry={SHARED_GEOS.hairFull}
                  position={[0, 0.042, -0.032]}
                  scale={[0.98, 1.0, 0.96]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.74} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.hairBun}
                  position={[0, -0.01, -0.155]}
                  scale={[0.85, 1.45, 0.85]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.74} />
                </mesh>
              </group>
            )}
            {profile.hairStyle === 'curly' && (
              <group>
                <mesh
                  geometry={SHARED_GEOS.hairFull}
                  position={[0, 0.046, -0.032]}
                  scale={[1.06, 1.06, 1.0]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.85} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.hairBun}
                  position={[-0.108, 0.02, -0.06]}
                  scale={[1.05, 1.3, 1.05]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.85} />
                </mesh>
                <mesh
                  geometry={SHARED_GEOS.hairBun}
                  position={[0.108, 0.02, -0.06]}
                  scale={[1.05, 1.3, 1.05]}
                  castShadow
                >
                  <meshStandardMaterial color={profile.hairColor} roughness={0.85} />
                </mesh>
              </group>
            )}
          </group>
        </group>
        </group>
      </group>

      {/* Distance-Aware Compact Floating Role Tag */}
      <Html
        position={[0, isSeated ? 1.56 : 1.85, 0]}
        center
        zIndexRange={[8, 0]}
      >
        {isWithinLabelRange || hovered || isNearby ? (
          <button
            type="button"
            onClick={() => onSelect(profile)}
            className={`px-2 py-0.5 rounded border text-[10px] font-medium leading-tight whitespace-nowrap shadow-xs transition-colors cursor-pointer select-none ${
              hovered || isNearby
                ? 'bg-slate-900/90 text-cyan-100 border-cyan-400/60'
                : 'bg-slate-900/75 text-slate-200 border-white/15 hover:text-white'
            }`}
          >
            {profile.label}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelect(profile)}
            title={profile.label}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/45 border border-white/10 text-[9px] font-medium text-slate-300/80 leading-none whitespace-nowrap cursor-pointer select-none hover:bg-slate-900/80 hover:text-white transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300/75 shrink-0" />
            <span>{profile.name}</span>
          </button>
        )}
      </Html>
    </group>
  );
}
