
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

function Marker({
    x,
    y,
    color,
    label,
    opacity = 1,
    shape = 'circle'
}) {
    return (
        <g opacity={opacity}>
            {shape === 'diamond' ? (
                <path
                    d={`M ${x} ${y - 7} L ${x + 7} ${y} L ${x} ${y + 7} L ${x - 7} ${y} Z`}
                    fill="#17212b"
                    stroke={color}
                    strokeWidth="2"
                />
            ) : (
                <circle
                    cx={x}
                    cy={y}
                    r="7"
                    fill="#17212b"
                    stroke={color}
                    strokeWidth="2"
                />
            )}

            <path
                d={`M ${x - 4} ${y} L ${x + 4} ${y} M ${x} ${y - 4} L ${x} ${y + 4}`}
                stroke={color}
                strokeWidth="1.5"
            />

            <text
                x={x + 10}
                y={y - 8}
                fill={color}
                fontSize="10"
                fontWeight="bold"
                stroke="#101820"
                strokeWidth="2.5"
                paintOrder="stroke"
            >
                {label}
            </text>
        </g>
    );
}

export default function NavBall({
    upLocal,
    progradeLocal,
    targetLocal,
    referenceName = 'SPACE'
}) {
    const canvasRef = useRef(null);
    const rendererRef = useRef(null);
    const materialRef = useRef(null);
    const sceneRef = useRef(null);
    const cameraRef = useRef(null);

    const size = 210;
    const center = size / 2;
    const radius = 83;

    const normalize = v => {
        const length = Math.hypot(v.x, v.y, v.z);

        if (length < 0.000001) {
            return { x: 0, y: 1, z: 0 };
        }

        return {
            x: v.x / length,
            y: v.y / length,
            z: v.z / length
        };
    };

    const up = normalize(
        upLocal || { x: 0, y: 1, z: 0 }
    );

    const prograde = progradeLocal
        ? normalize(progradeLocal)
        : { x: 0, y: 0, z: 0 };

    const target = targetLocal
        ? normalize(targetLocal)
        : { x: 0, y: 0, z: 0 };

    // --------------------------------------------------
    // PROYECCIÓN DE DIRECCIONES
    // X = profundidad
    // Y = vertical
    // Z = lateral
    // --------------------------------------------------

    const project = vector => {
        const v = normalize(vector);

        return {
            x: center + v.z * radius,
            y: center - v.y * radius,
            depth: v.x
        };
    };

    const pro = project(prograde);

    const retro = project({
        x: -prograde.x,
        y: -prograde.y,
        z: -prograde.z
    });

    const targetPosition = project(target);

    // --------------------------------------------------
    // CREACIÓN DEL RENDERER THREE.JS
    // --------------------------------------------------

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas) return;

        const renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance'
        });

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 2)
        );

        renderer.setSize(size, size, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const scene = new THREE.Scene();

        const camera = new THREE.OrthographicCamera(
            -1.08,
            1.08,
            1.08,
            -1.08,
            0.1,
            10
        );

        // La cámara mira desde +X.
        camera.position.set(3, 0, 0);
        camera.up.set(0, 1, 0);
        camera.lookAt(0, 0, 0);

        const geometry = new THREE.SphereGeometry(
            0.95,
            128,
            128
        );

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uUp: {
                    value: new THREE.Vector3(0, 1, 0)
                },
                uGridRotation: {
                    value: new THREE.Matrix4()
                }
            },

            vertexShader: `
                varying vec3 vLocalNormal;

                void main() {
                    vLocalNormal = normalize(normal);

                    gl_Position =
                        projectionMatrix *
                        modelViewMatrix *
                        vec4(position, 1.0);
                }
            `,

            fragmentShader: `
                uniform vec3 uUp;
                uniform mat4 uGridRotation;

                varying vec3 vLocalNormal;

                float lineMask(float value, float width) {
                    float d = abs(value);

                    return 1.0 - smoothstep(
                        width,
                        width + fwidth(value) * 1.5,
                        d
                    );
                }

                void main() {
                    vec3 n = normalize(vLocalNormal);
                    vec3 up = normalize(uUp);

                    // ----------------------------------
                    // HEMISFERIOS
                    // ----------------------------------

                    float horizon = dot(n, up);

                    vec3 blue = vec3(0.12, 0.40, 0.67);
                    vec3 orange = vec3(0.82, 0.34, 0.10);

                    vec3 color = mix(
                        orange,
                        blue,
                        smoothstep(-0.025, 0.025, horizon)
                    );

                    // ----------------------------------
                    // CUADRÍCULA ESFÉRICA
                    // ----------------------------------

                    vec3 gridNormal = normalize(
                        (uGridRotation * vec4(n, 0.0)).xyz
                    );

                    float latitude = asin(
                        clamp(gridNormal.y, -1.0, 1.0)
                    );

                    float longitude = atan(
                        gridNormal.z,
                        gridNormal.x
                    );

                    // Líneas cada 10 grados.
                    float lat10 = abs(sin(latitude * 18.0));
                    float lon10 = abs(sin(longitude * 18.0));

                    float latGrid = lineMask(lat10, 0.035);
                    float lonGrid = lineMask(lon10, 0.035);

                    // Líneas principales cada 30 grados.
                    float lat30 = abs(sin(latitude * 6.0));
                    float lon30 = abs(sin(longitude * 6.0));

                    float latMajor = lineMask(lat30, 0.035);
                    float lonMajor = lineMask(lon30, 0.035);

                    // Ecuador y meridiano principal.
                    float equator = lineMask(
                        gridNormal.y,
                        0.018
                    );

                    float meridian = lineMask(
                        gridNormal.z,
                        0.018
                    );

                    // Contraste de la cuadrícula.
                    float grid = max(latGrid, lonGrid) * 0.35;
                    float major = max(latMajor, lonMajor) * 0.48;

                    color = mix(
                        color,
                        vec3(0.78, 0.88, 0.96),
                        grid
                    );

                    color = mix(
                        color,
                        vec3(0.94, 0.96, 1.0),
                        major
                    );

                    color = mix(
                        color,
                        vec3(1.0),
                        max(equator, meridian) * 0.45
                    );

                    // ----------------------------------
                    // LÍNEA DEL HORIZONTE
                    // ----------------------------------

                    float horizonLine =
                        1.0 - smoothstep(
                            0.0,
                            0.025,
                            abs(horizon)
                        );

                    color = mix(
                        color,
                        vec3(1.0, 0.96, 0.83),
                        horizonLine * 0.9
                    );

                    // ----------------------------------
                    // ILUMINACIÓN ESFÉRICA
                    // ----------------------------------

                    vec3 lightDirection = normalize(
                        vec3(1.0, 0.65, 0.8)
                    );

                    float light = 0.62 +
                        0.38 * max(
                            dot(n, lightDirection),
                            0.0
                        );

                    color *= light;

                    // Oscurecimiento del borde.
                    float edge = smoothstep(
                        0.2,
                        1.0,
                        length(n.yz)
                    );

                    color *= 1.0 - edge * 0.25;

                    gl_FragColor = vec4(color, 1.0);
                }
            `,

            side: THREE.FrontSide
        });

        const sphere = new THREE.Mesh(geometry, material);
        scene.add(sphere);

        rendererRef.current = renderer;
        materialRef.current = material;
        sceneRef.current = scene;
        cameraRef.current = camera;

        renderer.render(scene, camera);

        return () => {
            geometry.dispose();
            material.dispose();
            renderer.dispose();

            rendererRef.current = null;
            materialRef.current = null;
            sceneRef.current = null;
            cameraRef.current = null;
        };
    }, []);

    // --------------------------------------------------
    // ACTUALIZAR ORIENTACIÓN DE LA ESFERA
    // --------------------------------------------------

    useEffect(() => {
        if (
            !materialRef.current ||
            !rendererRef.current
        ) {
            return;
        }

        const upVector = new THREE.Vector3(
            up.x,
            up.y,
            up.z
        ).normalize();

        // Elegimos un eje de referencia estable para
        // evitar que la cuadrícula gire arbitrariamente.
        const reference = Math.abs(upVector.y) > 0.99
            ? new THREE.Vector3(0, 0, 1)
            : new THREE.Vector3(0, 1, 0);

        // Construimos una base ortonormal:
        // Y = up, X y Z = ejes tangentes.
        const east = new THREE.Vector3()
            .crossVectors(reference, upVector)
            .normalize();

        const north = new THREE.Vector3()
            .crossVectors(upVector, east)
            .normalize();

        const basis = new THREE.Matrix4();

        basis.makeBasis(east, upVector, north);

        materialRef.current.uniforms.uUp.value.copy(
            upVector
        );

        materialRef.current.uniforms.uGridRotation.value
            .copy(basis)
            .transpose();

        rendererRef.current.render(
            sceneRef.current,
            cameraRef.current
        );
    }, [up.x, up.y, up.z]);

    // --------------------------------------------------
    // INTERFAZ
    // --------------------------------------------------

    return (
        <div
            style={{
                width: size,
                color: 'white',
                fontFamily: 'monospace',
                textAlign: 'center',
                pointerEvents: 'none',
                filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.7))'
            }}
        >
            <div
                style={{
                    width: size,
                    height: size,
                    position: 'relative'
                }}
            >
                <canvas
                    ref={canvasRef}
                    width={size}
                    height={size}
                    style={{
                        position: 'absolute',
                        inset: 0,
                        width: size,
                        height: size
                    }}
                />

                <svg
                    width={size}
                    height={size}
                    viewBox={`0 0 ${size} ${size}`}
                    style={{
                        position: 'absolute',
                        inset: 0,
                        overflow: 'visible'
                    }}
                >
                    <defs>
                        <clipPath id="navball-circle">
                            <circle
                                cx={center}
                                cy={center}
                                r={radius}
                            />
                        </clipPath>
                    </defs>

                    {/* Borde de la esfera */}
                    <circle
                        cx={center}
                        cy={center}
                        r={radius}
                        fill="none"
                        stroke="#dce8f5"
                        strokeWidth="2"
                    />

                    {/* Marcadores */}
                    <g clipPath="url(#navball-circle)">
                        {Math.hypot(
                            prograde.x,
                            prograde.y,
                            prograde.z
                        ) > 0.001 && (
                            <>
                                <Marker
                                    {...pro}
                                    color="#ffe45c"
                                    label="P"
                                    opacity={
                                        pro.depth >= 0 ? 1 : 0.4
                                    }
                                />

                                <Marker
                                    {...retro}
                                    color="#ff6666"
                                    label="R"
                                    opacity={
                                        retro.depth >= 0 ? 1 : 0.4
                                    }
                                />
                            </>
                        )}

                        {Math.hypot(
                            target.x,
                            target.y,
                            target.z
                        ) > 0.001 && (
                            <Marker
                                {...targetPosition}
                                color="#65ff9a"
                                label="T"
                                shape="diamond"
                                opacity={
                                    targetPosition.depth >= 0
                                        ? 1
                                        : 0.4
                                }
                            />
                        )}
                    </g>

                    {/* Graduaciones exteriores cada 5 grados */}
                    {Array.from(
                        { length: 72 },
                        (_, i) => {
                            const angle =
                                (i * 5 - 90) * Math.PI / 180;

                            const major = i % 6 === 0;
                            const medium = i % 3 === 0;

                            const inner = radius + 1;

                            const outer = radius + (
                                major ? 11 : medium ? 8 : 5
                            );

                            return (
                                <line
                                    key={i}
                                    x1={
                                        center +
                                        Math.cos(angle) * inner
                                    }
                                    y1={
                                        center +
                                        Math.sin(angle) * inner
                                    }
                                    x2={
                                        center +
                                        Math.cos(angle) * outer
                                    }
                                    y2={
                                        center +
                                        Math.sin(angle) * outer
                                    }
                                    stroke="#dce8f5"
                                    strokeWidth={
                                        major ? 1.8 : 1
                                    }
                                />
                            );
                        }
                    )}

                    {/* Indicador fijo de morro */}
                    <path
                        d={`
                            M ${center - 10} ${center - radius - 12}
                            L ${center} ${center - radius + 5}
                            L ${center + 10} ${center - radius - 12}
                        `}
                        fill="none"
                        stroke="white"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                    />

                    <circle
                        cx={center}
                        cy={center}
                        r="3"
                        fill="white"
                    />
                </svg>
            </div>

            <div
                style={{
                    display: 'flex',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: 9,
                    marginTop: 6,
                    fontSize: 9
                }}
            >
                <span style={{ color: '#ffe45c' }}>
                    P PRO
                </span>

                <span style={{ color: '#ff6666' }}>
                    R RETRO
                </span>

                <span style={{ color: '#65ff9a' }}>
                    T TARGET
                </span>
            </div>
        </div>
    );
}
