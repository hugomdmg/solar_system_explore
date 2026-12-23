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
      thickness: 1.035,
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
    atmosphere: {
      color: '#e6ce9e',
      intensity: 0.72,
      thickness: 1.035,
      mie: 0.35
    }
  },
  {
    name: 'uranus',
    radius: 25362000,
    mass: 8.681e25,
    position: { x: 2871000000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0001,
    atmosphere: {
      color: '#83e6e9',
      intensity: 1.0,
      thickness: 1.045,
      mie: 0.3
    }
  },
  {
    name: 'neptune',
    radius: 24622000,
    mass: 1.024e26,
    position: { x: 4495000000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.00011,
    atmosphere: {
      color: '#397bff',
      intensity: 1.1,
      thickness: 1.045,
      mie: 0.35
    }
  },
  {
    name: 'pluto',
    radius: 1188300,
    mass: 1.303e22,
    position: { x: 5906000000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.00001,
    atmosphere: {
      color: '#b7c9dc',
      intensity: 0.12,
      thickness: 1.008,
      mie: 0.05
    }
  },

  // Lunas
  {
    name: 'moon',
    parent: 'earth',
    radius: 1737400,
    mass: 7.342e22,
    position: { x: 149984400000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0000027,
    atmosphere: null
  },
  {
    name: 'io',
    parent: 'jupiter',
    radius: 1821600,
    mass: 8.932e22,
    position: { x: 778922000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.000041,
    atmosphere: null
  },
  {
    name: 'europe',
    parent: 'jupiter',
    radius: 1560800,
    mass: 4.8e22,
    position: { x: 779171000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.000032,
    atmosphere: null
  },
  {
    name: 'titan',
    parent: 'saturn',
    radius: 2574730,
    mass: 1.3452e23,
    position: { x: 1435200000000, y: 0, z: 0 },
    velocity: { vx: 0, vy: 0, vz: 0 },
    rotation: 0.0000046,
    atmosphere: {
      color: '#d99b50',
      intensity: 1.25,
      thickness: 1.065,
      mie: 0.7
    }
  }
];

export default planets;

