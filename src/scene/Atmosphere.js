
import { useMemo, useEffect } from 'react';
import * as THREE from 'three';

const Atmosphere = ({
    radius,
    position = [0, 0, 0],
    color = '#258bff',
    intensity = 0.75,
    thickness = 1.01,
    sunPosition = [0, 0, 0],
    mie = 0.25
}) => {

    const material = useMemo(() => {

        return new THREE.ShaderMaterial({

            uniforms: {
                uSunPosition: {
                    value: new THREE.Vector3(...sunPosition)
                },
                uAtmosphereColor: {
                    value: new THREE.Color(color)
                },
                uIntensity: {
                    value: intensity
                },
                uMie: {
                    value: mie
                }
            },

            vertexShader: `
                varying vec3 vWorldPosition;
                varying vec3 vNormal;

                void main() {
                    vec4 worldPosition =
                        modelMatrix * vec4(position, 1.0);

                    vWorldPosition = worldPosition.xyz;

                    vNormal = normalize(
                        mat3(modelMatrix) * normal
                    );

                    gl_Position =
                        projectionMatrix *
                        viewMatrix *
                        worldPosition;
                }
            `,

            fragmentShader: `
                uniform vec3 uSunPosition;
                uniform vec3 uAtmosphereColor;
                uniform float uIntensity;
                uniform float uMie;

                varying vec3 vWorldPosition;
                varying vec3 vNormal;

                void main() {

                    vec3 normal = normalize(vNormal);

                    vec3 viewDirection = normalize(
                        cameraPosition - vWorldPosition
                    );

                    vec3 sunDirection = normalize(
                        uSunPosition - vWorldPosition
                    );

                    float NdotV = max(
                        dot(normal, viewDirection), 0.0
                    );

                    float NdotL = dot(normal, sunDirection);

                    // Borde atmosférico más fino y controlado
                    float fresnel = 1.0 - NdotV;

                    float horizon = pow(
                        fresnel,
                        4.5
                    );

                    // Evita iluminar demasiado el lado nocturno
                    float daylight = smoothstep(
                        -0.12,
                        0.30,
                        NdotL
                    );

                    // Dispersión Rayleigh
                    float viewSun = max(
                        dot(viewDirection, -sunDirection),
                        0.0
                    );

                    float rayleigh = pow(viewSun, 2.0);

                    // Dispersión Mie
                    float mieScattering = pow(
                        viewSun,
                        12.0
                    );

                    float atmosphereLight =
                        daylight *
                        (0.65 + rayleigh * 0.35);

                    float scattering =
                        horizon * atmosphereLight;

                    float mieEffect =
                        horizon *
                        daylight *
                        mieScattering *
                        uMie;

                    // Halo nocturno muy tenue
                    float nightGlow =
                        horizon * 0.015;

                    float alpha = (
                        scattering * 0.48 +
                        mieEffect * 0.45 +
                        nightGlow
                    ) * uIntensity;

alpha = clamp(alpha, 0.0, 0.35);
                    vec3 finalColor = uAtmosphereColor;

                    finalColor *=
                        0.65 + atmosphereLight * 0.5;

                    gl_FragColor = vec4(
                        finalColor,
                        alpha
                    );

                    #include <tonemapping_fragment>
                    #include <colorspace_fragment>
                }
            `,

            side: THREE.DoubleSide,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            depthTest: true,
        });

    }, [color, intensity, mie, sunPosition]);

    useEffect(() => {
        return () => material.dispose();
    }, [material]);

    if (!radius || radius <= 0) return null;

    return (
        <mesh
            position={position}
            renderOrder={10}
            frustumCulled={true}
        >
            <sphereGeometry
                args={[radius * thickness, 128, 128]}
            />

            <primitive
                object={material}
                attach="material"
            />
        </mesh>
    );
};

export default Atmosphere;
