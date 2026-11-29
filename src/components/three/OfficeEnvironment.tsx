import { Text } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  createAcousticFabricTexture,
  createBrushedMetalTexture,
  createBuildingFacadeTexture,
  createConcreteWallTextures,
  createConferenceRugTexture,
  createMonitorTexture,
  createOakFloorTextures,
  createPresentationSlideTexture,
  createRugTexture,
  createSkyBackdropTexture,
  createWallArtTexture,
  createWhiteboardTexture,
} from '../../scene/textures';
import { isSoftwareGl } from '../../scene/webglCapabilities';
import type { BackgroundNpcProfile } from '../../types/office';
import { BackgroundNpcAvatar } from './BackgroundNpcAvatar';

const DESK_HEIGHT = 0.774;

function createCoiledCableGeometry(): THREE.TubeGeometry {
  const points: THREE.Vector3[] = [];
  // Lead from left earcup resting on desk toward back of desk
  points.push(new THREE.Vector3(0, 0.008, 0.01));
  points.push(new THREE.Vector3(-0.025, 0.006, -0.02));
  // Tight resting spiral / coil on desktop plane
  const coils = 5;
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 2 * coils;
    const z = -0.04 - t * 0.16;
    const x = -0.03 + Math.sin(angle) * 0.014;
    const y = 0.007 + (Math.cos(angle) * 0.5 + 0.5) * 0.005;
    points.push(new THREE.Vector3(x, y, z));
  }
  points.push(new THREE.Vector3(-0.02, 0.006, -0.25));
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, 64, 0.0042, 6, false);
}

function PottedPlant({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const stems = [
    { rotZ: 0.18, rotY: 0.2, h: 0.56 },
    { rotZ: -0.22, rotY: 1.9, h: 0.68 },
    { rotZ: 0.16, rotY: 3.7, h: 0.62 },
    { rotZ: -0.14, rotY: 5.1, h: 0.52 },
  ];

  const leafCluster = [
    { y: 0.62, ry: 0.0, rx: 0.55, s: 0.16, c: '#2d6a4f' },
    { y: 0.68, ry: 1.1, rx: 0.62, s: 0.18, c: '#3a7d5c' },
    { y: 0.74, ry: 2.2, rx: 0.5, s: 0.17, c: '#2d6a4f' },
    { y: 0.8, ry: 3.3, rx: 0.58, s: 0.19, c: '#40916c' },
    { y: 0.86, ry: 4.4, rx: 0.48, s: 0.16, c: '#2d6a4f' },
    { y: 0.92, ry: 5.4, rx: 0.54, s: 0.17, c: '#3a7d5c' },
    { y: 1.0, ry: 0.6, rx: 0.42, s: 0.15, c: '#40916c' },
    { y: 1.06, ry: 2.5, rx: 0.38, s: 0.15, c: '#52b788' },
    { y: 1.12, ry: 4.1, rx: 0.34, s: 0.14, c: '#40916c' },
    { y: 1.18, ry: 1.4, rx: 0.28, s: 0.13, c: '#52b788' },
  ];

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.19, 0.5, 24]} />
        <meshStandardMaterial color="#f5f5f4" roughness={0.42} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.49, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.26, 0.022, 12, 28]} />
        <meshStandardMaterial color="#e7e5e4" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.47, 0]} receiveShadow>
        <cylinderGeometry args={[0.24, 0.24, 0.03, 20]} />
        <meshStandardMaterial color="#3b2b20" roughness={0.95} />
      </mesh>

      {stems.map((st, idx) => (
        <group key={idx} position={[0, 0.46, 0]} rotation={[0, st.rotY, st.rotZ]}>
          <mesh position={[0, st.h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.026, st.h, 8]} />
            <meshStandardMaterial color="#5c4033" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {leafCluster.map((leaf, idx) => (
        <group key={idx} position={[0, leaf.y, 0]} rotation={[0, leaf.ry, 0]}>
          <mesh
            position={[0, 0.04, 0.15]}
            rotation={[leaf.rx, 0, 0]}
            scale={[1.15, 0.14, 1.85]}
            castShadow
          >
            <sphereGeometry args={[leaf.s, 12, 10]} />
            <meshStandardMaterial color={leaf.c} roughness={0.48} metalness={0.02} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ErgonomicChair({
  position,
  rotationY = 0,
  fabricColor = '#1e293b',
  metalTexture,
}: {
  position: [number, number, number];
  rotationY?: number;
  fabricColor?: string;
  metalTexture: THREE.Texture;
}) {
  const spokeAngles = [0, 1.256, 2.513, 3.769, 5.026];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {spokeAngles.map((angle, idx) => (
        <group key={idx} rotation={[0, angle, 0]}>
          <mesh position={[0.14, 0.065, 0]} rotation={[0, 0, -0.08]} castShadow>
            <capsuleGeometry args={[0.018, 0.24, 6, 10]} />
            <meshStandardMaterial
              map={metalTexture}
              color="#cbd5e1"
              roughness={0.26}
              metalness={0.88}
            />
          </mesh>
          <mesh position={[0.27, 0.026, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.028, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.03, 0.36, 14]} />
        <meshStandardMaterial color="#334155" roughness={0.25} metalness={0.85} />
      </mesh>

      <mesh position={[0, 0.45, 0.02]} scale={[1.05, 0.32, 1.0]} castShadow receiveShadow>
        <sphereGeometry args={[0.24, 18, 12]} />
        <meshStandardMaterial color={fabricColor} roughness={0.44} metalness={0.08} envMapIntensity={0.88} />
      </mesh>

      <mesh position={[0, 0.66, -0.21]} rotation={[-0.14, 0, 0]} castShadow>
        <capsuleGeometry args={[0.024, 0.36, 6, 10]} />
        <meshStandardMaterial
          map={metalTexture}
          color="#94a3b8"
          roughness={0.22}
          metalness={0.9}
          envMapIntensity={1.3}
        />
      </mesh>

      <group position={[0, 0.82, -0.22]} rotation={[-0.1, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.5, 0.032]} />
          <meshStandardMaterial color={fabricColor} roughness={0.44} metalness={0.08} envMapIntensity={0.88} />
        </mesh>
        <mesh position={[0, -0.1, 0.02]} castShadow>
          <boxGeometry args={[0.4, 0.06, 0.02]} />
          <meshStandardMaterial color="#0f172a" roughness={0.42} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.33, 0.02]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.26, 0.12, 0.04]} />
          <meshStandardMaterial color={fabricColor} roughness={0.42} metalness={0.08} envMapIntensity={0.88} />
        </mesh>
      </group>

      {[-0.25, 0.25].map((xOffset, idx) => (
        <group key={idx} position={[xOffset, 0.56, 0]}>
          <mesh position={[0, -0.05, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.018, 0.15, 10]} />
            <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.03, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.022, 0.2, 6, 10]} />
            <meshStandardMaterial color="#0f172a" roughness={0.62} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DesktopMonitor({
  position,
  rotationY = 0,
  screenTexture,
  metalTexture,
  width = 0.62,
  height = 0.38,
}: {
  position: [number, number, number];
  rotationY?: number;
  screenTexture: THREE.Texture;
  metalTexture: THREE.Texture;
  width?: number;
  height?: number;
}) {
  const bezelPad = 0.026;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Grounded aluminum base flush on desk top */}
      <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.22, 0.016, 0.15]} />
        <meshStandardMaterial
          map={metalTexture}
          color="#cbd5e1"
          roughness={0.25}
          metalness={0.88}
        />
      </mesh>
      {/* Stand column */}
      <mesh position={[0, 0.125, -0.042]} castShadow>
        <boxGeometry args={[0.042, 0.23, 0.028]} />
        <meshStandardMaterial
          map={metalTexture}
          color="#94a3b8"
          roughness={0.28}
          metalness={0.88}
        />
      </mesh>
      {/* Rear VESA hinge */}
      <mesh position={[0, 0.24, -0.02]} castShadow>
        <boxGeometry args={[0.085, 0.07, 0.032]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Proportional monitor bezel & glowing LCD face */}
      <group position={[0, 0.275, 0.006]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width, height, 0.022]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.012]}>
          <planeGeometry args={[width - bezelPad, height - bezelPad]} />
          <meshStandardMaterial
            map={screenTexture}
            emissiveMap={screenTexture}
            emissive="#ffffff"
            emissiveIntensity={0.72}
            roughness={0.14}
            metalness={0.12}
            envMapIntensity={1.15}
          />
        </mesh>
      </group>
    </group>
  );
}

function StudioHeadphones({
  position,
  rotationY = 0.3,
  cableGeometry,
}: {
  position: [number, number, number];
  rotationY?: number;
  cableGeometry: THREE.TubeGeometry;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Headband lying naturally flat on desk surface */}
      <mesh position={[0, 0.028, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.082, 0.011, 8, 20, Math.PI]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.4} />
      </mesh>
      {/* Left & Right Earcups resting on desktop */}
      {[-0.074, 0.074].map((ex, idx) => (
        <group key={idx} position={[ex, 0.032, -0.008]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.038, 0.038, 0.024, 14]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.55} />
          </mesh>
          <mesh position={[0, idx === 0 ? 0.014 : -0.014, 0]}>
            <cylinderGeometry args={[0.036, 0.036, 0.014, 14]} />
            <meshStandardMaterial color="#334155" roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* Coiled black audio cable resting along desktop */}
      <mesh geometry={cableGeometry} position={[-0.074, 0, -0.01]} castShadow>
        <meshStandardMaterial color="#090d16" roughness={0.65} metalness={0.15} />
      </mesh>
    </group>
  );
}

interface DeskBayProps {
  position: [number, number, number];
  rotationY?: number;
  primaryScreen: THREE.Texture;
  secondaryScreen: THREE.Texture;
  deskColor?: string;
  chairFabricColor?: string;
  mugColor?: string;
  showTower?: boolean;
  metalTexture: THREE.Texture;
  cableGeometry: THREE.TubeGeometry;
  seatedNpc?: {
    profile: BackgroundNpcProfile;
    index: number;
    isNearby?: boolean;
    playerPosRef: React.MutableRefObject<THREE.Vector3>;
    npcPositionsRef: React.MutableRefObject<Record<string, { x: number; z: number }>>;
    isDraggingRef: React.MutableRefObject<boolean>;
    onSelect: (profile: BackgroundNpcProfile) => void;
  };
}

function WorkstationBay({
  position,
  rotationY = 0,
  primaryScreen,
  secondaryScreen,
  deskColor = '#c89e72',
  chairFabricColor = '#1e293b',
  mugColor = '#1d4ed8',
  showTower = false,
  metalTexture,
  cableGeometry,
  seatedNpc,
}: DeskBayProps) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Warm solid oak desktop (top surface at y = DESK_HEIGHT = 0.774) */}
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.16, 0.048, 0.92]} />
        <meshStandardMaterial color={deskColor} roughness={0.44} metalness={0.04} />
      </mesh>

      {/* Matte black industrial steel desk legs & frame */}
      {[
        [-0.98, 0.365, -0.37],
        [0.98, 0.365, -0.37],
        [-0.98, 0.365, 0.37],
        [0.98, 0.365, 0.37],
      ].map(([lx, ly, lz], idx) => (
        <mesh key={idx} position={[lx, ly, lz]} castShadow receiveShadow>
          <boxGeometry args={[0.048, 0.73, 0.048]} />
          <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.78} />
        </mesh>
      ))}
      <mesh position={[0, 0.67, -0.35]} castShadow>
        <boxGeometry args={[1.94, 0.036, 0.036]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.78} />
      </mesh>

      {/* Extended dark felt desk mat */}
      <mesh position={[0.04, DESK_HEIGHT + 0.003, 0.22]} receiveShadow>
        <boxGeometry args={[0.88, 0.006, 0.34]} />
        <meshStandardMaterial color="#1e293b" roughness={0.92} />
      </mesh>

      {/* Grounded Dual Monitors on every desk */}
      <DesktopMonitor
        position={[-0.24, DESK_HEIGHT, -0.2]}
        rotationY={0.14}
        screenTexture={primaryScreen}
        metalTexture={metalTexture}
        width={0.62}
        height={0.38}
      />
      <DesktopMonitor
        position={[0.38, DESK_HEIGHT, -0.18]}
        rotationY={-0.18}
        screenTexture={secondaryScreen}
        metalTexture={metalTexture}
        width={0.56}
        height={0.36}
      />

      {/* Low-profile mechanical keyboard flat on desk mat */}
      <group position={[0, DESK_HEIGHT + 0.011, 0.24]}>
        <mesh castShadow>
          <boxGeometry args={[0.36, 0.014, 0.13]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0.009, 0]} castShadow>
          <boxGeometry args={[0.34, 0.008, 0.11]} />
          <meshStandardMaterial color="#0f172a" roughness={0.55} />
        </mesh>
      </group>

      {/* Sculpted wireless mouse flat on desk mat */}
      <mesh position={[0.28, DESK_HEIGHT + 0.014, 0.24]} scale={[0.8, 0.55, 1.3]} castShadow>
        <sphereGeometry args={[0.04, 14, 10]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.25} />
      </mesh>

      {/* Over-ear studio headphones resting on desktop with coiled black cable */}
      <StudioHeadphones
        position={[-0.64, DESK_HEIGHT, 0.22]}
        rotationY={0.28}
        cableGeometry={cableGeometry}
      />

      {/* Ceramic coffee mug */}
      <group position={[0.64, DESK_HEIGHT, 0.2]}>
        <mesh position={[0, 0.048, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.036, 0.096, 16]} />
          <meshStandardMaterial color={mugColor} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.088, 0]}>
          <cylinderGeometry args={[0.037, 0.037, 0.008, 14]} />
          <meshStandardMaterial color="#2c1810" roughness={0.22} />
        </mesh>
      </group>

      {/* Architectural task desk lamp */}
      <group position={[0.88, DESK_HEIGHT, -0.22]}>
        <mesh position={[0, 0.015, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.085, 0.03, 18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0.21, 0]} rotation={[0.16, 0, 0.12]} castShadow>
          <cylinderGeometry args={[0.01, 0.012, 0.4, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.25} metalness={0.85} />
        </mesh>
        <mesh position={[-0.07, 0.39, 0.06]} rotation={[0.45, 0, 0.25]} castShadow>
          <coneGeometry args={[0.075, 0.12, 16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.7} />
        </mesh>
        <mesh position={[-0.08, 0.35, 0.08]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Workstation tower */}
      {showTower && (
        <group position={[-0.82, 0.25, 0.04]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.5, 0.48]} />
            <meshStandardMaterial color="#0f172a" roughness={0.38} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0.12, 0.245]}>
            <boxGeometry args={[0.16, 0.016, 0.01]} />
            <meshStandardMaterial color="#14b8a6" emissive="#14b8a6" emissiveIntensity={1.5} />
          </mesh>
        </group>
      )}

      {/* Ergonomic chair facing monitor */}
      <ErgonomicChair
        position={[0, 0, 0.62]}
        rotationY={Math.PI}
        fabricColor={chairFabricColor}
        metalTexture={metalTexture}
      />

      {/* Seated NPC inside unified workstation group */}
      {seatedNpc && (
        <BackgroundNpcAvatar
          profile={seatedNpc.profile}
          index={seatedNpc.index}
          isNearby={seatedNpc.isNearby}
          playerPosRef={seatedNpc.playerPosRef}
          npcPositionsRef={seatedNpc.npcPositionsRef}
          isDraggingRef={seatedNpc.isDraggingRef}
          onSelect={seatedNpc.onSelect}
          localPosition={[0, 0, 0.62]}
          localRotationY={Math.PI}
        />
      )}
    </group>
  );
}

function BackToBackDeskPod({
  position,
  acousticTexture,
  northDesk,
  southDesk,
}: {
  position: [number, number, number];
  acousticTexture: THREE.Texture;
  northDesk: Omit<DeskBayProps, 'position' | 'rotationY'>;
  southDesk: Omit<DeskBayProps, 'position' | 'rotationY'>;
}) {
  return (
    <group position={position}>
      {/* Central Fabric Acoustic Privacy Divider Panel between back-to-back desks */}
      <group position={[0, DESK_HEIGHT + 0.19, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.14, 0.38, 0.036]} />
          <meshStandardMaterial map={acousticTexture} roughness={0.9} metalness={0.04} />
        </mesh>
        {/* Anodized steel trim frame around acoustic panel */}
        <mesh position={[0, 0.195, 0]}>
          <boxGeometry args={[2.16, 0.022, 0.044]} />
          <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.8} />
        </mesh>
        {[-1.07, 1.07].map((fx, idx) => (
          <mesh key={idx} position={[fx, 0, 0]}>
            <boxGeometry args={[0.024, 0.4, 0.044]} />
            <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.8} />
          </mesh>
        ))}
      </group>

      {/* North-facing desk (-Z) */}
      <WorkstationBay position={[0, 0, -0.48]} rotationY={Math.PI} {...northDesk} />

      {/* South-facing desk (+Z) */}
      <WorkstationBay position={[0, 0, 0.48]} rotationY={0} {...southDesk} />
    </group>
  );
}

function FactoryWindowWall({
  position,
  rotationY = 0,
  width,
  height = 3.65,
  cols = 4,
  rows = 3,
  metalTexture,
}: {
  position: [number, number, number];
  rotationY?: number;
  width: number;
  height?: number;
  cols?: number;
  rows?: number;
  metalTexture: THREE.Texture;
}) {
  const sillH = 0.24;
  const headerH = 0.26;
  const glassH = height - sillH - headerH;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Low industrial steel sill & header beam */}
      <mesh position={[0, sillH / 2, 0]} receiveShadow>
        <boxGeometry args={[width, sillH, 0.22]} />
        <meshStandardMaterial color="#181f29" roughness={0.42} metalness={0.68} />
      </mesh>
      <mesh position={[0, height - headerH / 2, 0]}>
        <boxGeometry args={[width, headerH, 0.22]} />
        <meshStandardMaterial color="#181f29" roughness={0.42} metalness={0.68} />
      </mesh>

      {/* Glass pane */}
      <mesh position={[0, sillH + glassH / 2, 0]}>
        <planeGeometry args={[width - 0.12, glassH]} />
        <meshPhysicalMaterial
          color="#e0f2fe"
          transparent
          opacity={isSoftwareGl ? 0.16 : 0.22}
          roughness={0.05}
          metalness={0.12}
          envMapIntensity={1.25}
          depthWrite={false}
        />
      </mesh>

      {/* Vertical steel mullions */}
      {Array.from({ length: cols + 1 }, (_, i) => {
        const mx = -width / 2 + (i * width) / cols;
        const isEdge = i === 0 || i === cols;
        return (
          <mesh key={`v-${i}`} position={[mx, height / 2, 0]} castShadow>
            <boxGeometry args={[isEdge ? 0.11 : 0.065, height, 0.16]} />
            <meshStandardMaterial
              map={metalTexture}
              color="#1e293b"
              roughness={0.32}
              metalness={0.82}
            />
          </mesh>
        );
      })}

      {/* Horizontal steel factory muntins */}
      {Array.from({ length: rows - 1 }, (_, i) => {
        const my = sillH + ((i + 1) * glassH) / rows;
        return (
          <mesh key={`h-${i}`} position={[0, my, 0]} castShadow>
            <boxGeometry args={[width, 0.05, 0.12]} />
            <meshStandardMaterial
              map={metalTexture}
              color="#1e293b"
              roughness={0.32}
              metalness={0.82}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function Bookshelf({
  position,
  rotationY = 0,
  metalTexture,
}: {
  position: [number, number, number];
  rotationY?: number;
  metalTexture: THREE.Texture;
}) {
  const shelfHeights = [0.18, 0.76, 1.34, 1.92];
  const bookColors = ['#1e3a8a', '#0f766e', '#b45309', '#334155', '#991b1b', '#475569'];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-0.82, 0.82].map((xPos, idx) =>
        [-0.18, 0.18].map((zPos, jdx) => (
          <mesh key={`${idx}-${jdx}`} position={[xPos, 1.08, zPos]} castShadow>
            <boxGeometry args={[0.036, 2.16, 0.036]} />
            <meshStandardMaterial
              map={metalTexture}
              color="#334155"
              roughness={0.3}
              metalness={0.82}
            />
          </mesh>
        )),
      )}

      {shelfHeights.map((y, sIdx) => (
        <group key={sIdx} position={[0, y, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.68, 0.036, 0.4]} />
            <meshStandardMaterial color="#c8a27a" roughness={0.48} />
          </mesh>

          {sIdx > 0 && sIdx < 3 && (
            <group position={[-0.56, 0.14, 0]}>
              {Array.from({ length: 8 }, (_, bIdx) => (
                <mesh
                  key={bIdx}
                  position={[bIdx * 0.068 + (bIdx > 4 ? 0.14 : 0), 0, 0]}
                  rotation={[0, 0, bIdx === 4 ? -0.15 : 0]}
                  castShadow
                >
                  <boxGeometry args={[0.048, 0.22 + ((bIdx + sIdx) % 3) * 0.03, 0.24]} />
                  <meshStandardMaterial
                    color={bookColors[(bIdx + sIdx) % bookColors.length]}
                    roughness={0.68}
                  />
                </mesh>
              ))}
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

function LaptopProp({
  position,
  rotationY = 0,
  screenTexture,
  metalTexture,
}: {
  position: [number, number, number];
  rotationY?: number;
  screenTexture: THREE.Texture;
  metalTexture: THREE.Texture;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Slim machined aluminum unibody base flush on tabletop */}
      <mesh position={[0, 0.0055, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.31, 0.011, 0.21]} />
        <meshStandardMaterial
          map={metalTexture}
          color="#cbd5e1"
          roughness={0.26}
          metalness={0.85}
        />
      </mesh>
      {/* Keyboard deck */}
      <mesh position={[0, 0.012, -0.025]}>
        <boxGeometry args={[0.27, 0.003, 0.105]} />
        <meshStandardMaterial color="#0f172a" roughness={0.65} />
      </mesh>
      {/* Glass trackpad */}
      <mesh position={[0, 0.0118, 0.062]}>
        <boxGeometry args={[0.105, 0.002, 0.058]} />
        <meshStandardMaterial color="#64748b" roughness={0.25} metalness={0.5} />
      </mesh>
      {/* Hinged lid & softly glowing laptop display */}
      <group position={[0, 0.011, -0.102]} rotation={[-0.28, 0, 0]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <boxGeometry args={[0.31, 0.2, 0.008]} />
          <meshStandardMaterial
            map={metalTexture}
            color="#94a3b8"
            roughness={0.26}
            metalness={0.85}
          />
        </mesh>
        <mesh position={[0, 0.1, 0.005]}>
          <planeGeometry args={[0.292, 0.184]} />
          <meshStandardMaterial
            map={screenTexture}
            emissiveMap={screenTexture}
            emissive="#ffffff"
            emissiveIntensity={0.62}
            roughness={0.18}
          />
        </mesh>
      </group>
    </group>
  );
}

interface OfficeEnvironmentProps {
  seatedNpcs?: BackgroundNpcProfile[];
  meetingNpcs?: BackgroundNpcProfile[];
  nearbyNpcId?: string | null;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  npcPositionsRef?: React.MutableRefObject<Record<string, { x: number; z: number }>>;
  isDraggingRef?: React.MutableRefObject<boolean>;
  onSelectBackgroundNpc?: (npc: BackgroundNpcProfile) => void;
}

export function OfficeEnvironment({
  seatedNpcs = [],
  meetingNpcs = [],
  nearbyNpcId = null,
  playerPosRef,
  npcPositionsRef,
  isDraggingRef,
  onSelectBackgroundNpc,
}: OfficeEnvironmentProps) {
  const buildNpcProp = (pool: BackgroundNpcProfile[], id: string) => {
    const idx = pool.findIndex((npc) => npc.id === id);
    if (
      idx === -1 ||
      !playerPosRef ||
      !npcPositionsRef ||
      !isDraggingRef ||
      !onSelectBackgroundNpc
    ) {
      return undefined;
    }
    return {
      profile: pool[idx],
      index: idx,
      isNearby: nearbyNpcId === id,
      playerPosRef,
      npcPositionsRef,
      isDraggingRef,
      onSelect: onSelectBackgroundNpc,
    };
  };
  const buildSeatedNpcProp = (id: string) => buildNpcProp(seatedNpcs, id);

  const textures = useMemo(() => {
    const oak = createOakFloorTextures();
    const concrete = createConcreteWallTextures();
    return {
      oakMap: oak.map,
      oakRoughness: oak.roughnessMap,
      concreteMap: concrete.map,
      concreteBump: concrete.bumpMap,
      brushedMetal: createBrushedMetalTexture(),
      acoustic: createAcousticFabricTexture(),
      rug: createRugTexture(),
      conferenceRug: createConferenceRugTexture(),
      presentationSlide: createPresentationSlideTexture(),
      pmScreen: createMonitorTexture('pm'),
      engScreen: createMonitorTexture('eng'),
      secondaryScreen: createMonitorTexture('secondary'),
      whiteboard: createWhiteboardTexture(),
      artBauhaus: createWallArtTexture('bauhaus'),
      artHorizon: createWallArtTexture('horizon'),
      skyBackdrop: createSkyBackdropTexture(),
      buildingCool: createBuildingFacadeTexture('cool'),
      buildingWarm: createBuildingFacadeTexture('warm'),
    };
  }, []);

  const cableGeometry = useMemo(() => createCoiledCableGeometry(), []);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((tex) => tex.dispose());
      cableGeometry.dispose();
    };
  }, [textures, cableGeometry]);

  const featureWallSlats = Array.from({ length: 18 }, (_, i) => -1.7 + i * 0.2);

  const skylineBuildings = [
    { pos: [-14, 4.5, -18] as [number, number, number], size: [5.5, 16, 4.5] as [number, number, number], warm: false },
    { pos: [-7.5, 6.2, -21] as [number, number, number], size: [5.0, 20, 4.5] as [number, number, number], warm: true },
    { pos: [-1.2, 5.0, -17] as [number, number, number], size: [4.8, 17, 4.2] as [number, number, number], warm: false },
    { pos: [5.2, 7.0, -20] as [number, number, number], size: [5.4, 22, 4.5] as [number, number, number], warm: true },
    { pos: [12.0, 4.8, -18] as [number, number, number], size: [5.2, 16.5, 4.5] as [number, number, number], warm: false },
    { pos: [17.5, 5.5, -14] as [number, number, number], size: [4.8, 18, 4.5] as [number, number, number], warm: true },
    // Side skyline buildings visible through East & West factory windows
    { pos: [20.5, 5.4, -3.5] as [number, number, number], size: [4.8, 19, 5.5] as [number, number, number], warm: true },
    { pos: [19.0, 4.8, 4.2] as [number, number, number], size: [4.8, 17, 5.2] as [number, number, number], warm: false },
    { pos: [-19.5, 5.2, -2.5] as [number, number, number], size: [4.8, 18, 5.5] as [number, number, number], warm: false },
    { pos: [-20.5, 6.0, 5.0] as [number, number, number], size: [5.0, 20, 5.4] as [number, number, number], warm: true },
  ];

  const steelBeamsZ = [-5.4, -1.8, 1.8, 5.4];
  const ductFlangesZ = [-5.8, -3.4, -1.0, 1.4, 3.8, 5.8];
  const pendantPositions: Array<[number, number, number]> = [
    [-4.9, 3.22, 3.35],
    [4.7, 3.22, 3.35],
    [4.8, 3.22, -3.25],
    [0, 3.22, -0.4],
  ];

  return (
    <group>
      {/* Polished Oak Hardwood Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 14]} />
        <meshStandardMaterial
          map={textures.oakMap}
          roughnessMap={textures.oakRoughness}
          roughness={0.36}
          metalness={0.06}
          envMapIntensity={1.2}
        />
      </mesh>

      {/* Center Woven Studio Lounge Rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.3]} receiveShadow>
        <planeGeometry args={[4.4, 3.2]} />
        <meshStandardMaterial map={textures.rug} roughness={0.94} metalness={0.0} />
      </mesh>

      {/* EXPOSED INDUSTRIAL LOFT CEILING: DARK DECK, STEEL BEAMS, SILVER HVAC DUCTS, PIPES & SUSPENDED LEDs */}
      <group>
        {/* Exposed dark architectural concrete/steel ceiling slab */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 4.05, 0]}>
          <planeGeometry args={[16.4, 14.4]} />
          <meshStandardMaterial color="#141a24" roughness={0.92} metalness={0.18} />
        </mesh>

        {/* Structural dark steel I-beam girders spanning X */}
        {steelBeamsZ.map((bz, idx) => (
          <group key={idx} position={[0, 3.9, bz]}>
            <mesh castShadow>
              <boxGeometry args={[15.8, 0.24, 0.14]} />
              <meshStandardMaterial color="#1e2634" roughness={0.4} metalness={0.75} />
            </mesh>
            <mesh position={[0, -0.11, 0]}>
              <boxGeometry args={[15.8, 0.03, 0.24]} />
              <meshStandardMaterial color="#1e2634" roughness={0.35} metalness={0.8} />
            </mesh>
          </group>
        ))}

        {/* Two Main Metallic Silver Spiral HVAC Air Ducts running North-South */}
        {[-4.3, 4.3].map((dx, idx) => (
          <group key={idx} position={[dx, 3.66, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 13.4, 24]} />
              <meshStandardMaterial
                map={textures.brushedMetal}
                color="#d1d5db"
                roughness={0.24}
                metalness={0.9}
                envMapIntensity={1.25}
              />
            </mesh>
            {/* Duct joint flange collars & ceiling straps */}
            {ductFlangesZ.map((fz, fIdx) => (
              <group key={fIdx} position={[0, 0, fz]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.258, 0.258, 0.045, 24]} />
                  <meshStandardMaterial color="#94a3b8" roughness={0.26} metalness={0.92} />
                </mesh>
                <mesh position={[0, 0.22, 0]}>
                  <boxGeometry args={[0.04, 0.36, 0.04]} />
                  <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.85} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Cross-connecting HVAC trunk duct near North wall */}
        <mesh position={[0, 3.66, -5.9]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.19, 0.19, 8.6, 20]} />
          <meshStandardMaterial
            map={textures.brushedMetal}
            color="#cbd5e1"
            roughness={0.25}
            metalness={0.88}
          />
        </mesh>

        {/* Industrial Conduit & Sprinkler Pipes */}
        {[
          { x: -1.9, y: 3.84, r: 0.032, color: '#94a3b8' },
          { x: -1.72, y: 3.84, r: 0.024, color: '#b45309' },
          { x: 1.72, y: 3.84, r: 0.032, color: '#94a3b8' },
          { x: 1.9, y: 3.84, r: 0.024, color: '#b45309' },
        ].map((pipe, idx) => (
          <mesh key={idx} position={[pipe.x, pipe.y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[pipe.r, pipe.r, 13.6, 12]} />
            <meshStandardMaterial color={pipe.color} roughness={0.28} metalness={0.88} />
          </mesh>
        ))}

        {/* Suspended Linear LED Light Bars over Desk Pods & Lounge */}
        {pendantPositions.map(([lx, ly, lz], idx) => (
          <group key={idx} position={[lx, ly, lz]}>
            {/* Suspension aircraft cables up to ceiling */}
            {[-0.85, 0.85].map((cx, cIdx) => (
              <mesh key={cIdx} position={[cx, 0.42, 0]}>
                <cylinderGeometry args={[0.005, 0.005, 0.82, 6]} />
                <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.2} />
              </mesh>
            ))}
            {/* Anodized dark aluminum pendant housing */}
            <mesh castShadow>
              <boxGeometry args={[2.2, 0.055, 0.11]} />
              <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.82} />
            </mesh>
            {/* Glowing LED diffuser strip */}
            <mesh position={[0, -0.03, 0]}>
              <boxGeometry args={[2.12, 0.012, 0.082]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#f8fafc"
                emissiveIntensity={1.85}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* EXTERIOR SKY BACKDROPS & CITY SKYLINE */}
      <group>
        <mesh position={[0, 4.2, -28]}>
          <planeGeometry args={[84, 32]} />
          <meshBasicMaterial map={textures.skyBackdrop} />
        </mesh>
        <mesh position={[28, 4.2, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[76, 32]} />
          <meshBasicMaterial map={textures.skyBackdrop} />
        </mesh>
        <mesh position={[-28, 4.2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[76, 32]} />
          <meshBasicMaterial map={textures.skyBackdrop} />
        </mesh>

        {/* Multi-depth 3D City Skyline Towers */}
        {skylineBuildings.map((b, idx) => (
          <mesh key={idx} position={b.pos}>
            <boxGeometry args={b.size} />
            <meshStandardMaterial
              map={b.warm ? textures.buildingWarm : textures.buildingCool}
              roughness={0.28}
              metalness={0.45}
            />
          </mesh>
        ))}
      </group>

      {/* NORTH PANORAMIC FACTORY-STYLE WINDOW WALL (z = -7) */}
      <FactoryWindowWall
        position={[0, 0, -7]}
        rotationY={0}
        width={16}
        height={3.95}
        cols={5}
        rows={3}
        metalTexture={textures.brushedMetal}
      />

      {/* EAST WALL (x = +8): FLOOR-TO-CEILING SIDE FACTORY WINDOWS + RECEPTION PIER */}
      <group>
        <FactoryWindowWall
          position={[8, 0, -4.4]}
          rotationY={-Math.PI / 2}
          width={5.1}
          height={3.95}
          cols={2}
          rows={3}
          metalTexture={textures.brushedMetal}
        />
        <FactoryWindowWall
          position={[8, 0, 4.4]}
          rotationY={-Math.PI / 2}
          width={5.1}
          height={3.95}
          cols={2}
          rows={3}
          metalTexture={textures.brushedMetal}
        />
        {/* Concrete center pier behind reception feature wall */}
        <mesh position={[8, 2.0, 0]} receiveShadow>
          <boxGeometry args={[0.24, 4.05, 3.85]} />
          <meshStandardMaterial
            map={textures.concreteMap}
            bumpMap={textures.concreteBump}
            bumpScale={0.015}
            roughness={0.88}
          />
        </mesh>
      </group>

      {/* WEST WALL (x = -8): FLOOR-TO-CEILING SIDE FACTORY WINDOW + CONCRETE STRUCTURAL WALLS */}
      <group>
        {/* Back West concrete wall behind Glass Meeting Room Whiteboard */}
        <mesh position={[-8, 2.0, -4.15]} receiveShadow>
          <boxGeometry args={[0.24, 4.05, 5.7]} />
          <meshStandardMaterial
            map={textures.concreteMap}
            bumpMap={textures.concreteBump}
            bumpScale={0.015}
            roughness={0.88}
          />
        </mesh>
        {/* Large Floor-to-Ceiling Factory Window on West Side Wall (streaming daylight onto pods) */}
        <FactoryWindowWall
          position={[-8, 0, 1.3]}
          rotationY={Math.PI / 2}
          width={5.2}
          height={3.95}
          cols={2}
          rows={3}
          metalTexture={textures.brushedMetal}
        />
        {/* Front West concrete wall behind Bookshelf */}
        <mesh position={[-8, 2.0, 5.45]} receiveShadow>
          <boxGeometry args={[0.24, 4.05, 3.1]} />
          <meshStandardMaterial
            map={textures.concreteMap}
            bumpMap={textures.concreteBump}
            bumpScale={0.015}
            roughness={0.88}
          />
        </mesh>
      </group>

      {/* SOUTH BACK WALL (z = +7) */}
      <mesh position={[0, 2.0, 7]} receiveShadow>
        <boxGeometry args={[16.2, 4.05, 0.24]} />
        <meshStandardMaterial
          map={textures.concreteMap}
          bumpMap={textures.concreteBump}
          bumpScale={0.015}
          roughness={0.88}
        />
      </mesh>
      <mesh position={[0, 0.06, 6.86]}>
        <boxGeometry args={[15.8, 0.12, 0.04]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>

      {/* SOFT DAYLIGHT SUNBEAM SHAFTS STREAMING FROM SIDE FACTORY WINDOWS */}
      <mesh position={[-5.2, 1.8, 1.2]} rotation={[0.12, 0, -0.58]}>
        <planeGeometry args={[4.4, 5.2]} />
        <meshBasicMaterial
          color="#fffbeb"
          transparent
          opacity={0.045}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[5.2, 1.8, 3.8]} rotation={[0.1, 0, 0.56]}>
        <planeGeometry args={[4.2, 5.0]} />
        <meshBasicMaterial
          color="#fffbeb"
          transparent
          opacity={0.04}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* RECEPTION FEATURE WALL WITH GLOWING 3D "SimulateHub Corp" LOGO (East Wall) */}
      <group position={[7.82, 0, 0]}>
        <mesh position={[0, 1.95, 0]} receiveShadow>
          <boxGeometry args={[0.08, 3.7, 3.7]} />
          <meshStandardMaterial color="#0f172a" roughness={0.65} metalness={0.15} />
        </mesh>
        {featureWallSlats.map((zOff, idx) => (
          <mesh key={idx} position={[-0.045, 1.95, zOff]} castShadow>
            <boxGeometry args={[0.03, 3.55, 0.06]} />
            <meshStandardMaterial color="#b08456" roughness={0.55} />
          </mesh>
        ))}
        <mesh position={[-0.065, 2.08, 0]}>
          <boxGeometry args={[0.03, 0.85, 2.2]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh position={[-0.085, 1.75, 0]}>
          <boxGeometry args={[0.015, 0.025, 1.75]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} />
        </mesh>
        <Text
          position={[-0.09, 2.15, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          fontSize={0.21}
          letterSpacing={0.04}
          anchorX="center"
          anchorY="middle"
        >
          SimulateHub Corp
          <meshStandardMaterial
            color="#f8fafc"
            emissive="#bae6fd"
            emissiveIntensity={0.85}
            roughness={0.2}
            metalness={0.4}
          />
        </Text>
        <Text
          position={[-0.09, 1.89, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          fontSize={0.085}
          letterSpacing={0.14}
          anchorX="center"
          anchorY="middle"
        >
          VIRTUAL INTERNSHIP HEADQUARTERS
          <meshStandardMaterial color="#94a3b8" roughness={0.4} />
        </Text>

        {/* Sleek Reception Credenza */}
        <group position={[-0.38, 0, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.78, 2.1]} />
            <meshStandardMaterial color="#334155" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.83, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.045, 2.16]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.88, -0.55]} castShadow>
            <boxGeometry args={[0.26, 0.055, 0.34]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.93, 0.45]} castShadow>
            <cylinderGeometry args={[0.075, 0.095, 0.16, 16]} />
            <meshStandardMaterial color="#d97706" roughness={0.35} metalness={0.25} />
          </mesh>
        </group>
      </group>

      {/* LARGE WALL-MOUNTED BRAINSTORMING WHITEBOARD WITH SYSTEM ARCHITECTURE & STICKY NOTES (Back Wall) */}
      <group position={[0, 1.82, 6.84]} rotation={[0, Math.PI, 0]}>
        {/* Matte anodized frame */}
        <mesh castShadow>
          <boxGeometry args={[3.36, 1.66, 0.05]} />
          <meshStandardMaterial
            map={textures.brushedMetal}
            color="#334155"
            roughness={0.3}
            metalness={0.8}
          />
        </mesh>
        {/* System Architecture & Sticky Notes Whiteboard Surface */}
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[3.22, 1.52]} />
          <meshStandardMaterial map={textures.whiteboard} roughness={0.24} />
        </mesh>
        {/* Aluminum Marker Tray + Dry-Erase Markers */}
        <mesh position={[0, -0.82, 0.06]} castShadow>
          <boxGeometry args={[2.4, 0.025, 0.08]} />
          <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.85} />
        </mesh>
        {['#2563eb', '#dc2626', '#059669'].map((mColor, idx) => (
          <mesh
            key={idx}
            position={[-0.6 + idx * 0.22, -0.798, 0.065]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.008, 0.008, 0.11, 8]} />
            <meshStandardMaterial color={mColor} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* FRAMED STUDIO WALL ART FLANKING BACK WALL WHITEBOARD */}
      <group position={[-3.3, 1.88, 6.86]} rotation={[0, Math.PI, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.18, 1.46, 0.05]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.04, 1.32]} />
          <meshStandardMaterial map={textures.artBauhaus} roughness={0.65} />
        </mesh>
      </group>
      <group position={[3.3, 1.88, 6.86]} rotation={[0, Math.PI, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.18, 1.46, 0.05]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.04, 1.32]} />
          <meshStandardMaterial map={textures.artHorizon} roughness={0.65} />
        </mesh>
      </group>

      {/* ARCHITECTURAL BOOKSHELF ALONG WEST WALL */}
      <Bookshelf
        position={[-7.62, 0, 4.6]}
        rotationY={Math.PI / 2}
        metalTexture={textures.brushedMetal}
      />

      {/* GLASS-WALLED MEETING ROOM (Back-Left Quadrant) */}
      <group>
        <mesh position={[-5.1, 1.75, -1.3]}>
          <boxGeometry args={[5.8, 3.4, 0.04]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={isSoftwareGl ? 0.2 : 0.28}
            transmission={isSoftwareGl ? 0 : 0.78}
            roughness={0.04}
            clearcoat={1.0}
            clearcoatRoughness={0.05}
            ior={1.52}
            thickness={0.12}
            envMapIntensity={1.45}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-5.1, 0.04, -1.3]}>
          <boxGeometry args={[5.8, 0.08, 0.09]} />
          <meshStandardMaterial color="#181f29" roughness={0.26} metalness={0.9} envMapIntensity={1.3} />
        </mesh>
        <mesh position={[-5.1, 3.48, -1.3]}>
          <boxGeometry args={[5.8, 0.08, 0.09]} />
          <meshStandardMaterial color="#181f29" roughness={0.26} metalness={0.9} envMapIntensity={1.3} />
        </mesh>
        {[-7.9, -5.05, -2.2].map((mx, idx) => (
          <mesh key={idx} position={[mx, 1.75, -1.3]} castShadow>
            <boxGeometry args={[0.08, 3.5, 0.09]} />
            <meshStandardMaterial color="#181f29" roughness={0.26} metalness={0.9} envMapIntensity={1.3} />
          </mesh>
        ))}

        {/* Right glass partition (open doorway z: -3.8 to -1.3) */}
        <mesh position={[-2.2, 1.75, -5.4]}>
          <boxGeometry args={[0.04, 3.4, 3.2]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={isSoftwareGl ? 0.2 : 0.28}
            transmission={isSoftwareGl ? 0 : 0.78}
            roughness={0.04}
            clearcoat={1.0}
            clearcoatRoughness={0.05}
            ior={1.52}
            thickness={0.12}
            envMapIntensity={1.45}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-2.2, 0.04, -5.4]}>
          <boxGeometry args={[0.09, 0.08, 3.2]} />
          <meshStandardMaterial color="#181f29" roughness={0.32} metalness={0.85} />
        </mesh>
        <mesh position={[-2.2, 3.48, -4.15]}>
          <boxGeometry args={[0.09, 0.08, 5.7]} />
          <meshStandardMaterial color="#181f29" roughness={0.32} metalness={0.85} />
        </mesh>
        <mesh position={[-2.2, 1.75, -3.8]} castShadow>
          <boxGeometry args={[0.09, 3.5, 0.08]} />
          <meshStandardMaterial color="#181f29" roughness={0.32} metalness={0.85} />
        </mesh>

        {/* Modern Architectural Boardroom Rug centered under conference table */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.7, 0.015, -4.15]} receiveShadow>
          <planeGeometry args={[3.25, 4.15]} />
          <meshStandardMaterial map={textures.conferenceRug} roughness={0.94} metalness={0.02} />
        </mesh>

        {/* Recessed Ceiling Canopy & Twin Linear LED Fixture above conference table */}
        <group position={[-4.7, 3.88, -4.05]}>
          <mesh castShadow>
            <boxGeometry args={[2.0, 0.14, 2.32]} />
            <meshStandardMaterial color="#181f29" roughness={0.62} metalness={0.3} />
          </mesh>
          {[-0.46, 0.46].map((lx, idx) => (
            <group key={idx} position={[lx, -0.06, 0]}>
              <mesh>
                <boxGeometry args={[0.11, 0.03, 2.08]} />
                <meshStandardMaterial
                  map={textures.brushedMetal}
                  color="#94a3b8"
                  roughness={0.28}
                  metalness={0.85}
                />
              </mesh>
              <mesh position={[0, -0.018, 0]}>
                <boxGeometry args={[0.075, 0.01, 2.02]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive="#fffbeb"
                  emissiveIntensity={2.1}
                />
              </mesh>
            </group>
          ))}
          <pointLight position={[0, -0.45, 0]} intensity={0.85} distance={7.5} color="#fffaf0" />
        </group>

        {/* Polished Dark-Oak & Brushed-Steel Executive Conference Table + Tabletop Meeting Props */}
        <group position={[-4.7, 0, -4.15]}>
          {/* Dark-oak tabletop (top surface at y = DESK_HEIGHT = 0.774) */}
          <mesh position={[0, 0.746, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.22, 0.056, 2.66]} />
            <meshStandardMaterial color="#422a1b" roughness={0.32} metalness={0.06} />
          </mesh>
          {/* Chamfered matte steel edge rail trim */}
          <mesh position={[0, 0.718, 0]}>
            <boxGeometry args={[1.16, 0.016, 2.6]} />
            <meshStandardMaterial
              map={textures.brushedMetal}
              color="#94a3b8"
              roughness={0.28}
              metalness={0.88}
            />
          </mesh>
          {/* Center brushed-steel power/HDMI cable management strip */}
          <mesh position={[0, DESK_HEIGHT + 0.002, 0]}>
            <boxGeometry args={[0.14, 0.004, 1.9]} />
            <meshStandardMaterial
              map={textures.brushedMetal}
              color="#94a3b8"
              roughness={0.26}
              metalness={0.88}
            />
          </mesh>
          {[-0.55, 0.55].map((gz, idx) => (
            <mesh key={idx} position={[0, DESK_HEIGHT + 0.005, gz]}>
              <boxGeometry args={[0.1, 0.006, 0.18]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.6} />
            </mesh>
          ))}
          {/* Twin brushed-steel architectural pedestal legs + under-table spine */}
          {[-0.86, 0.86].map((pz, idx) => (
            <group key={idx} position={[0, 0, pz]}>
              <mesh position={[0, 0.36, 0]} castShadow>
                <boxGeometry args={[0.62, 0.7, 0.09]} />
                <meshStandardMaterial
                  map={textures.brushedMetal}
                  color="#64748b"
                  roughness={0.28}
                  metalness={0.88}
                />
              </mesh>
              <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.78, 0.036, 0.24]} />
                <meshStandardMaterial
                  map={textures.brushedMetal}
                  color="#94a3b8"
                  roughness={0.24}
                  metalness={0.9}
                />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.64, 0]} castShadow>
            <boxGeometry args={[0.12, 0.08, 1.72]} />
            <meshStandardMaterial color="#334155" roughness={0.34} metalness={0.82} />
          </mesh>

          {/* 3 Open Laptops positioned in front of the 3 seated attendees (East side) */}
          <LaptopProp
            position={[0.37, DESK_HEIGHT, -0.8]}
            rotationY={Math.PI / 2}
            screenTexture={textures.pmScreen}
            metalTexture={textures.brushedMetal}
          />
          <LaptopProp
            position={[0.37, DESK_HEIGHT, 0.0]}
            rotationY={Math.PI / 2}
            screenTexture={textures.engScreen}
            metalTexture={textures.brushedMetal}
          />
          <LaptopProp
            position={[0.37, DESK_HEIGHT, 0.8]}
            rotationY={Math.PI / 2}
            screenTexture={textures.secondaryScreen}
            metalTexture={textures.brushedMetal}
          />

          {/* 2 Sleek Tablets */}
          {[
            { pos: [-0.34, DESK_HEIGHT, -0.42] as [number, number, number], ry: -0.25 },
            { pos: [-0.33, DESK_HEIGHT, 0.54] as [number, number, number], ry: 0.18 },
          ].map((tab, idx) => (
            <group key={`tab-${idx}`} position={tab.pos} rotation={[0, tab.ry, 0]}>
              <mesh position={[0, 0.0045, 0]} castShadow>
                <boxGeometry args={[0.18, 0.009, 0.25]} />
                <meshStandardMaterial color="#1e293b" roughness={0.32} metalness={0.65} />
              </mesh>
              <mesh position={[0, 0.0095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.16, 0.225]} />
                <meshStandardMaterial
                  color="#0f172a"
                  emissive="#0284c7"
                  emissiveIntensity={0.35}
                  roughness={0.18}
                />
              </mesh>
            </group>
          ))}

          {/* Notepads & Metallic Pens */}
          {[
            { pos: [0.34, DESK_HEIGHT, -0.45] as [number, number, number], ry: 0.14 },
            { pos: [0.35, DESK_HEIGHT, 0.36] as [number, number, number], ry: -0.18 },
            { pos: [-0.36, DESK_HEIGHT, -0.88] as [number, number, number], ry: 0.28 },
          ].map((pad, idx) => (
            <group key={`pad-${idx}`} position={pad.pos} rotation={[0, pad.ry, 0]}>
              <mesh position={[0, 0.004, 0]} castShadow>
                <boxGeometry args={[0.19, 0.008, 0.26]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.78} />
              </mesh>
              <mesh position={[-0.085, 0.0045, 0]}>
                <boxGeometry args={[0.02, 0.009, 0.26]} />
                <meshStandardMaterial color="#1e293b" roughness={0.5} />
              </mesh>
              <mesh position={[0.055, 0.011, 0.01]} rotation={[Math.PI / 2, 0, 0.24]} castShadow>
                <cylinderGeometry args={[0.0045, 0.0045, 0.145, 8]} />
                <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.85} />
              </mesh>
            </group>
          ))}

          {/* Water Glasses & Executive Ceramic Coffee Cups */}
          {[
            { pos: [0.23, DESK_HEIGHT, -1.06] as [number, number, number], type: 'glass' },
            { pos: [0.22, DESK_HEIGHT, 0.24] as [number, number, number], type: 'cup', color: '#f8fafc' },
            { pos: [0.24, DESK_HEIGHT, 1.06] as [number, number, number], type: 'glass' },
            { pos: [-0.24, DESK_HEIGHT, -0.08] as [number, number, number], type: 'cup', color: '#0f172a' },
            { pos: [-0.22, DESK_HEIGHT, 0.88] as [number, number, number], type: 'glass' },
          ].map((drink, idx) =>
            drink.type === 'glass' ? (
              <group key={`drink-${idx}`} position={drink.pos}>
                <mesh position={[0, 0.052, 0]} castShadow>
                  <cylinderGeometry args={[0.036, 0.03, 0.104, 14]} />
                  <meshPhysicalMaterial
                    color="#e0f2fe"
                    transparent
                    opacity={0.48}
                    roughness={0.08}
                    ior={1.45}
                  />
                </mesh>
                <mesh position={[0, 0.038, 0]}>
                  <cylinderGeometry args={[0.031, 0.027, 0.068, 14]} />
                  <meshStandardMaterial color="#bae6fd" transparent opacity={0.55} roughness={0.12} />
                </mesh>
              </group>
            ) : (
              <group key={`drink-${idx}`} position={drink.pos}>
                <mesh position={[0, 0.044, 0]} castShadow>
                  <cylinderGeometry args={[0.039, 0.033, 0.088, 16]} />
                  <meshStandardMaterial color={drink.color} roughness={0.28} />
                </mesh>
                <mesh position={[0, 0.082, 0]}>
                  <cylinderGeometry args={[0.034, 0.034, 0.008, 14]} />
                  <meshStandardMaterial color="#2c1810" roughness={0.2} />
                </mesh>
              </group>
            ),
          )}
        </group>

        {/* 6 Ergonomic Executive Chairs around the Conference Table (3 East, 3 West) */}
        {[-4.95, -4.15, -3.35].map((cz, idx) => (
          <ErgonomicChair
            key={`east-chair-${idx}`}
            position={[-3.72, 0, cz]}
            rotationY={-Math.PI / 2}
            fabricColor="#18181b"
            metalTexture={textures.brushedMetal}
          />
        ))}
        {[-4.95, -4.15, -3.35].map((cz, idx) => (
          <ErgonomicChair
            key={`west-chair-${idx}`}
            position={[-5.64, 0, cz]}
            rotationY={Math.PI / 2}
            fabricColor="#18181b"
            metalTexture={textures.brushedMetal}
          />
        ))}

        {/* Active Conference Room Meeting NPCs: Marcus Presenting + 3 Seated Attendees */}
        {['marcus', 'elena', 'sam', 'tariq'].map((id, idx) => {
          const prop = buildNpcProp(meetingNpcs, id);
          if (!prop) return null;
          return (
            <BackgroundNpcAvatar
              key={id}
              profile={prop.profile}
              index={idx + 6}
              isNearby={prop.isNearby}
              playerPosRef={prop.playerPosRef}
              npcPositionsRef={prop.npcPositionsRef}
              isDraggingRef={prop.isDraggingRef}
              onSelect={prop.onSelect}
            />
          );
        })}

        {/* 65-Inch Widescreen Presentation Display mounted on West Wall */}
        <group position={[-7.84, 1.84, -5.0]} rotation={[0, Math.PI / 2, 0]}>
          {/* Wall mount bracket */}
          <mesh position={[0, 0, -0.025]}>
            <boxGeometry args={[0.85, 0.42, 0.04]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.75} />
          </mesh>
          {/* Matte anodized aluminum display chassis (16:9 65-inch boardroom display) */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.68, 0.96, 0.042]} />
            <meshStandardMaterial color="#0f172a" roughness={0.28} metalness={0.68} />
          </mesh>
          {/* Glowing Sprint Roadmap / Architecture slide */}
          <mesh position={[0, 0, 0.024]}>
            <planeGeometry args={[1.6, 0.9]} />
            <meshStandardMaterial
              map={textures.presentationSlide}
              emissiveMap={textures.presentationSlide}
              emissive="#ffffff"
              emissiveIntensity={0.72}
              roughness={0.16}
            />
          </mesh>
          {/* Video-conferencing soundbar & optical camera mounted below screen */}
          <mesh position={[0, -0.56, 0.02]} castShadow>
            <boxGeometry args={[0.78, 0.065, 0.075]} />
            <meshStandardMaterial color="#181f29" roughness={0.32} metalness={0.75} />
          </mesh>
          <mesh position={[0, -0.56, 0.06]}>
            <cylinderGeometry args={[0.016, 0.016, 0.018, 12]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.8} />
          </mesh>
        </group>

        {/* Meeting Room Whiteboard mounted next to Widescreen Display on West Wall */}
        <group position={[-7.84, 1.8, -2.78]} rotation={[0, Math.PI / 2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[2.06, 1.24, 0.048]} />
            <meshStandardMaterial
              map={textures.brushedMetal}
              color="#334155"
              roughness={0.3}
              metalness={0.8}
            />
          </mesh>
          <mesh position={[0, 0, 0.028]}>
            <planeGeometry args={[1.94, 1.12]} />
            <meshStandardMaterial map={textures.whiteboard} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.61, 0.055]} castShadow>
            <boxGeometry args={[1.45, 0.022, 0.07]} />
            <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.85} />
          </mesh>
        </group>
      </group>

      {/* BACK-TO-BACK WOODEN WORKSTATION PODS WITH FABRIC ACOUSTIC DIVIDERS */}
      {/* Pod 1 (North-Right): PM Hot-Desk (North) + Sarah's PM Workstation (South) */}
      <BackToBackDeskPod
        position={[4.8, 0, -3.25]}
        acousticTexture={textures.acoustic}
        northDesk={{
          primaryScreen: textures.secondaryScreen,
          secondaryScreen: textures.pmScreen,
          deskColor: '#cfa97e',
          chairFabricColor: '#334155',
          mugColor: '#475569',
          metalTexture: textures.brushedMetal,
          cableGeometry,
        }}
        southDesk={{
          primaryScreen: textures.pmScreen,
          secondaryScreen: textures.secondaryScreen,
          deskColor: '#cfa97e',
          chairFabricColor: '#1e3a8a',
          mugColor: '#1d4ed8',
          metalTexture: textures.brushedMetal,
          cableGeometry,
        }}
      />

      {/* Pod 2 (West Front): David's Engineering Workstation (North) + Priya's QA Workstation (South) */}
      <BackToBackDeskPod
        position={[-4.9, 0, 3.35]}
        acousticTexture={textures.acoustic}
        northDesk={{
          primaryScreen: textures.engScreen,
          secondaryScreen: textures.secondaryScreen,
          deskColor: '#c89e72',
          chairFabricColor: '#115e59',
          mugColor: '#0f766e',
          showTower: true,
          metalTexture: textures.brushedMetal,
          cableGeometry,
        }}
        southDesk={{
          primaryScreen: textures.engScreen,
          secondaryScreen: textures.secondaryScreen,
          deskColor: '#c89e72',
          chairFabricColor: '#881337',
          mugColor: '#9f1239',
          metalTexture: textures.brushedMetal,
          cableGeometry,
          seatedNpc: buildSeatedNpcProp('priya'),
        }}
      />

      {/* Pod 3 (East Front): Alex's UI/UX Workstation (North) + Maya's Data Analytics Workstation (South) */}
      <BackToBackDeskPod
        position={[4.7, 0, 3.35]}
        acousticTexture={textures.acoustic}
        northDesk={{
          primaryScreen: textures.pmScreen,
          secondaryScreen: textures.secondaryScreen,
          deskColor: '#cfa97e',
          chairFabricColor: '#312e81',
          mugColor: '#3730a3',
          metalTexture: textures.brushedMetal,
          cableGeometry,
          seatedNpc: buildSeatedNpcProp('alex'),
        }}
        southDesk={{
          primaryScreen: textures.pmScreen,
          secondaryScreen: textures.secondaryScreen,
          deskColor: '#cfa97e',
          chairFabricColor: '#065f46',
          mugColor: '#047857',
          metalTexture: textures.brushedMetal,
          cableGeometry,
          seatedNpc: buildSeatedNpcProp('maya'),
        }}
      />

      {/* COFFEE / ESPRESSO BAR & WATER COOLER CORNER (North-Center-Right) */}
      <group position={[1.15, 0, -6.36]}>
        <mesh position={[-0.2, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 0.9, 0.72]} />
          <meshStandardMaterial color="#334155" roughness={0.58} metalness={0.12} />
        </mesh>
        <mesh position={[-0.2, 0.925, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.08, 0.05, 0.78]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.22} metalness={0.05} />
        </mesh>
        <mesh position={[-0.65, 1.13, -0.05]} castShadow>
          <boxGeometry args={[0.42, 0.36, 0.36]} />
          <meshStandardMaterial
            map={textures.brushedMetal}
            color="#cbd5e1"
            roughness={0.22}
            metalness={0.9}
          />
        </mesh>
        <mesh position={[0.12, 1.0, 0.08]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>
        <mesh position={[0.28, 1.0, 0.04]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>

        <group position={[1.08, 0, 0.02]}>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.96, 0.36]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0.72, 0.185]}>
            <boxGeometry args={[0.24, 0.18, 0.02]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.5} />
          </mesh>
          <mesh position={[0, 1.18, 0]} castShadow>
            <cylinderGeometry args={[0.135, 0.135, 0.42, 18]} />
            <meshPhysicalMaterial
              color="#38bdf8"
              transparent
              opacity={0.52}
              roughness={0.12}
              ior={1.33}
            />
          </mesh>
        </group>
      </group>

      {/* MULTI-LEAF INDOOR PLANTS IN CERAMIC POTS */}
      <PottedPlant position={[7.0, 0, -6.15]} scale={1.12} />
      <PottedPlant position={[-7.0, 0, 6.15]} scale={1.08} />
      <PottedPlant position={[7.0, 0, 6.15]} scale={1.04} />
      <PottedPlant position={[-1.55, 0, -6.2]} scale={0.96} />
    </group>
  );
}
