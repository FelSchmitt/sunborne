import { ParticleConfig } from '@/app/types'
import { AdditiveBlending } from 'three'



export const fire: ParticleConfig = {
    emitter: {
        position: [0, 14, 18],
        dimensions: [4, 4, 4],
        max_lifetime: 500,
        radius: 2,
        rate: 2,
        shape: 'sphere',
        surface_only: false
    },

    particles: {
        color: '#ff6000',
        opacity: 0.5,
        initial_speed: [0, 0, 0],
        max_lifetime: 30,
        blend: 1,
        size: 0.7
    },

    forces: [
        {
            position: [0, 14, 18],
            dimensions: [5, 5, 5],
            shape: 'sphere',
            point_direction: [1.57, 1.57],
            point_position: [0, 0, 0],
            radius: 3,
            relative: false,
            strength: 0.01,
            type: 'parallel'
        }
    ]
}