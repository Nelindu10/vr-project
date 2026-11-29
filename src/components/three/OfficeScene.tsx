import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Component, Suspense, useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import { BACKGROUND_NPCS } from '../../data/backgroundNpcs';
import { EMPLOYEE_LIST } from '../../data/employees';
import { hasWebGLSupport, isSoftwareGl } from '../../scene/webglCapabilities';
import type {
  BackgroundNpcProfile,
  EmployeeId,
  EmployeeProfile,
  NearbyTarget,
} from '../../types/office';
import { BackgroundNpcAvatar } from './BackgroundNpcAvatar';
import { EmployeeAvatar } from './EmployeeAvatar';
import { FirstPersonController } from './FirstPersonController';
import { OfficeEnvironment } from './OfficeEnvironment';

function ProceduralCityEnvironmentFallback() {
  return (
    <Environment resolution={256} frames={1}>
      <group rotation={[-Math.PI / 3, 0, 1]}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#fff7ed"
          position={[0, 8, -4]}
          scale={[14, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#bae6fd"
          position={[-8, 3, 2]}
          scale={[10, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#e2e8f0"
          position={[8, 2, 0]}
          scale={[10, 4, 1]}
        />
      </group>
    </Environment>
  );
}

class EnvironmentErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <ProceduralCityEnvironmentFallback />;
    }
    return this.props.children;
  }
}

interface OfficeSceneProps {
  activeEmployeeId: EmployeeId | null;
  nearbyTarget: NearbyTarget | null;
  onNearbyChange: (target: NearbyTarget | null) => void;
  onProximityGreet: (target: NearbyTarget) => void;
  onSelectEmployee: (employee: EmployeeProfile) => void;
  onSelectBackgroundNpc: (npc: BackgroundNpcProfile) => void;
}

export function OfficeScene({
  activeEmployeeId,
  nearbyTarget,
  onNearbyChange,
  onProximityGreet,
  onSelectEmployee,
  onSelectBackgroundNpc,
}: OfficeSceneProps) {
  const [webglReady] = useState(() => hasWebGLSupport());
  const [contextLost, setContextLost] = useState(false);

  const playerPosRef = useRef(new THREE.Vector3(0.2, 1.65, 4.8));
  const npcPositionsRef = useRef<Record<string, { x: number; z: number }>>({});
  const isDraggingRef = useRef(false);

  const nearbyEmployeeId = nearbyTarget?.kind === 'employee' ? nearbyTarget.employee.id : null;
  const nearbyNpcId = nearbyTarget?.kind === 'npc' ? nearbyTarget.npc.id : null;

  const handleCreated = useCallback(({ gl }: { gl: THREE.WebGLRenderer }) => {
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.08;

    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      setContextLost(true);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      setContextLost(false);
    });
  }, []);

  if (!webglReady || contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-950 text-slate-100 p-6">
        <div className="max-w-md bg-slate-900 border border-white/15 rounded-xl p-6 shadow-xl text-center">
          <h2 className="text-lg font-semibold mb-2">3D Viewport Unavailable</h2>
          <p className="text-sm text-slate-300 mb-4">
            WebGL rendering could not be initialized in this browser session. You can still interview Sarah and David directly using the buttons below.
          </p>
          <div className="flex items-center justify-center gap-3">
            {EMPLOYEE_LIST.map((emp) => (
              <button
                key={emp.id}
                type="button"
                onClick={() => onSelectEmployee(emp)}
                className="px-4 py-2 text-sm font-medium text-white rounded-lg cursor-pointer"
                style={{ backgroundColor: emp.accentHex }}
              >
                Talk to {emp.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative bg-[#111827]">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ fov: 62, near: 0.1, far: 80 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        }}
        onCreated={handleCreated}
      >
        <color attach="background" args={['#c8daec']} />
        <fog attach="fog" args={['#cddceb', 15, 48]} />

        {/* City HDRI reflections with resilient procedural Lightformer fallback */}
        <EnvironmentErrorBoundary>
          <Suspense fallback={<ProceduralCityEnvironmentFallback />}>
            <Environment preset="city" />
          </Suspense>
        </EnvironmentErrorBoundary>

        {/* Industrial Studio Daylight Rig: cool loft ambient + warm diagonal factory window sunlight */}
        <hemisphereLight args={['#dbeafe', '#334155', 0.68]} />
        <directionalLight
          position={[-9.5, 9.2, -4.5]}
          intensity={1.75}
          color="#fff7ed"
          castShadow={!isSoftwareGl}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={30}
          shadow-camera-left={-11}
          shadow-camera-right={11}
          shadow-camera-top={11}
          shadow-camera-bottom={-11}
          shadow-bias={-0.0005}
          shadow-normalBias={0.02}
        />
        {/* Suspended linear LED studio fill lights */}
        <pointLight position={[0, 3.0, -0.4]} intensity={0.75} distance={15} color="#f8fafc" />
        <pointLight position={[-4.8, 3.0, 3.3]} intensity={0.45} distance={10} color="#fffaf0" />
        <pointLight position={[4.8, 3.0, 3.3]} intensity={0.45} distance={10} color="#e0f2fe" />

        {/* Grounded contact shadows on oak floor */}
        <ContactShadows
          position={[0, 0.005, 0]}
          opacity={0.42}
          scale={18}
          blur={2.1}
          far={3.5}
          resolution={256}
          frames={1}
        />

        <FirstPersonController
          playerPosRef={playerPosRef}
          npcPositionsRef={npcPositionsRef}
          isDraggingRef={isDraggingRef}
          onNearbyChange={onNearbyChange}
          onProximityGreet={onProximityGreet}
        />

        <OfficeEnvironment
          seatedNpcs={BACKGROUND_NPCS.filter((npc) => npc.mode === 'seated')}
          meetingNpcs={BACKGROUND_NPCS.filter(
            (npc) => npc.mode === 'presenting' || npc.mode === 'meeting-seated',
          )}
          nearbyNpcId={nearbyNpcId}
          playerPosRef={playerPosRef}
          npcPositionsRef={npcPositionsRef}
          isDraggingRef={isDraggingRef}
          onSelectBackgroundNpc={onSelectBackgroundNpc}
        />

        {EMPLOYEE_LIST.map((emp) => (
          <EmployeeAvatar
            key={emp.id}
            employee={emp}
            isNearby={nearbyEmployeeId === emp.id}
            isActive={activeEmployeeId === emp.id}
            playerPosRef={playerPosRef}
            isDraggingRef={isDraggingRef}
            onSelect={onSelectEmployee}
          />
        ))}

        {BACKGROUND_NPCS.filter((npc) => npc.mode === 'walking').map((npc, idx) => (
          <BackgroundNpcAvatar
            key={npc.id}
            profile={npc}
            index={idx + 3}
            isNearby={nearbyNpcId === npc.id}
            playerPosRef={playerPosRef}
            npcPositionsRef={npcPositionsRef}
            isDraggingRef={isDraggingRef}
            onSelect={onSelectBackgroundNpc}
          />
        ))}
      </Canvas>
    </div>
  );
}
