import { Text } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  createBrushedMetalTexture,
  createBuildingFacadeTexture,
  createConcreteWallTextures,
  createMonitorTexture,
  createOakFloorTextures,
  createRugTexture,
  createSkyBackdropTexture,
  createWallArtTexture,
  createWhiteboardTexture,
} from '../../scene/textures';
import { isSoftwareGl } from '../../scene/webglCapabilities';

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
      {/* Tapered ceramic planter */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.19, 0.5, 24]} />
        <meshStandardMaterial color="#f5f5f4" roughness={0.42} metalness={0.05} />
      </mesh>
      {/* Decorative ceramic rim */}
      <mesh position={[0, 0.49, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.26, 0.022, 12, 28]} />
        <meshStandardMaterial color="#e7e5e4" roughness={0.35} />
      </mesh>
      {/* Rich soil */}
      <mesh position={[0, 0.47, 0]} receiveShadow>
        <cylinderGeometry args={[0.24, 0.24, 0.03, 20]} />
        <meshStandardMaterial color="#3b2b20" roughness={0.95} />
      </mesh>

      {/* Branching woody stems */}
      {stems.map((st, idx) => (
        <group key={idx} position={[0, 0.46, 0]} rotation={[0, st.rotY, st.rotZ]}>
          <mesh position={[0, st.h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.026, st.h, 8]} />
            <meshStandardMaterial color="#5c4033" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Angled organic foliage blades */}
      {leafCluster.map((leaf, idx) => (
        <group key={idx} position={[0, leaf.y, 0]} rotation={[0, leaf.ry, 0]}>
          <mesh position={[0, 0.04, 0.15]} rotation={[leaf.rx, 0, 0]} scale={[1.15, 0.14, 1.85]} castShadow>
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
      {/* 5-star brushed aluminum caster base */}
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

      {/* Pneumatic cylinder */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.03, 0.36, 14]} />
        <meshStandardMaterial color="#334155" roughness={0.25} metalness={0.85} />
      </mesh>

      {/* Contoured cushioned seat */}
      <mesh position={[0, 0.45, 0.02]} scale={[1.05, 0.32, 1.0]} castShadow receiveShadow>
        <sphereGeometry args={[0.24, 18, 12]} />
        <meshStandardMaterial color={fabricColor} roughness={0.82} />
      </mesh>

      {/* Curved aluminum backrest spine */}
      <mesh position={[0, 0.66, -0.21]} rotation={[-0.14, 0, 0]} castShadow>
        <capsuleGeometry args={[0.024, 0.36, 6, 10]} />
        <meshStandardMaterial
          map={metalTexture}
          color="#94a3b8"
          roughness={0.28}
          metalness={0.85}
        />
      </mesh>

      {/* Ergonomic mesh backrest frame */}
      <group position={[0, 0.82, -0.22]} rotation={[-0.1, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.5, 0.032]} />
          <meshStandardMaterial color={fabricColor} roughness={0.78} />
        </mesh>
        {/* Lumbar support bar */}
        <mesh position={[0, -0.1, 0.02]} castShadow>
          <boxGeometry args={[0.4, 0.06, 0.02]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.35} />
        </mesh>
        {/* Ergonomic headrest */}
        <mesh position={[0, 0.33, 0.02]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.26, 0.12, 0.04]} />
          <meshStandardMaterial color={fabricColor} roughness={0.8} />
        </mesh>
      </group>

      {/* Sculpted T-Armrests */}
      {[-0.25, 0.25].map((xOffset, idx) => (
        <group key={idx} position={[xOffset, 0.56, 0]}>
          <mesh position={[0, -0.05, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.018, 0.15, 10]} />
            <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.03, 0.02]} castShadow>
            <capsuleGeometry args={[0.022, 0.2, 6, 10]} />
            <meshStandardMaterial color="#0f172a" roughness={0.62} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function UltrawideCurvedMonitor({
  position,
  rotationY = 0,
  screenTexture,
  metalTexture,
  widthScale = 1,
}: {
  position: [number, number, number];
  rotationY?: number;
  screenTexture: THREE.Texture;
  metalTexture: THREE.Texture;
  widthScale?: number;
}) {
  // Curved arc facing +Z: cylinder centered behind screen at z = -1.75
  const curveRadius = 1.85;
  const arcAngle = 0.44 * widthScale;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Articulated brushed aluminum base & arm */}
      <mesh position={[0, 0.01, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.13, 0.02, 20]} />
        <meshStandardMaterial
          map={metalTexture}
          color="#cbd5e1"
          roughness={0.25}
          metalness={0.88}
        />
      </mesh>
      <mesh position={[0, 0.18, -0.05]} rotation={[-0.14, 0, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.024, 0.34, 12]} />
        <meshStandardMaterial
          map={metalTexture}
          color="#94a3b8"
          roughness={0.28}
          metalness={0.88}
        />
      </mesh>

      {/* Curved display housing & emissive panel */}
      <group position={[0, 0.35, 0.02]}>
        {/* Outer matte dark aluminum curved shell */}
        <mesh position={[0, 0, -curveRadius - 0.015]} rotation={[0, Math.PI, 0]} castShadow>
          <cylinderGeometry
            args={[
              curveRadius + 0.02,
              curveRadius + 0.02,
              0.42,
              28,
              1,
              true,
              -arcAngle / 2 - 0.01,
              arcAngle + 0.02,
            ]}
          />
          <meshStandardMaterial
            color="#0f172a"
            roughness={0.35}
            metalness={0.55}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Curved high-res emissive LCD panel */}
        <mesh position={[0, 0, -curveRadius]} rotation={[0, Math.PI, 0]}>
          <cylinderGeometry
            args={[curveRadius, curveRadius, 0.38, 28, 1, true, -arcAngle / 2, arcAngle]}
          />
          <meshStandardMaterial
            map={screenTexture}
            emissiveMap={screenTexture}
            emissive="#ffffff"
            emissiveIntensity={0.55}
            roughness={0.18}
            side={THREE.BackSide}
          />
        </mesh>
      </group>
    </group>
  );
}

function WorkstationDesk({
  position,
  rotationY = 0,
  screenTexture,
  secondaryScreenTexture,
  dualMonitor = false,
  deskColor = '#d4b48c',
  showTower = false,
  metalTexture,
}: {
  position: [number, number, number];
  rotationY?: number;
  screenTexture: THREE.Texture;
  secondaryScreenTexture?: THREE.Texture;
  dualMonitor?: boolean;
  deskColor?: string;
  showTower?: boolean;
  metalTexture: THREE.Texture;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Warm solid wood desktop with subtle sheen */}
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.16, 0.048, 0.92]} />
        <meshStandardMaterial color={deskColor} roughness={0.44} metalness={0.04} />
      </mesh>

      {/* Brushed aluminum desk frame legs */}
      {[
        [-0.98, 0.365, -0.37],
        [0.98, 0.365, -0.37],
        [-0.98, 0.365, 0.37],
        [0.98, 0.365, 0.37],
      ].map(([lx, ly, lz], idx) => (
        <mesh key={idx} position={[lx, ly, lz]} castShadow receiveShadow>
          <boxGeometry args={[0.05, 0.73, 0.05]} />
          <meshStandardMaterial
            map={metalTexture}
            color="#94a3b8"
            roughness={0.26}
            metalness={0.88}
          />
        </mesh>
      ))}
      {/* Brushed aluminum crossbar */}
      <mesh position={[0, 0.67, -0.35]} castShadow>
        <boxGeometry args={[1.94, 0.036, 0.036]} />
        <meshStandardMaterial
          map={metalTexture}
          color="#94a3b8"
          roughness={0.28}
          metalness={0.86}
        />
      </mesh>

      {/* Desk felt mat */}
      <mesh position={[-0.04, 0.776, 0.14]} receiveShadow>
        <boxGeometry args={[0.82, 0.006, 0.34]} />
        <meshStandardMaterial color="#334155" roughness={0.92} />
      </mesh>

      {/* Primary ultrawide curved monitor */}
      <UltrawideCurvedMonitor
        position={[dualMonitor ? -0.28 : 0, 0.775, -0.22]}
        rotationY={dualMonitor ? 0.1 : 0}
        screenTexture={screenTexture}
        metalTexture={metalTexture}
        widthScale={dualMonitor ? 1.0 : 1.18}
      />

      {/* Secondary curved monitor for engineering workstation */}
      {dualMonitor && secondaryScreenTexture && (
        <UltrawideCurvedMonitor
          position={[0.56, 0.775, -0.15]}
          rotationY={-0.34}
          screenTexture={secondaryScreenTexture}
          metalTexture={metalTexture}
          widthScale={0.78}
        />
      )}

      {/* Low-profile mechanical keyboard */}
      <group position={[-0.08, 0.784, 0.14]}>
        <mesh castShadow>
          <boxGeometry args={[0.36, 0.014, 0.13]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0.009, 0]} castShadow>
          <boxGeometry args={[0.34, 0.008, 0.11]} />
          <meshStandardMaterial color="#1e293b" roughness={0.55} />
        </mesh>
      </group>

      {/* Sculpted ergonomic mouse */}
      <mesh position={[0.24, 0.786, 0.15]} scale={[0.8, 0.55, 1.3]} castShadow>
        <sphereGeometry args={[0.04, 14, 10]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.2} />
      </mesh>

      {/* Ceramic coffee mug */}
      <group position={[-0.72, 0.775, 0.14]}>
        <mesh position={[0, 0.048, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.036, 0.096, 16]} />
          <meshStandardMaterial color={dualMonitor ? '#0f766e' : '#1d4ed8'} roughness={0.28} />
        </mesh>
      </group>

      {/* Cantilevered architectural desk lamp */}
      <group position={[0.85, 0.775, -0.24]}>
        <mesh position={[0, 0.015, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.09, 0.03, 18]} />
          <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0.21, 0]} rotation={[0.16, 0, 0.12]} castShadow>
          <cylinderGeometry args={[0.01, 0.012, 0.4, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.25} metalness={0.85} />
        </mesh>
        <mesh position={[-0.07, 0.39, 0.06]} rotation={[0.45, 0, 0.25]} castShadow>
          <coneGeometry args={[0.075, 0.12, 16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.32} metalness={0.7} />
        </mesh>
        <mesh position={[-0.08, 0.35, 0.08]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Workstation PC tower */}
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
      {/* Vertical steel side uprights */}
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

      {/* Oak shelves + books */}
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
                  <boxGeometry
                    args={[0.048, 0.22 + ((bIdx + sIdx) % 3) * 0.03, 0.24]}
                  />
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

export function OfficeEnvironment() {
  const textures = useMemo(() => {
    const oak = createOakFloorTextures();
    const concrete = createConcreteWallTextures();
    return {
      oakMap: oak.map,
      oakRoughness: oak.roughnessMap,
      concreteMap: concrete.map,
      concreteBump: concrete.bumpMap,
      brushedMetal: createBrushedMetalTexture(),
      rug: createRugTexture(),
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

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((tex) => tex.dispose());
    };
  }, [textures]);

  const ceilingSlats = Array.from({ length: 24 }, (_, i) => -7.4 + i * 0.64);
  const ledStrips = [-4.2, 0, 4.2];
  const featureWallSlats = Array.from({ length: 18 }, (_, i) => -1.7 + i * 0.2);

  const skylineBuildings = [
    { pos: [-14, 4.5, -18] as [number, number, number], size: [5.5, 16, 4.5] as [number, number, number], warm: false },
    { pos: [-7.5, 6.2, -21] as [number, number, number], size: [5.0, 20, 4.5] as [number, number, number], warm: true },
    { pos: [-1.2, 5.0, -17] as [number, number, number], size: [4.8, 17, 4.2] as [number, number, number], warm: false },
    { pos: [5.2, 7.0, -20] as [number, number, number], size: [5.4, 22, 4.5] as [number, number, number], warm: true },
    { pos: [12.0, 4.8, -18] as [number, number, number], size: [5.2, 16.5, 4.5] as [number, number, number], warm: false },
    { pos: [17.5, 5.5, -14] as [number, number, number], size: [4.8, 18, 4.5] as [number, number, number], warm: true },
  ];

  return (
    <group>
      {/* Polished Oak Hardwood Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 14]} />
        <meshStandardMaterial
          map={textures.oakMap}
          roughnessMap={textures.oakRoughness}
          roughness={0.58}
          metalness={0.04}
          envMapIntensity={0.85}
        />
      </mesh>

      {/* Center Woven Lounge Rug (offset +0.015 on Y to prevent Z-fighting) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.3]} receiveShadow>
        <planeGeometry args={[4.6, 3.3]} />
        <meshStandardMaterial map={textures.rug} roughness={0.94} metalness={0.0} />
      </mesh>

      {/* ACOUSTIC SLATTED CEILING & RECESSED LINEAR LED LIGHT STRIPS */}
      <group>
        {/* Dark acoustic felt plenum */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.68, 0]}>
          <planeGeometry args={[16, 14]} />
          <meshStandardMaterial color="#1e293b" roughness={0.95} />
        </mesh>

        {/* Warm oak acoustic ceiling slats */}
        {ceilingSlats.map((xPos, idx) => (
          <mesh key={idx} position={[xPos, 3.58, 0]} castShadow>
            <boxGeometry args={[0.08, 0.14, 13.8]} />
            <meshStandardMaterial color="#b08456" roughness={0.62} />
          </mesh>
        ))}

        {/* Recessed glowing linear LED light strips */}
        {ledStrips.map((lx, idx) => (
          <group key={idx} position={[lx, 3.55, -0.2]}>
            <mesh>
              <boxGeometry args={[0.16, 0.06, 11.4]} />
              <meshStandardMaterial
                map={textures.brushedMetal}
                color="#cbd5e1"
                roughness={0.28}
                metalness={0.85}
              />
            </mesh>
            <mesh position={[0, -0.032, 0]}>
              <boxGeometry args={[0.11, 0.012, 11.2]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#fffbeb"
                emissiveIntensity={1.65}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ENCLOSED MATTE CONCRETE PERIMETER WALLS */}
      {/* South Wall (z = +7) */}
      <mesh position={[0, 1.85, 7]} receiveShadow>
        <boxGeometry args={[16, 3.7, 0.22]} />
        <meshStandardMaterial
          map={textures.concreteMap}
          bumpMap={textures.concreteBump}
          bumpScale={0.015}
          roughness={0.88}
        />
      </mesh>
      {/* West Wall (x = -8) */}
      <mesh position={[-8, 1.85, 0]} receiveShadow>
        <boxGeometry args={[0.22, 3.7, 14]} />
        <meshStandardMaterial
          map={textures.concreteMap}
          bumpMap={textures.concreteBump}
          bumpScale={0.015}
          roughness={0.88}
        />
      </mesh>
      {/* East Wall (x = +8) */}
      <mesh position={[8, 1.85, 0]} receiveShadow>
        <boxGeometry args={[0.22, 3.7, 14]} />
        <meshStandardMaterial
          map={textures.concreteMap}
          bumpMap={textures.concreteBump}
          bumpScale={0.015}
          roughness={0.88}
        />
      </mesh>

      {/* Dark Charcoal Architectural Baseboards */}
      <mesh position={[0, 0.06, 6.87]}>
        <boxGeometry args={[15.8, 0.12, 0.04]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
      <mesh position={[-7.87, 0.06, 0]}>
        <boxGeometry args={[0.04, 0.12, 13.8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
      <mesh position={[7.87, 0.06, 0]}>
        <boxGeometry args={[0.04, 0.12, 13.8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>

      {/* FLOOR-TO-CEILING PANORAMIC WINDOWS + CITY SKYLINE EXTERIOR (North Wall z = -7) */}
      <group>
        {/* Warm daylight sky backdrop */}
        <mesh position={[0, 4.0, -28]}>
          <planeGeometry args={[76, 30]} />
          <meshBasicMaterial map={textures.skyBackdrop} />
        </mesh>

        {/* Exterior concrete terrace ledge outside windows */}
        <mesh position={[0, -0.05, -9.5]} receiveShadow>
          <boxGeometry args={[28, 0.1, 5]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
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

        {/* Floor-to-ceiling low sill & top header */}
        <mesh position={[0, 0.14, -7]} receiveShadow>
          <boxGeometry args={[16, 0.28, 0.24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.65} />
        </mesh>
        <mesh position={[0, 3.55, -7]}>
          <boxGeometry args={[16, 0.3, 0.24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.65} />
        </mesh>

        {/* Panoramic reflective window glass */}
        <mesh position={[0, 1.85, -7]}>
          <planeGeometry args={[15.6, 3.16]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={isSoftwareGl ? 0.18 : 0.24}
            roughness={0.05}
            metalness={0.12}
            envMapIntensity={1.2}
            depthWrite={false}
          />
        </mesh>

        {/* Brushed dark-anodized vertical window mullions */}
        {[-7.7, -4.6, -1.5, 1.5, 4.6, 7.7].map((mx, idx) => (
          <mesh key={idx} position={[mx, 1.85, -6.96]} castShadow>
            <boxGeometry args={[0.09, 3.24, 0.18]} />
            <meshStandardMaterial
              map={textures.brushedMetal}
              color="#334155"
              roughness={0.3}
              metalness={0.82}
            />
          </mesh>
        ))}
      </group>

      {/* RECEPTION FEATURE WALL WITH GLOWING 3D "SimulateHub Corp" LOGO (East Wall) */}
      <group position={[7.82, 0, 0.1]}>
        {/* Matte dark architectural slate backing */}
        <mesh position={[0, 1.85, 0]} receiveShadow>
          <boxGeometry args={[0.08, 3.5, 3.8]} />
          <meshStandardMaterial color="#0f172a" roughness={0.65} metalness={0.15} />
        </mesh>
        {/* Warm oak vertical slats framing the logo */}
        {featureWallSlats.map((zOff, idx) => (
          <mesh key={idx} position={[-0.045, 1.85, zOff]} castShadow>
            <boxGeometry args={[0.03, 3.4, 0.06]} />
            <meshStandardMaterial color="#b08456" roughness={0.55} />
          </mesh>
        ))}
        {/* Center dark plaque behind logo */}
        <mesh position={[-0.065, 2.05, 0]}>
          <boxGeometry args={[0.03, 0.85, 2.2]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.3} />
        </mesh>
        {/* Glowing horizontal accent strip */}
        <mesh position={[-0.085, 1.72, 0]}>
          <boxGeometry args={[0.015, 0.025, 1.75]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} />
        </mesh>
        {/* Glowing 3D "SimulateHub Corp" Logo */}
        <Text
          position={[-0.09, 2.12, 0]}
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
          position={[-0.09, 1.86, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          fontSize={0.085}
          letterSpacing={0.14}
          anchorX="center"
          anchorY="middle"
        >
          VIRTUAL INTERNSHIP HEADQUARTERS
          <meshStandardMaterial color="#94a3b8" roughness={0.4} />
        </Text>

        {/* Sleek Reception Credenza underneath */}
        <group position={[-0.38, 0, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.78, 2.1]} />
            <meshStandardMaterial color="#334155" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.83, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.045, 2.16]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.25} />
          </mesh>
          {/* Decorative stacked books & ceramic vessel */}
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

      {/* FRAMED WALL ART ON SOUTH & EAST WALLS */}
      <group position={[0, 1.98, 6.86]} rotation={[0, Math.PI, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.32, 1.62, 0.05]} />
          <meshStandardMaterial color="#443227" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.18, 1.48]} />
          <meshStandardMaterial map={textures.artBauhaus} roughness={0.65} />
        </mesh>
      </group>
      <group position={[3.2, 1.98, 6.86]} rotation={[0, Math.PI, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.12, 1.42, 0.05]} />
          <meshStandardMaterial color="#443227" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.98, 1.28]} />
          <meshStandardMaterial map={textures.artHorizon} roughness={0.65} />
        </mesh>
      </group>

      {/* ARCHITECTURAL BOOKSHELF WITH BOOKS (West Wall behind David) */}
      <Bookshelf
        position={[-7.62, 0, 4.6]}
        rotationY={Math.PI / 2}
        metalTexture={textures.brushedMetal}
      />

      {/* GLASS CONFERENCE ROOM PARTITION (Back-Left Quadrant) */}
      <group>
        {/* Front glass partition */}
        <mesh position={[-5.1, 1.65, -1.3]}>
          <boxGeometry args={[5.8, 3.2, 0.04]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={isSoftwareGl ? 0.2 : 0.28}
            transmission={isSoftwareGl ? 0 : 0.78}
            roughness={0.06}
            ior={1.5}
            thickness={0.12}
            envMapIntensity={1.25}
            depthWrite={false}
          />
        </mesh>
        {/* Brushed aluminum rails & mullions */}
        <mesh position={[-5.1, 0.04, -1.3]}>
          <boxGeometry args={[5.8, 0.08, 0.09]} />
          <meshStandardMaterial
            map={textures.brushedMetal}
            color="#334155"
            roughness={0.28}
            metalness={0.85}
          />
        </mesh>
        <mesh position={[-5.1, 3.28, -1.3]}>
          <boxGeometry args={[5.8, 0.08, 0.09]} />
          <meshStandardMaterial
            map={textures.brushedMetal}
            color="#334155"
            roughness={0.28}
            metalness={0.85}
          />
        </mesh>
        {[-7.9, -5.05, -2.2].map((mx, idx) => (
          <mesh key={idx} position={[mx, 1.65, -1.3]} castShadow>
            <boxGeometry args={[0.08, 3.3, 0.09]} />
            <meshStandardMaterial
              map={textures.brushedMetal}
              color="#334155"
              roughness={0.28}
              metalness={0.85}
            />
          </mesh>
        ))}

        {/* Right glass partition (open doorway z: -3.8 to -1.3) */}
        <mesh position={[-2.2, 1.65, -5.4]}>
          <boxGeometry args={[0.04, 3.2, 3.2]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={isSoftwareGl ? 0.2 : 0.28}
            transmission={isSoftwareGl ? 0 : 0.78}
            roughness={0.06}
            ior={1.5}
            thickness={0.12}
            envMapIntensity={1.25}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-2.2, 0.04, -5.4]}>
          <boxGeometry args={[0.09, 0.08, 3.2]} />
          <meshStandardMaterial
            map={textures.brushedMetal}
            color="#334155"
            roughness={0.28}
            metalness={0.85}
          />
        </mesh>
        <mesh position={[-2.2, 3.28, -4.15]}>
          <boxGeometry args={[0.09, 0.08, 5.7]} />
          <meshStandardMaterial
            map={textures.brushedMetal}
            color="#334155"
            roughness={0.28}
            metalness={0.85}
          />
        </mesh>
        <mesh position={[-2.2, 1.65, -3.8]} castShadow>
          <boxGeometry args={[0.09, 3.3, 0.08]} />
          <meshStandardMaterial
            map={textures.brushedMetal}
            color="#334155"
            roughness={0.28}
            metalness={0.85}
          />
        </mesh>

        {/* Conference Table & Ergonomic Chairs inside Meeting Room */}
        <group position={[-5.1, 0, -4.1]}>
          <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.25, 0.055, 1.12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.28} metalness={0.08} />
          </mesh>
          <mesh position={[-0.7, 0.37, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.18, 0.74, 16]} />
            <meshStandardMaterial
              map={textures.brushedMetal}
              color="#64748b"
              roughness={0.28}
              metalness={0.85}
            />
          </mesh>
          <mesh position={[0.7, 0.37, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.18, 0.74, 16]} />
            <meshStandardMaterial
              map={textures.brushedMetal}
              color="#64748b"
              roughness={0.28}
              metalness={0.85}
            />
          </mesh>
        </group>
        <ErgonomicChair
          position={[-5.6, 0, -5.05]}
          rotationY={0}
          fabricColor="#334155"
          metalTexture={textures.brushedMetal}
        />
        <ErgonomicChair
          position={[-4.6, 0, -5.05]}
          rotationY={0}
          fabricColor="#334155"
          metalTexture={textures.brushedMetal}
        />
        <ErgonomicChair
          position={[-5.6, 0, -3.15]}
          rotationY={Math.PI}
          fabricColor="#334155"
          metalTexture={textures.brushedMetal}
        />
        <ErgonomicChair
          position={[-4.6, 0, -3.15]}
          rotationY={Math.PI}
          fabricColor="#334155"
          metalTexture={textures.brushedMetal}
        />

        {/* Whiteboard mounted on Meeting Room West Wall */}
        <group position={[-7.86, 1.75, -4.1]} rotation={[0, Math.PI / 2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[2.56, 1.36, 0.05]} />
            <meshStandardMaterial
              map={textures.brushedMetal}
              color="#334155"
              roughness={0.3}
              metalness={0.75}
            />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[2.42, 1.22]} />
            <meshStandardMaterial map={textures.whiteboard} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* SARAH'S PM WORKSTATION (Back-Right) */}
      <WorkstationDesk
        position={[4.8, 0, -2.75]}
        rotationY={Math.PI}
        screenTexture={textures.pmScreen}
        deskColor="#d9ba93"
        metalTexture={textures.brushedMetal}
      />
      <ErgonomicChair
        position={[4.8, 0, -3.68]}
        rotationY={0}
        fabricColor="#1e3a8a"
        metalTexture={textures.brushedMetal}
      />

      {/* DAVID'S ENGINEERING WORKSTATION (Front-Left) */}
      <WorkstationDesk
        position={[-4.9, 0, 2.7]}
        rotationY={0}
        screenTexture={textures.engScreen}
        secondaryScreenTexture={textures.secondaryScreen}
        dualMonitor
        deskColor="#cfa97e"
        showTower
        metalTexture={textures.brushedMetal}
      />
      <ErgonomicChair
        position={[-4.9, 0, 3.65]}
        rotationY={Math.PI}
        fabricColor="#115e59"
        metalTexture={textures.brushedMetal}
      />

      {/* INTERN WELCOME HOT DESK (Front-Right) */}
      <WorkstationDesk
        position={[4.8, 0, 2.8]}
        rotationY={Math.PI}
        screenTexture={textures.pmScreen}
        deskColor="#d9ba93"
        metalTexture={textures.brushedMetal}
      />
      <ErgonomicChair
        position={[4.8, 0, 1.92]}
        rotationY={0}
        fabricColor="#334155"
        metalTexture={textures.brushedMetal}
      />

      {/* COFFEE / ESPRESSO BAR & WATER COOLER CORNER (North-Center-Right) */}
      <group position={[1.15, 0, -6.36]}>
        {/* Matte walnut & quartz refreshment counter */}
        <mesh position={[-0.2, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 0.9, 0.72]} />
          <meshStandardMaterial color="#334155" roughness={0.58} metalness={0.12} />
        </mesh>
        <mesh position={[-0.2, 0.925, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.08, 0.05, 0.78]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.22} metalness={0.05} />
        </mesh>
        {/* Commercial stainless espresso machine */}
        <mesh position={[-0.65, 1.13, -0.05]} castShadow>
          <boxGeometry args={[0.42, 0.36, 0.36]} />
          <meshStandardMaterial
            map={textures.brushedMetal}
            color="#cbd5e1"
            roughness={0.22}
            metalness={0.9}
          />
        </mesh>
        {/* Espresso cup tray & ceramic cups */}
        <mesh position={[0.12, 1.0, 0.08]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>
        <mesh position={[0.28, 1.0, 0.04]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>

        {/* Sleek Water Cooler Dispenser next to counter */}
        <group position={[1.08, 0, 0.02]}>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.96, 0.36]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0.72, 0.185]}>
            <boxGeometry args={[0.24, 0.18, 0.02]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.5} />
          </mesh>
          {/* Translucent blue water jug */}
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
