import { ActionParameters, ActionConfig, EventResult, ParticleConfig } from '../types'
import { Scene, Object3D, Mesh, MeshStandardMaterial, TextureLoader, AudioListener, AudioLoader, Audio } from 'three'
import { GLTFLoader } from 'three/examples/jsm/Addons.js'
import { AnimationPlayer } from './animations'
import { ParticleEmitter } from './particles'



export class ActionContainer {
    trigger: EventResult
    running: boolean
    duration: number
    time: number
    timestamps: Record<number, ActionParameters[]>
    objects: { object: Object3D, animation?: AnimationPlayer }[]
    emitters: ParticleEmitter[]
    active_emitters: ParticleEmitter[]
    sound_effects: Audio[][]



    constructor(config: ActionConfig, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader, audioLoader: AudioLoader, listener: AudioListener) {
        this.timestamps = config.timestamps
        this.trigger = config.trigger
        this.duration = config.duration
        this.time = 0
        this.running = false
        this.objects = []
        this.emitters = []
        this.active_emitters = []
        this.sound_effects = []

        for (const description of config.objects) {
            let obj: { object: Object3D, animation?: AnimationPlayer }

            loader.load(
                `models/${description.object_path}`,
                (gltf) => {
                    obj = { object: gltf.scene }

                    if (description.animation_name) {
                        for (const anim of gltf.animations) {
                            if (anim.name === description.animation_name) {
                                obj.animation = new AnimationPlayer(anim, obj.object, 3)
                                break
                            }
                        }
                    }

                    this.objects.push(obj)
                }
            )
        }

        for (const emittConfig of config.emitters) this.emitters.push(new ParticleEmitter(emittConfig, scene, textureLoader))

        for (const sounds of config.sound_paths) {
            const array: Audio[] = []

            for (const path of sounds) {
                audioLoader.load(
                    `sfx/${path}`,
                    (data) => {
                        const audio = new Audio(listener)
                        audio.setBuffer(data)
                        array.push(audio)
                    }
                )
            }

            this.sound_effects.push(array)
        }
    }



    private animate(parameters: ActionParameters) {
        const obj = this.objects[parameters[1]]

        if (obj && obj.animation) obj.animation.running = true
    }



    private emit(parameters: ActionParameters, scene: Scene) {
        if (this.emitters[parameters[1]]) {
            this.active_emitters.push(this.emitters[parameters[1]])
            this.emitters[parameters[1]].start(scene)
        }
    }



    private play_sound(parameters: ActionParameters) {
        const soundArray = this.sound_effects[parameters[1]]

        if (soundArray && soundArray.length > 0) {
            soundArray[Math.floor(Math.random() * soundArray.length)].play()
        }
    }



    private getTarget(object: Object3D, names: string[], index: number): Object3D | Mesh | undefined {
        for (const obj of object.children) {
            if (obj.name === names[index] && !names[index + 1]) { return obj }

            else if (obj.name === names[index] && names[index + 1]) {
                return this.getTarget(obj, names, index + 1)
            }
        }
    }

    private set_texture(parameters: ActionParameters, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
        const obj = this.objects[parameters[1]]?.object

        if (obj && parameters[2] && parameters[3]) {
            const names = parameters[2].split('.')

            const target = this.getTarget(obj, names, 0) as Mesh

            if (target && target.material) {
                (target.material as MeshStandardMaterial).map = textureLoader.load(`textures/${parameters[3]}`)
            }
        }
    }



    private load_model(parameters: ActionParameters, scene: Scene, loader: GLTFLoader) {
        let obj: { object: Object3D, animation?: AnimationPlayer }

        loader.load(
            `models/${parameters[2]}`,
            (gltf) => {
                obj = { object: gltf.scene }

                if (parameters[3]) {
                    for (const anim of gltf.animations) {
                        if (anim.name === parameters[3]) {
                            obj.animation = new AnimationPlayer(anim, obj.object, 3)
                            break
                        }
                    }
                }

                this.objects.push(obj)
            }
        )
    }



    private remove_object(parameters: ActionParameters, scene: Scene) {
        if (this.objects[parameters[1]]) {
            scene.remove(this.objects[parameters[1]].object)
            this.objects.splice(parameters[1], 1)
        }
    }



    execute(eventTrigger: EventResult) {
        if (this.trigger === eventTrigger) this.running = true
    }



    update(scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
        if (this.running && this.time <= this.duration) {

            if (this.timestamps[this.time]) {
                for (const action of this.timestamps[this.time]) this[action[0]](action, scene, loader, textureLoader)
            }

            this.time++

            if (this.time > this.duration) {
                this.running = false
                this.time = 0
            }
        }

        for (const obj of this.objects) if (obj.animation) obj.animation.update()

        for (const emitter of this.active_emitters) {
            emitter.updateParticles()
            emitter.updateLifetime(scene)

            if (emitter.expired) this.active_emitters.splice(this.active_emitters.indexOf(emitter), 1)
        }
    }



    cancel(scene: Scene) {
        this.running = false
        this.time = 0

        for (const obj of this.objects) if (obj.animation) obj.animation.reset()

        if (this.active_emitters) {
            this.active_emitters.splice(0)

            if (this.emitters) for (const emitter of this.emitters) {
                emitter.reset()
                emitter.removeFromScene(scene)
            }
        }

        if (this.sound_effects) {
            for (const array of this.sound_effects) {
                for (const audio of array) audio.stop()
            }
        }
    }
}