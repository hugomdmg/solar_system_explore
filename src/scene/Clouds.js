
import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export function Clouds() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, visibility: { value: 1 } },
    vertexShader: `
      varying vec2 uv0;
      void main() {
        uv0 = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform float time, visibility;
      varying vec2 uv0;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f *= f * (3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float fbm(vec2 p) {
        float v=0., a=.5;
        for(int i=0;i<6;i++){ v+=noise(p)*a; p*=2.; a*=.5; }
        return v;
      }
      void main() {
        vec2 p=uv0*vec2(10.,5.); p.x+=time*.001;
        float fade=1.-smoothstep(.72,1.,abs(uv0.y-.5)*2.);
        float n=fbm(p*3.)*.55+fbm(p*8.)*.3+fbm(p*20.)*.15;
        float alpha=smoothstep(.48,.65,n)*fade*.65*visibility;
        gl_FragColor=vec4(1.,1.,1.,alpha);
      }
    `
  }), []);

  useFrame(({ camera }, delta) => {
    material.uniforms.time.value += delta;
    material.uniforms.visibility.value = THREE.MathUtils.smoothstep(camera.position.length(), 1.8, 2.8);
  });

  return <mesh material={material}><sphereGeometry args={[1.02, 256, 128]} /></mesh>;
}
