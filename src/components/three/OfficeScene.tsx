import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Component, Suspense, useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import { EMPLOYEE_LIST } from '../../data/employees';
import { hasWebGLSupport, isSoftwareGl } from '../../scene/webglCapabilities';
import type { EmployeeId, EmployeeProfile } from '../../types/office';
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
  nearbyEmployeeId: EmployeeId | null;
  onNearbyChange: (id: EmployeeId | null) => void;
  onSelectEmployee: (employee: EmployeeProfile) => void;
}

export function OfficeScene({
  activeEmployeeId,
  nearbyEmployeeId,
  onNearbyChange,
  onSelectEmployee,
}: OfficeSceneProps) {
  const [webglReady] = useState(() => hasWebGLSupport());
  const [contextLost, setContextLost] = useState(false);

  const playerPosRef = useRef(new THREE.Vector3(0.2, 1.65, 4.8));
  const isDraggingRef = useRef(false);

  const handleCreated = useCallback(({ gl }: { gl: THREE.WebGLRenderer }) => {
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.06;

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
      <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-800 p-6">
        <div className="max-w-md bg-white border border-slate-200 rounded-xl p-6 shadow-sm text-center">
          <h2 className="text-lg font-semibold mb-2">3D Viewport Unavailable</h2>
          <p className="text-sm text-slate-600 mb-4">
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
    <div className="w-full h-full relative bg-[#d9e7f5]">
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
        <color attach="background" args={['#cfe2f5']} />
        <fog attach="fog" args={['#dbeafe', 18, 52]} />

        {/* City HDRI reflections with resilient procedural Lightformer fallback */}
        <EnvironmentErrorBoundary>
          <Suspense fallback={<ProceduralCityEnvironmentFallback />}>
            <Environment preset="city" />
          </Suspense>
        </EnvironmentErrorBoundary>

        {/* Architectural daylight rig: cool sky hemisphere + warm window sunlight */}
        <hemisphereLight args={['#e0f2fe', '#c7b299', 0.72]} />
        <directionalLight
          position={[6, 10, -8]}
          intensity={1.65}
          color="#fff7ed"
          castShadow={!isSoftwareGl}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={28}
          shadow-camera-left={-11}
          shadow-camera-right={11}
          shadow-camera-top={11}
          shadow-camera-bottom={-11}
          shadow-bias={-0.0005}
          shadow-normalBias={0.02}
        />
        {/* Soft interior ceiling fill */}
        <pointLight position={[0, 3.2, 1.5]} intensity={0.65} distance={16} color="#fffaf0" />
        <pointLight position={[5.5, 2.8, 0.1]} intensity={0.45} distance={10} color="#e0f2fe" />

        {/* Grounded contact shadows on oak floor */}
        <ContactShadows
          position={[0, 0.005, 0]}
          opacity={0.38}
          scale={18}
          blur={2.2}
          far={3.5}
          resolution={256}
          frames={1}
        />

        <FirstPersonController
          playerPosRef={playerPosRef}
          isDraggingRef={isDraggingRef}
          onNearbyChange={onNearbyChange}
        />

        <OfficeEnvironment />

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
      </Canvas>
    </div>
  );
}
