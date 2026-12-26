import { ParticleConfig, EmitterForce } from '../types'
import { Scene, Object3D, TextureLoader, BufferGeometry, BufferAttribute, PointsMaterial, Points } from 'three'



export class ParticleEmitter {
    expired: boolean
    position: [number, number, number]
    dimensions: [number, number, number]
    radius: number
    shape: 'sphere' | 'box'
    surface_only: boolean
    max_lifetime: number
    current_lifetime: number
    rate: number
    geometry: BufferGeometry
    object: Object3D
    tag: string

    particles: {
        positions: Float32Array
        velocities: Float32Array
        lifetimes: Float32Array
        max_lifetimes: Float32Array
        sizes: Float32Array
        size: number
        initial_velocity: [number, number, number]
    }

    forces: EmitterForce[]



    constructor(config: ParticleConfig, scene: Scene, textureLoader: TextureLoader) {
        this.expired = false
        this.position = config.emitter.position
        this.dimensions = config.emitter.dimensions
        this.radius = config.emitter.radius
        this.shape = config.emitter.shape
        this.surface_only = config.emitter.surface_only
        this.max_lifetime = config.emitter.max_lifetime
        this.current_lifetime = 0
        this.rate = config.emitter.rate
        this.geometry = new BufferGeometry()
        this.tag = config.emitter.tag ?? 'generic'

        const particleCount = config.particles.max_lifetime * config.emitter.rate

        this.particles = {
            positions: new Float32Array(particleCount * 3),
            velocities: new Float32Array(particleCount * 3),
            lifetimes: new Float32Array(particleCount),
            max_lifetimes: new Float32Array(particleCount),
            sizes: new Float32Array(particleCount),
            size: config.particles.size,
            initial_velocity: config.particles.initial_speed
        }

        this.forces = config.forces

        this.geometry.setAttribute('position', new BufferAttribute(this.particles.positions, 3))
        this.geometry.setAttribute('size', new BufferAttribute(this.particles.sizes, 1))

        const particleCoords = this.particles.positions

        for (let index = 0; index < particleCoords.length; index += 3) {
            particleCoords[index] = this.position[0]
            particleCoords[index + 1] = this.position[1]
            particleCoords[index + 2] = this.position[2]
            this.particles.max_lifetimes[index / 3] = config.particles.max_lifetime
        }

        const material = new PointsMaterial({
            color: config.particles.color,
            opacity: config.particles.opacity,
            blending: config.particles.blend,
            size: config.particles.size,
            transparent: true,
            depthWrite: false
        })

        this.object = new Points(this.geometry, material)
    }



    updateLifetime(scene: Scene) {
        if (this.current_lifetime <= this.max_lifetime) this.current_lifetime++

        if (!this.expired && this.particles.lifetimes.every((lifetime, index) => lifetime > this.particles.max_lifetimes[index])) {
            this.expired = true
            scene.remove(this.object)
        }
    }



    private isUnderForce(force: EmitterForce, x: number, y: number, z: number): boolean {
        if (force.shape === 'box') {
            const posX = force.relative ? this.position[0] + force.position[0] : force.position[0]
            const posY = force.relative ? this.position[1] + force.position[1] : force.position[1]
            const posZ = force.relative ? this.position[2] + force.position[2] : force.position[2]

            const overlapX = Math.abs(posX - force.position[0]) < force.dimensions[0]
            const overlapY = Math.abs(posY - force.position[1]) < force.dimensions[1]
            const overlapZ = Math.abs(posZ - force.position[2]) < force.dimensions[2]

            if (overlapX && overlapY && overlapZ) return true
            else return false
        }
        else {
            const posX = force.relative ? this.position[0] + force.position[0] : force.position[0]
            const posY = force.relative ? this.position[1] + force.position[1] : force.position[1]
            const posZ = force.relative ? this.position[2] + force.position[2] : force.position[2]

            const insideRadius = Math.hypot(force.position[0] - posX, force.position[1] - posY, force.position[2] - posZ) < force.radius

            if (insideRadius) return true
            else return false
        }
    }



    updateParticles() {
        const coords = this.particles.positions
        const lifetimes = this.particles.lifetimes
        const maxLifetimes = this.particles.max_lifetimes
        const velocities = this.particles.velocities

        for (let index = 0; index < coords.length; index += 3) {
            for (const force of this.forces) {

                if (this.isUnderForce(force, coords[index], coords[index + 1], coords[index + 2]) && lifetimes[index / 3] < maxLifetimes[index / 3]) {
                    if (force.type === 'parallel') {
                        velocities[index] += Math.cos(force.point_direction[0]) * force.strength
                        velocities[index + 1] += Math.sin(force.point_direction[0]) * force.strength
                        velocities[index + 2] += Math.cos(force.point_direction[1]) * force.strength
                    }

                    else if (force.type === 'point') {
                        const posX = force.relative ? this.position[0] + force.position[0] : force.position[0]
                        const posY = force.relative ? this.position[1] + force.position[1] : force.position[1]
                        const posZ = force.relative ? this.position[2] + force.position[2] : force.position[2]

                        velocities[index] += Math.cos(Math.atan2(posY - coords[index + 1], posX - coords[index])) * force.strength
                        velocities[index + 1] += Math.sin(Math.atan2(posY - coords[index + 1], posX - coords[index])) * force.strength
                        velocities[index + 2] += Math.cos(Math.atan2(posY - coords[index + 1], posZ - coords[index + 2])) * force.strength
                    }

                    else if (force.type === 'resistive') {
                        velocities[index] *= force.strength
                        velocities[index + 1] *= force.strength
                        velocities[index + 2] *= force.strength
                    }
                }
            }

            coords[index] += velocities[index]
            coords[index + 1] += velocities[index + 1]
            coords[index + 2] += velocities[index + 2]
            if (lifetimes[index / 3] <= maxLifetimes[index / 3]) lifetimes[index / 3]++

            if (lifetimes[index / 3] > maxLifetimes[index / 3]) {
                coords[index] = this.position[0]
                coords[index + 1] = this.position[1]
                coords[index + 2] = this.position[2]
                velocities[index] = 0
                velocities[index + 1] = 0
                velocities[index + 2] = 0
                this.particles.sizes[index / 3] = 0
            }
        }


        if (this.current_lifetime <= this.max_lifetime) {
            let spawnCount = 0

            for (let index = 0; index < coords.length; index += 3) {
                if (lifetimes[index / 3] > maxLifetimes[index / 3]) {
                    if (this.shape === 'box') {
                        if (this.surface_only) {
                            const surfaceX = Math.round(Math.random()) / 2
                            const surfaceY = Math.round(Math.random()) / 2
                            const surfaceZ = Math.round(Math.random()) / 2

                            coords[index] = this.position[0] + (this.dimensions[0] - (Math.random() * this.dimensions[0] * 2 * Math.ceil(surfaceY + surfaceZ)))
                            coords[index + 1] = this.position[1] + (this.dimensions[1] - (Math.random() * this.dimensions[1] * 2 * Math.ceil(surfaceX + surfaceZ)))
                            coords[index + 2] = this.position[2] + (this.dimensions[2] - (Math.random() * this.dimensions[2] * 2 * Math.ceil(surfaceX + surfaceY)))
                        }

                        else {
                            coords[index] = this.position[0] + (this.dimensions[0] - (Math.random() * this.dimensions[0] * 2))
                            coords[index + 1] = this.position[1] + (this.dimensions[1] - (Math.random() * this.dimensions[1] * 2))
                            coords[index + 2] = this.position[2] + (this.dimensions[2] - (Math.random() * this.dimensions[2] * 2))
                        }
                    }

                    else {
                        const randomAngleXY = Math.random() * Math.PI * 2
                        const randomAngleZY = Math.random() * Math.PI * 2

                        if (this.surface_only) {
                            coords[index] = this.position[0] + Math.cos(randomAngleXY) * this.radius
                            coords[index + 1] = this.position[1] + Math.sin(randomAngleXY) * this.radius
                            coords[index + 2] = this.position[2] + Math.cos(randomAngleZY) * this.radius
                        }
                        else {
                            const randomDistance = Math.random() * this.radius

                            coords[index] = this.position[0] + Math.cos(randomAngleXY) * randomDistance
                            coords[index + 1] = this.position[1] + Math.sin(randomAngleXY) * randomDistance
                            coords[index + 2] = this.position[2] + Math.cos(randomAngleZY) * randomDistance
                        }
                    }

                    this.particles.sizes[index / 3] = this.particles.size
                    lifetimes[index / 3] = 0
                    this.particles.velocities[index / 3] = this.particles.initial_velocity[0]
                    this.particles.velocities[index / 3 + 1] = this.particles.initial_velocity[1]
                    this.particles.velocities[index / 3 + 2] = this.particles.initial_velocity[2]
                    spawnCount++
                }

                if (spawnCount >= this.rate) break
            }
        }

        this.geometry.attributes.position.needsUpdate = true
        this.geometry.attributes.size.needsUpdate = true
    }



    reset() {
        const coords = this.particles.positions

        for (let index = 0; index < coords.length; index += 3) {
            coords[index] = this.position[0]
            coords[index + 1] = this.position[1]
            coords[index + 2] = this.position[2]

            this.particles.lifetimes[index / 3] = 0
            this.particles.sizes[index / 3] = 0

            this.particles.velocities[index] = 0
            this.particles.velocities[index + 1] = 0
            this.particles.velocities[index + 2] = 0
        }
    }



    removeFromScene(scene: Scene) {
        scene.remove(this.object)
    }



    start(scene: Scene) {
        scene.add(this.object)
        this.expired = false

        this.reset()
    }
}