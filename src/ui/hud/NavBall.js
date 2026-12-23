
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const SIZE = 210, C = 105, R = 83;
const COLORS = ['#ffe45c', '#ff6666', '#65ff9a'];

function Marker({ v, label, diamond = false }) {
    const x = C + v.z * R, y = C - v.y * R;
    const color = COLORS[label];
    return <g opacity={v.x >= 0 ? 1 : .4}>
        {diamond
            ? <path d={`M${x} ${y - 7}l7 7-7 7-7-7z`} fill="#17212b" stroke={color} />
            : <circle cx={x} cy={y} r="7" fill="#17212b" stroke={color} />}
        <path d={`M${x - 4} ${y}h8 M${x} ${y - 4}v8`} stroke={color} />
        <text x={x + 10} y={y - 8} fill={color} fontSize="10"
            stroke="#101820" strokeWidth="2.5" paintOrder="stroke">
            {['P', 'R', 'T'][label]}
        </text>
    </g>;
}

export default function NavBall({ upLocal, progradeLocal, targetLocal }) {
    const canvas = useRef(null), refs = useRef({});
    const up = useMemo(
        () => upLocal || { x: 0, y: 1, z: 0 },
        [upLocal]
    );
    const norm = v => {
        const l = Math.hypot(v.x, v.y, v.z) || 1;
        return new THREE.Vector3(v.x / l, v.y / l, v.z / l);
    };

    useEffect(() => {
        const renderer = new THREE.WebGLRenderer({
            canvas: canvas.current, alpha: true, antialias: true
        });
        renderer.setSize(SIZE, SIZE, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1.08, 1.08, 1.08, -1.08, .1, 10);
        camera.position.set(3, 0, 0);
        camera.lookAt(0, 0, 0);

        const geometry = new THREE.SphereGeometry(.95, 96, 96);
        const material = new THREE.ShaderMaterial({
            uniforms: {
                uUp: { value: new THREE.Vector3(0, 1, 0) },
                uGrid: { value: new THREE.Matrix4() }
            },
            vertexShader: `
                varying vec3 n;
                void main() {
                    n=normalize(normal);
                    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
                }
            `,
            fragmentShader: `
                uniform vec3 uUp;
                uniform mat4 uGrid;
                varying vec3 n;

                float line(float v,float w) {
                    return 1.-smoothstep(w,w+fwidth(v)*1.5,abs(v));
                }

                void main() {
                    vec3 p=normalize(n), q=normalize((uGrid*vec4(p,0.)).xyz);
                    float h=dot(p,normalize(uUp));
                    float lat=asin(clamp(q.y,-1.,1.)), lon=atan(q.z,q.x);
                    vec3 c=mix(vec3(.12,.4,.67),vec3(.82,.34,.1),smoothstep(-.025,.025,h));
                    float grid=max(line(sin(lat*18.),.035),line(sin(lon*18.),.035))*.35;
                    float major=max(line(sin(lat*6.),.035),line(sin(lon*6.),.035))*.48;
                    float axis=max(line(q.y,.018),line(q.z,.018))*.45;
                    c=mix(c,vec3(.78,.88,.96),grid);
                    c=mix(c,vec3(.94,.96,1.),major);
                    c=mix(c,vec3(1.),axis);
                    c=mix(c,vec3(1.,.96,.83), (1.-smoothstep(0.,.025,abs(h)))*.9);
                    c*=.62+.38*max(dot(p,normalize(vec3(1.,.65,.8))),0.);
                    c*=1.-smoothstep(.2,1.,length(p.yz))*.25;
                    gl_FragColor=vec4(c,1.);
                }
            `
        });

        scene.add(new THREE.Mesh(geometry, material));
        refs.current = { renderer, scene, camera, material };
        renderer.render(scene, camera);

        return () => {
            geometry.dispose();
            material.dispose();
            renderer.dispose();
            refs.current = {};
        };
    }, []);

    useEffect(() => {
        const { renderer, scene, camera, material } = refs.current;
        if (!renderer) return;

        const u = norm(up).negate();
        const ref = Math.abs(u.y) > .99
            ? new THREE.Vector3(0, 0, 1)
            : new THREE.Vector3(0, 1, 0);
        const east = new THREE.Vector3().crossVectors(u, ref).normalize();
        const north = new THREE.Vector3().crossVectors(u, east).normalize();

        material.uniforms.uUp.value.copy(u);
        material.uniforms.uGrid.value.makeBasis(east, u, north).transpose();
        renderer.render(scene, camera);
    }, [up]);

    const pro = progradeLocal && norm(progradeLocal);
    const markers = [
        pro && { v: pro, label: 0 },
        pro && { v: pro.clone().negate(), label: 1 },
        targetLocal && { v: norm(targetLocal), label: 2, diamond: true }
    ];

    return <div style={{
        width: SIZE, color: 'white', textAlign: 'center',
        fontFamily: 'monospace', pointerEvents: 'none',
        filter: 'drop-shadow(0 4px 12px #000b)'
    }}>
        <div style={{ position: 'relative', width: SIZE, height: SIZE }}>
            <canvas ref={canvas} width={SIZE} height={SIZE}
                style={{ width: SIZE, height: SIZE }} />
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`}
                style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
                <defs>
                    <clipPath id="navball">
                        <circle cx={C} cy={C} r={R} />
                    </clipPath>
                </defs>
                <circle cx={C} cy={C} r={R} fill="none" stroke="#dce8f5" strokeWidth="2" />
                <g clipPath="url(#navball)">
                    {markers.map((m, i) => m && <Marker key={i} {...m} />)}
                </g>
                {Array.from({ length: 72 }, (_, i) => {
                    const a = (i * 5 - 90) * Math.PI / 180;
                    const r = R + 1, outer = R + (i % 6 === 0 ? 11 : i % 3 === 0 ? 8 : 5);
                    return <line key={i}
                        x1={C + Math.cos(a) * r} y1={C + Math.sin(a) * r}
                        x2={C + Math.cos(a) * outer} y2={C + Math.sin(a) * outer}
                        stroke="#dce8f5" strokeWidth={i % 6 === 0 ? 1.8 : 1} />;
                })}
                <path d={`M${C - 10} ${C - R - 12}L${C} ${C - R + 5}L${C + 10} ${C - R - 12}`}
                    fill="none" stroke="white" strokeWidth="2.5" />
                <circle cx={C} cy={C} r="3" fill="white" />
            </svg>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 9, fontSize: 9 }}>
            {['P PRO', 'R RETRO', 'T TARGET'].map((v, i) =>
                <span key={v} style={{ color: COLORS[i] }}>{v}</span>
            )}
        </div>
    </div>;
}
