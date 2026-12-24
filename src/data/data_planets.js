const planets = [
  {
    name: 'sun',
    radius: 696340000,
    mass: 1.989e30,
    position: { x: 0, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0,
    atmosphere: null
  },
  {
    name: 'mercury',
    radius: 2439700,
    mass: 3.301e23,
    position: { x: 57900000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.000001,
    atmosphere: null
  },
  {
    name: 'venus',
    radius: 6051800,
    mass: 4.867e24,
    position: { x: 108200000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0000005,
    atmosphere: {
      color: '#e8b66b',
      intensity: 1.15,
      thickness: 1.055,
      mie: 0.65
    }
  },
  {
    name: 'earth',
    radius: 6371000,
    mass: 5.972e24,
    position: { x: 149600000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0000729,
    atmosphere: {
      color: '#398dff',
      intensity: 1.15,
      thickness: 1.025,
      mie: 0.25
    }
  },
  {
    name: 'mars',
    radius: 3389500,
    mass: 6.417e23,
    position: { x: 227900000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0000708,
    atmosphere: {
      color: '#d98765',
      intensity: 0.42,
      thickness: 1.018,
      mie: 0.12
    }
  },
  {
    name: 'jupiter',
    radius: 69911000,
    mass: 1.898e27,
    position: { x: 778500000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.000175,
    atmosphere: {
      color: '#d9b18b',
      intensity: 0.75,
      thickness: 1.02,
      mie: 0.4
    }
  },
  {
    name: 'saturn',
    radius: 58232000,
    mass: 5.683e26,
    position: { x: 1434000000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.00016,
    atmosphere: null
  },
  {
    name: 'uranus',
    radius: 25362000,
    mass: 8.681e25,
    position: { x: 2871000000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0001,
    atmosphere: null
  },
  {
    name: 'neptune',
    radius: 24622000,
    mass: 1.024e26,
    position: { x: 4495000000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.00011,
    atmosphere: null
  },
  {
    name: 'pluto',
    radius: 1188300,
    mass: 1.303e22,
    position: { x: 5906000000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.00001,
    atmosphere: null
  },

  // Lunas
{
  name: 'moon',
  parent: 'earth',
  radius: 1737400,
  mass: 7.342e22,
  position: {
    x: 149984400000,
    y: 0,
    z: 6000000
  },
  velocity: { vx: 0, vy: 0, vz: 0 },
  rotation: 0.0000027,
  atmosphere: null
},
  {
    name: 'io',
    parent: 'jupiter',
    radius: 1821600,
    mass: 8.932e22,
    position: { x: 778201000000, y: 0, z: 299000000 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.000041,
    atmosphere: null
  },
  {
    name: 'europe',
    parent: 'jupiter',
    radius: 1560800,
    mass: 4.8e22,
    position: { x: 778026000000, y: 0, z: 474000000 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.000032,
    atmosphere: null
  },
    {
    name: 'ganymede',
    parent: 'jupiter',
    radius: 2634100,
    mass: 1.4819e23,
    position: { x: 778500000000, y: 0, z: 1070400000 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0000249,
    atmosphere: {
      color: '#b8aaa0',
      intensity: 0.12,
      thickness: 1.002,
      mie: 0.02
    }
  },
  {
    name: 'callisto',
    parent: 'jupiter',
    radius: 2410300,
    mass: 1.0759e23,
    position: { x: 778500000000, y: 0, z: 1882700000 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0000153,
    atmosphere: null
  },
  {
    name: 'enceladus',
    parent: 'saturn',
    radius: 252100,
    mass: 1.0802e20,
    position: { x: 1434000000000, y: 0, z: 237950000 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.000053,
    atmosphere: null
  },
  {
    name: 'titan',
    parent: 'saturn',
    radius: 2574730,
    mass: 1.3452e23,
    position: { x: 1433151000000, y: 0, z: 849000000 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0000046,
    atmosphere: null
  }
];

export default planets;

