const planets = [
    {
        name: 'sun',
        radius: 6.963 * Math.pow(10, 8),
        mass: 1.989 * Math.pow(10, 30),
        position: {
            x: 0,
            y: 0,
            z: 0,
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0
    },
    {
        name: 'mercury',
        radius: 2.439 * Math.pow(10, 6),
        mass: 3.301 * Math.pow(10, 23),
        position: {
            x: 5.791 * Math.pow(10, 10),
            y: 0,
            z: 0,
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0.0001
    },
    {
        name: 'venus',
        radius: 6.052 * Math.pow(10, 6),
        mass: 4.87 * Math.pow(10, 24),
        position: {
            x: 1.08 * Math.pow(10, 11),
            y: 0,
            z: 0
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0.0001
    },
    {
        name: 'earth',
        radius: 6.371 * Math.pow(10, 6),
        mass: 5.972 * Math.pow(10, 24),
        position: {
            x: 1.496 * Math.pow(10, 11),
            y: 0,
            z: 0,
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0.0002
    }, 
    {
        name: 'mars',
        radius: 3.389 * Math.pow(10, 6),
        mass: 6.42 * Math.pow(10, 23),
        position: {
            x: 2.28 * Math.pow(10, 11),
            y: 0,
            z: 0
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0.0005
    }, {
        name: 'jupiter',
        radius: 6.9911 * Math.pow(10, 7),
        mass: 1.9 * Math.pow(10, 27),
        position: {
            x: 7.78 * Math.pow(10, 11),
            y: 0,
            z: 0
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0.0005
    }, {
        name: 'saturn',
        radius: 5.8232 * Math.pow(10, 7),
        mass: 5.68 * Math.pow(10, 26),
        position: {
            x: 1.43 * Math.pow(10, 12),
            y: 0,
            z: 0
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0.0005
    }, {
        name: 'uranus',
        radius: 2.5362 * Math.pow(10, 7),
        mass: 8.68 * Math.pow(10, 25),
        position: {
            x: 2.87 * Math.pow(10, 12),
            y: 0,
            z: 0
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0.0005
    },
    {
        name: 'neptune',
        radius: 2.462 * Math.pow(10, 7),
        mass: 1.024 * Math.pow(10, 26),
        position: {
            x: 4.5 * Math.pow(10, 12),
            y: 0,
            z: 0,
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0.0005
    },
    {
        name: 'pluto',
        radius: 1.188 * Math.pow(10, 6),
        mass: 1.31 * Math.pow(10, 22),
        position: {
            x: 5.9 * Math.pow(10, 12),
            y: 0,
            z: 0,
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        },
        rotation: 0.0005
    },

    // Luna de la Tierra
    {
        name: 'moon',
        parent: 'earth',
        radius: 1.7374e6,
        mass: 7.342e22,
        position: {
            x: 1.496e11,
            y: 0,
            z: 3.844e8
        },
        velocity: { vx: 0, vy: 0, vz: 0 },
        rotation: 0.0001
    },

    // Ío, luna de Júpiter
    {
        name: 'io',
        parent: 'jupiter',
        radius: 1.8216e6,
        mass: 8.9319e22,
        position: {
            x: 7.78e11,
            y: 0,
            z: 4.217e8
        },
        velocity: { vx: 0, vy: 0, vz: 0 },
        rotation: 0.0001
    },

    // Europa, luna de Júpiter
    {
        name: 'europe',
        parent: 'jupiter',
        radius: 1.5608e6,
        mass: 4.8e22,
        position: {
            x: 7.78e11,
            y: 0,
            z: 6.711e8
        },
        velocity: { vx: 0, vy: 0, vz: 0 },
        rotation: 0.0001
    },

    // Titán, luna de Saturno
    {
        name: 'titan',
        parent: 'saturn',
        radius: 2.5747e6,
        mass: 1.3452e23,
        position: {
            x: 1.43e12,
            y: 0,
            z: 1.22187e9
        },
        velocity: { vx: 0, vy: 0, vz: 0 },
        rotation: 0.0001
    }

]

export default planets;

