import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { createKnitTexture } from '../../scene/textures';
import type { EmployeeProfile } from '../../types/office';

interface EmployeeAvatarProps {
  employee: EmployeeProfile;
  isNearby: boolean;
  isActive: boolean;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  isDraggingRef: React.MutableRefObject<boolean>;
  onSelect: (employee: EmployeeProfile) => void;
}

export function EmployeeAvatar({
  employee,
  isNearby,
  isActive,
  playerPosRef,
  isDraggingRef,
  onSelect,
}: EmployeeAvatarProps) {
  const [hovered, setHovered] = useState(false);
  const [isWithinLabelRange, setIsWithinLabelRange] = useState(true);
  const withinRangeRef = useRef(true);
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const headTargetYawRef = useRef(0);
  const headTargetPitchRef = useRef(0);

  const isSarah = employee.id === 'sarah';
  const jacketColor = isSarah ? '#1e3a8a' : '#e2e8f0';
  const shirtColor = isSarah ? '#f8fafc' : '#ffffff';
  const pantsColor = isSarah ? '#0f172a' : '#1e293b';
  const skinColor = isSarah ? '#eab696' : '#dfa582';
  const hairColor = isSarah ? '#4f2e1d' : '#1b1816';

  const shirtWeaveTexture = useMemo(() => {
    if (isSarah) return null;
    return createKnitTexture('#e2e8f0');
  }, [isSarah]);

  useEffect(() => {
    return () => {
      shirtWeaveTexture?.dispose();
    };
  }, [shirtWeaveTexture]);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.033);
    const t = state.clock.elapsedTime;
    const phase = isSarah ? 0 : 1.85;
    const engaging = isNearby || isActive;

    const dxP = playerPosRef.current.x - employee.position[0];
    const dzP = playerPosRef.current.z - employee.position[2];
    const inLabelRange = Math.hypot(dxP, dzP) <= 8.0;
    if (inLabelRange !== withinRangeRef.current) {
      withinRangeRef.current = inLabelRange;
      setIsWithinLabelRange(inLabelRange);
    }

    if (torsoRef.current) {
      // Smooth idle breathing + gentle natural posture shift
      torsoRef.current.position.y = 1.07 + Math.sin(t * 2.0 + phase) * 0.011;
      torsoRef.current.rotation.z = Math.sin(t * 0.9 + phase) * 0.014;
      torsoRef.current.rotation.x = THREE.MathUtils.damp(
        torsoRef.current.rotation.x,
        engaging ? 0.03 : 0,
        5,
        dt,
      );
    }

    if (
      leftArmRef.current &&
      rightArmRef.current &&
      leftForearmRef.current &&
      rightForearmRef.current
    ) {
      // Natural welcoming & conversational hand gestures when player is nearby or chatting
      const targetLeftArmX = engaging
        ? -0.22 + Math.sin(t * 2.1 + phase) * 0.07
        : Math.sin(t * 1.4 + phase) * 0.035;
      const targetRightArmX = engaging
        ? -0.34 + Math.cos(t * 2.4 + phase) * 0.1
        : -Math.sin(t * 1.4 + phase) * 0.035;
      const targetLeftForearmX = engaging ? -0.58 + Math.sin(t * 2.8 + phase) * 0.14 : -0.18;
      const targetRightForearmX = engaging ? -0.78 + Math.cos(t * 2.6 + phase) * 0.16 : -0.18;

      leftArmRef.current.rotation.x = THREE.MathUtils.damp(
        leftArmRef.current.rotation.x,
        targetLeftArmX,
        6,
        dt,
      );
      rightArmRef.current.rotation.x = THREE.MathUtils.damp(
        rightArmRef.current.rotation.x,
        targetRightArmX,
        6,
        dt,
      );
      leftForearmRef.current.rotation.x = THREE.MathUtils.damp(
        leftForearmRef.current.rotation.x,
        targetLeftForearmX,
        6,
        dt,
      );
      rightForearmRef.current.rotation.x = THREE.MathUtils.damp(
        rightForearmRef.current.rotation.x,
        targetRightForearmX,
        6,
        dt,
      );
    }

    // Gentle head idle movement + smooth turn toward intern when nearby
    let targetHeadYaw = Math.sin(t * 0.7 + phase) * 0.08;
    let targetHeadPitch = Math.sin(t * 1.1 + phase) * 0.03;

    if (isNearby || isActive) {
      const dx = playerPosRef.current.x - employee.position[0];
      const dz = playerPosRef.current.z - employee.position[2];
      const worldAngle = Math.atan2(dx, dz);
      let relAngle = worldAngle - employee.rotationY;
      while (relAngle > Math.PI) relAngle -= Math.PI * 2;
      while (relAngle < -Math.PI) relAngle += Math.PI * 2;
      targetHeadYaw = THREE.MathUtils.clamp(relAngle, -0.68, 0.68);
      targetHeadPitch = 0.02;
    }

    headTargetYawRef.current = THREE.MathUtils.damp(
      headTargetYawRef.current,
      targetHeadYaw,
      5,
      dt,
    );
    headTargetPitchRef.current = THREE.MathUtils.damp(
      headTargetPitchRef.current,
      targetHeadPitch,
      4,
      dt,
    );

    if (headRef.current) {
      headRef.current.rotation.y = headTargetYawRef.current;
      headRef.current.rotation.x = headTargetPitchRef.current;
    }

    if (ringRef.current) {
      const targetScale = hovered || isActive ? 1.12 : isNearby ? 1.02 : 0.9;
      const nextScale = THREE.MathUtils.damp(ringRef.current.scale.x, targetScale, 8, dt);
      ringRef.current.scale.set(nextScale, nextScale, 1);
    }
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (isDraggingRef.current) return;
    onSelect(employee);
  };

  const highlightEmissive = hovered || isActive ? employee.accentHex : '#000000';
  const highlightIntensity = hovered || isActive ? 0.24 : 0;

  return (
    <group
      ref={rootRef}
      position={employee.position}
      rotation={[0, employee.rotationY, 0]}
    >
      {/* Subtle floor interaction ring */}
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
      >
        <ringGeometry args={[0.4, 0.49, 36]} />
        <meshBasicMaterial
          color={employee.accentHex}
          transparent
          opacity={hovered || isActive ? 0.78 : isNearby ? 0.45 : 0.18}
          depthWrite={false}
        />
      </mesh>

      {/* Clickable Stylized Humanoid Avatar */}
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
        {/* Invisible hit cylinder for effortless clicking */}
        <mesh position={[0, 0.9, 0]} visible={false}>
          <cylinderGeometry args={[0.38, 0.38, 1.8, 12]} />
          <meshBasicMaterial />
        </mesh>

        <group>
          {/* Sculpted Shoes & Tapered Trouser Legs (grounded flush at y = 0) */}
          {[-0.095, 0.095].map((xPos, idx) => (
            <group key={idx} position={[xPos, 0, 0]}>
              {/* Shoe sole */}
              <mesh position={[0, 0.018, 0.035]} scale={[0.92, 0.4, 1.6]} castShadow>
                <sphereGeometry args={[0.058, 12, 10]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
              </mesh>
              {/* Shoe upper */}
              <mesh position={[0, 0.045, 0.03]} scale={[0.88, 0.65, 1.55]} castShadow>
                <sphereGeometry args={[0.056, 14, 12]} />
                <meshStandardMaterial color="#0f172a" roughness={0.42} metalness={0.08} />
              </mesh>
              {/* Tapered trouser leg */}
              <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.078, 0.058, 0.76, 16]} />
                <meshStandardMaterial
                  color={pantsColor}
                  roughness={0.82}
                  emissive={highlightEmissive}
                  emissiveIntensity={highlightIntensity * 0.35}
                />
              </mesh>
            </group>
          ))}

          {/* Sculpted Hip / Waist Bridge + Leather Belt Detail */}
          <mesh position={[0, 0.84, 0]} scale={[1.15, 0.65, 0.78]} castShadow>
            <sphereGeometry args={[0.155, 18, 14]} />
            <meshStandardMaterial color={pantsColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.865, 0]} scale={[1.18, 0.14, 0.78]} castShadow>
            <cylinderGeometry args={[0.158, 0.158, 0.25, 18]} />
            <meshStandardMaterial color="#271911" roughness={0.5} />
          </mesh>

          {/* Upper Torso + Arms + Head Group */}
          <group ref={torsoRef} position={[0, 1.07, 0]}>
            {/* Tailored blue blazer (Sarah) or crisp grey/white button-down shirt (David) */}
            <mesh scale={[1.22, 1.0, 0.72]} castShadow receiveShadow>
              <cylinderGeometry args={[0.175, 0.145, 0.5, 22]} />
              <meshStandardMaterial
                map={shirtWeaveTexture ?? undefined}
                color={isSarah ? jacketColor : '#ffffff'}
                roughness={0.68}
                emissive={highlightEmissive}
                emissiveIntensity={highlightIntensity}
              />
            </mesh>

            {/* Sculpted shoulder caps */}
            <mesh position={[0, 0.21, 0]} scale={[1.38, 0.5, 0.72]} castShadow>
              <sphereGeometry args={[0.165, 18, 14]} />
              <meshStandardMaterial
                map={shirtWeaveTexture ?? undefined}
                color={isSarah ? jacketColor : '#ffffff'}
                roughness={0.68}
                emissive={highlightEmissive}
                emissiveIntensity={highlightIntensity}
              />
            </mesh>

          {/* Inner collared shirt / blouse V-front */}
          <mesh position={[0, 0.07, 0.085]} scale={[0.72, 1.0, 0.35]} castShadow>
            <cylinderGeometry args={[0.095, 0.065, 0.36, 16]} />
            <meshStandardMaterial color={shirtColor} roughness={0.58} />
          </mesh>

          {/* Tailored blazer lapels (Sarah) */}
          {isSarah &&
            [-0.068, 0.068].map((lx, idx) => (
              <mesh
                key={idx}
                position={[lx, 0.12, 0.115]}
                rotation={[0.08, 0, idx === 0 ? -0.18 : 0.18]}
                castShadow
              >
                <capsuleGeometry args={[0.018, 0.2, 6, 8]} />
                <meshStandardMaterial
                  color={jacketColor}
                  roughness={0.62}
                  emissive={highlightEmissive}
                  emissiveIntensity={highlightIntensity}
                />
              </mesh>
            ))}

          {/* Natural Left & Right Arms (Upper Arm + Forearm + Hand) */}
          <group ref={leftArmRef} position={[-0.225, 0.18, 0]} rotation={[0.06, 0, 0.1]}>
            <mesh position={[0, -0.11, 0]} castShadow>
              <capsuleGeometry args={[0.048, 0.2, 8, 12]} />
              <meshStandardMaterial
                map={shirtWeaveTexture ?? undefined}
                color={isSarah ? jacketColor : '#ffffff'}
                roughness={0.68}
                emissive={highlightEmissive}
                emissiveIntensity={highlightIntensity}
              />
            </mesh>
            <group ref={leftForearmRef} position={[0, -0.23, 0]} rotation={[-0.18, 0, -0.06]}>
              <mesh position={[0, -0.1, 0]} castShadow>
                <capsuleGeometry args={[0.041, 0.18, 8, 12]} />
                <meshStandardMaterial
                  map={shirtWeaveTexture ?? undefined}
                  color={isSarah ? jacketColor : '#ffffff'}
                  roughness={0.68}
                  emissive={highlightEmissive}
                  emissiveIntensity={highlightIntensity}
                />
              </mesh>
              <mesh position={[0, -0.225, 0.01]} scale={[0.85, 1.15, 0.7]} castShadow>
                <sphereGeometry args={[0.042, 12, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.62} />
              </mesh>
            </group>
          </group>

          <group ref={rightArmRef} position={[0.225, 0.18, 0]} rotation={[0.06, 0, -0.1]}>
            <mesh position={[0, -0.11, 0]} castShadow>
              <capsuleGeometry args={[0.048, 0.2, 8, 12]} />
              <meshStandardMaterial
                map={shirtWeaveTexture ?? undefined}
                color={isSarah ? jacketColor : '#ffffff'}
                roughness={0.68}
                emissive={highlightEmissive}
                emissiveIntensity={highlightIntensity}
              />
            </mesh>
            <group ref={rightForearmRef} position={[0, -0.23, 0]} rotation={[-0.18, 0, 0.06]}>
              <mesh position={[0, -0.1, 0]} castShadow>
                <capsuleGeometry args={[0.041, 0.18, 8, 12]} />
                <meshStandardMaterial
                  map={shirtWeaveTexture ?? undefined}
                  color={isSarah ? jacketColor : '#ffffff'}
                  roughness={0.68}
                  emissive={highlightEmissive}
                  emissiveIntensity={highlightIntensity}
                />
              </mesh>
              <mesh position={[0, -0.225, 0.01]} scale={[0.85, 1.15, 0.7]} castShadow>
                <sphereGeometry args={[0.042, 12, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.62} />
              </mesh>
            </group>
          </group>

          {/* Smooth Neck */}
          <mesh position={[0, 0.31, 0]} castShadow>
            <cylinderGeometry args={[0.052, 0.06, 0.11, 14]} />
            <meshStandardMaterial color={skinColor} roughness={0.6} />
          </mesh>

          {/* Sculpted Head, Hair & Expressive Facial Details */}
          <group ref={headRef} position={[0, 0.47, 0]}>
            {/* Oval sculpted cranium & jawline */}
            <mesh scale={[0.92, 1.08, 0.96]} castShadow>
              <sphereGeometry args={[0.148, 24, 20]} />
              <meshStandardMaterial
                color={skinColor}
                roughness={0.58}
                emissive={highlightEmissive}
                emissiveIntensity={highlightIntensity * 0.25}
              />
            </mesh>

            {/* Subtle sculpted nose */}
            <mesh position={[0, -0.01, 0.14]} rotation={[-0.15, 0, 0]}>
              <capsuleGeometry args={[0.013, 0.025, 6, 8]} />
              <meshStandardMaterial color={skinColor} roughness={0.6} />
            </mesh>

            {/* Ears */}
            {[-0.132, 0.132].map((ex, idx) => (
              <mesh key={idx} position={[ex, -0.005, -0.01]} scale={[0.5, 1.1, 0.7]}>
                <sphereGeometry args={[0.026, 10, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.62} />
              </mesh>
            ))}

            {/* Styled Hair */}
            {isSarah ? (
              <group>
                {/* Crown volume */}
                <mesh position={[0, 0.04, -0.02]} scale={[0.98, 1.02, 1.02]} castShadow>
                  <sphereGeometry args={[0.154, 22, 18]} />
                  <meshStandardMaterial color={hairColor} roughness={0.72} />
                </mesh>
                {/* Layered shoulder-length bob sides */}
                <mesh position={[-0.115, -0.04, -0.01]} rotation={[0.08, 0, 0.12]} castShadow>
                  <capsuleGeometry args={[0.048, 0.17, 8, 12]} />
                  <meshStandardMaterial color={hairColor} roughness={0.72} />
                </mesh>
                <mesh position={[0.115, -0.04, -0.01]} rotation={[0.08, 0, -0.12]} castShadow>
                  <capsuleGeometry args={[0.048, 0.17, 8, 12]} />
                  <meshStandardMaterial color={hairColor} roughness={0.72} />
                </mesh>
                {/* Back hair fullness */}
                <mesh position={[0, -0.05, -0.09]} scale={[1.05, 1.25, 0.6]} castShadow>
                  <sphereGeometry args={[0.125, 16, 14]} />
                  <meshStandardMaterial color={hairColor} roughness={0.72} />
                </mesh>
              </group>
            ) : (
              <group>
                {/* Sculpted short hair cap + side tapers */}
                <mesh position={[0, 0.052, -0.018]} scale={[0.96, 0.95, 1.0]} castShadow>
                  <sphereGeometry args={[0.153, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                  <meshStandardMaterial color={hairColor} roughness={0.78} />
                </mesh>
                <mesh position={[0, 0.12, 0.045]} rotation={[0.25, 0, 0]} scale={[1.15, 0.45, 0.8]} castShadow>
                  <sphereGeometry args={[0.095, 14, 10]} />
                  <meshStandardMaterial color={hairColor} roughness={0.78} />
                </mesh>
              </group>
            )}

            {/* Eyes (sclera + dark iris) + Eyebrows */}
            {[-0.048, 0.048].map((ex, idx) => (
              <group key={idx} position={[ex, 0.018, 0.128]}>
                <mesh scale={[1.1, 0.9, 0.6]}>
                  <sphereGeometry args={[0.018, 10, 10]} />
                  <meshStandardMaterial color="#f8fafc" roughness={0.25} />
                </mesh>
                <mesh position={[0, 0, 0.008]}>
                  <sphereGeometry args={[0.01, 10, 10]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.18} />
                </mesh>
                {/* Eyebrow */}
                <mesh position={[0, 0.032, 0.004]} rotation={[0, 0, idx === 0 ? 0.06 : -0.06]}>
                  <capsuleGeometry args={[0.004, 0.024, 4, 6]} />
                  <meshStandardMaterial color={hairColor} roughness={0.8} />
                </mesh>
              </group>
            ))}

            {/* Subtle warm smile */}
            <mesh position={[0, -0.056, 0.132]} rotation={[0.1, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.004, 0.03, 4, 6]} />
              <meshStandardMaterial color="#a16254" roughness={0.6} />
            </mesh>

            {/* David's slim titanium eyeglasses */}
            {!isSarah && (
              <group position={[0, 0.018, 0.146]}>
                <mesh position={[-0.048, 0, 0]}>
                  <torusGeometry args={[0.028, 0.004, 8, 20]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.85} />
                </mesh>
                <mesh position={[0.048, 0, 0]}>
                  <torusGeometry args={[0.028, 0.004, 8, 20]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.85} />
                </mesh>
                <mesh position={[0, 0.003, 0]}>
                  <boxGeometry args={[0.04, 0.005, 0.005]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.85} />
                </mesh>
              </group>
            )}
          </group>
        </group>
        </group>
      </group>

      {/* Compact Distance-Aware Floating Name Tag + Nearby "Click to Talk" Prompt */}
      <Html
        position={[0, 1.88, 0]}
        center
        zIndexRange={[10, 0]}
      >
        <div className="flex flex-col items-center gap-1 select-none pointer-events-auto">
          {isWithinLabelRange || hovered || isActive || isNearby ? (
            <button
              type="button"
              onClick={() => onSelect(employee)}
              className={`px-2 py-0.5 rounded border text-[10px] font-medium leading-tight whitespace-nowrap shadow-sm transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-700'
                  : hovered
                    ? 'bg-white text-slate-900 border-blue-500'
                    : 'bg-white/95 text-slate-800 border-slate-200 hover:border-slate-400'
              }`}
            >
              {employee.label}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(employee)}
              title={employee.label}
              className="flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200/75 bg-white/80 text-[10px] font-medium text-slate-700 leading-tight whitespace-nowrap shadow-xs cursor-pointer hover:bg-white"
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: employee.accentHex }}
              />
              <span>{employee.name}</span>
            </button>
          )}

          {(isNearby || hovered) && !isActive && (
            <button
              type="button"
              onClick={() => onSelect(employee)}
              className="px-2 py-0.5 rounded text-[10px] font-semibold leading-tight text-white shadow-sm whitespace-nowrap cursor-pointer transition-transform hover:scale-105"
              style={{ backgroundColor: employee.accentHex }}
            >
              Click to Talk
            </button>
          )}
        </div>
      </Html>
    </group>
  );
}
