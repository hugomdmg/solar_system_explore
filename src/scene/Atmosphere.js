
import { useMemo, useEffect } from 'react';
import * as THREE from 'three';

export default function Atmosphere({ radius, position = [0, 0, 0], color = '#258bff', intensity = 0.75, thickness = 1.01, sunPosition = [0, 0, 0], mie = 0.25 }) {
    const material = useMemo(() => new THREE.ShaderMaterial({
        uniforms: {
            uSunPosition: { value: new THREE.Vector3(...sunPosition) },
            uAtmosphereColor: { value: new THREE.Color(color) },
            uIntensity: { value: intensity },
            uMie: { value: mie }
        },
        vertexShader: `
            varying vec3 vPos, vNormal;
            void main() {
                vec4 p = modelMatrix * vec4(position, 1.0);
                vPos = p.xyz;
                vNormal = normalize(mat3(modelMatrix) * normal);
                gl_Position = projectionMatrix * viewMatrix * p;
            }
        `,
        fragmentShader: `
            uniform vec3 uSunPosition, uAtmosphereColor;
            uniform float uIntensity, uMie;
            varying vec3 vPos, vNormal;

            void main() {
                vec3 n = normalize(vNormal);
                vec3 v = normalize(cameraPosition - vPos);
                vec3 s = normalize(uSunPosition - vPos);
                float h = pow(1.0 - max(dot(n, v), 0.0), 4.5);
                float d = smoothstep(-0.12, 0.30, dot(n, s));
                float vs = max(dot(v, -s), 0.0);
                float l = d * (0.65 + pow(vs, 2.0) * 0.35);
                float a = clamp(h * (l * 0.48 + d * pow(vs, 12.0) * uMie * 0.45 + 0.015) * uIntensity, 0.0, 0.35);

                gl_FragColor = vec4(uAtmosphereColor * (0.65 + l * 0.5), a);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }
        `,
        side: THREE.DoubleSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    }), [color, intensity, mie, sunPosition]);

    useEffect(() => () => material.dispose(), [material]);

    return radius > 0 ? (
        <mesh position={position} renderOrder={10}>
            <sphereGeometry args={[radius * thickness, 128, 128]} />
            <primitive object={material} attach="material" />
        </mesh>
    ) : null;
}
