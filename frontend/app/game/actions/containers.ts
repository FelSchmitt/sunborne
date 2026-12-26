import { ActionModifiers, ActionParameters, ModelAnimationData, ParticleEmitterAnchorData, ActionConfig, EventResult, GeneratedEvent } from '../types'
import { Scene, Object3D, BoxGeometry, Mesh, MeshStandardMaterial, TextureLoader, AudioListener, AudioLoader, Audio } from 'three'
import { GLTFLoader } from 'three/examples/jsm/Addons.js'
import { AnimationPlayer } from './animations'
import { ParticleEmitter } from './particles'
import { socketConnection } from '../socket_channels'



const operations: ((currentValue: number, newValue: number) => number)[] = [
    (currentValue, newValue) => newValue,
    (currentValue, newValue) => currentValue,
    (currentValue, newValue) => currentValue + newValue,
    (currentValue, newValue) => currentValue - newValue,
    (currentValue, newValue) => newValue - currentValue,
    (currentValue, newValue) => currentValue * newValue,
    (currentValue, newValue) => currentValue / newValue,
    (currentValue, newValue) => newValue / currentValue,
    (currentValue, newValue) => Math.cos(newValue),
    (currentValue, newValue) => Math.sin(newValue),
    (currentValue, newValue) => Math.cos(currentValue),
    (currentValue, newValue) => Math.sin(currentValue)
]



function addInteractionBoxes(object: Object3D, pointerDownBox?: ActionParameters[7] | null, pointerUpBox?: ActionParameters[8] | null, hoverBox?: ActionParameters[9] | null) {
    if (pointerDownBox) {
        const geometry = new BoxGeometry(pointerDownBox[6], pointerDownBox[7], pointerDownBox[8])
        const box = new Mesh(geometry)

        box.position.x = pointerDownBox[0]
        box.position.y = pointerDownBox[1]
        box.position.z = pointerDownBox[2]
        box.rotation.x = pointerDownBox[3]
        box.rotation.y = pointerDownBox[4]
        box.rotation.z = pointerDownBox[5]

        box.layers.set(1)
        box.name = 'pointer_down'

        object.add(box)
    }

    if (pointerUpBox) {
        const geometry = new BoxGeometry(pointerUpBox[6], pointerUpBox[7], pointerUpBox[8])
        const box = new Mesh(geometry)

        box.position.x = pointerUpBox[0]
        box.position.y = pointerUpBox[1]
        box.position.z = pointerUpBox[2]
        box.rotation.x = pointerUpBox[3]
        box.rotation.y = pointerUpBox[4]
        box.rotation.z = pointerUpBox[5]

        box.layers.set(2)
        box.name = 'pointer_up'

        object.add(box)
    }

    if (hoverBox) {
        const geometry = new BoxGeometry(hoverBox[6], hoverBox[7], hoverBox[8])
        const box = new Mesh(geometry)

        box.position.x = hoverBox[0]
        box.position.y = hoverBox[1]
        box.position.z = hoverBox[2]
        box.rotation.x = hoverBox[3]
        box.rotation.y = hoverBox[4]
        box.rotation.z = hoverBox[5]

        box.layers.set(3)
        box.name = 'pointer_hover'

        object.add(box)
    }
}



export class ActionContainer {
    trigger: EventResult
    running: boolean
    duration: number
    time: number
    timestamps: Record<number, ActionParameters[]>
    objects: { uuid: string, obj: Object3D, anims: AnimationPlayer[] }[]
    emitters: ParticleEmitter[]
    active_emitters: ParticleEmitter[]
    sound_effects: Audio[][]
    modifiers: ActionModifiers[]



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
        this.modifiers = config.modifiers

        for (const description of config.objects) {
            let object: { uuid: string, obj: Object3D, anims: AnimationPlayer[] }

            loader.load(
                `models/${description.object_path}`,
                (gltf) => {
                    object = { uuid: description.uuid ?? 'object', obj: gltf.scene, anims: [] }

                    addInteractionBoxes(object.obj, description.pointer_down_box, description.pointer_up_box, description.hover_box)

                    if (description.animations) {
                        for (const animParams of description.animations) {
                            for (const anim of gltf.animations) {
                                if (anim.name === animParams[0]) {
                                    object.anims.push(new AnimationPlayer(anim, object.obj, animParams[1], animParams[2], animParams[3], animParams[4]))
                                    break
                                }
                            }
                        }
                    }

                    this.objects.push(object)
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
        if (parameters[2]) {
            const obj = this.objects.find(objt => objt.uuid === parameters[2])

            if (obj && obj.anims[parameters[1]]) obj.anims[parameters[1]].running = true
        }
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
        if (parameters[2]) {
            const object = this.objects.find(objt => objt.uuid === parameters[2])

            if (object && parameters[3]) {
                const names = parameters[3].split('.')

                const target = this.getTarget(object.obj, names, 0) as Mesh

                if (target && target.material) {
                    (target.material as MeshStandardMaterial).map = textureLoader.load(`textures/${parameters[3]}`)
                }
            }
        }
    }



    private load_model(parameters: ActionParameters, scene: Scene, loader: GLTFLoader) {
        loader.load(
            `models/${parameters[2]}.glb`,

            (gltf) => {
                const object: { uuid: string, obj: Object3D, anims: AnimationPlayer[] } = { uuid: parameters[3] ?? 'object', obj: gltf.scene, anims: [] }

                gltf.scene.castShadow = true
                gltf.scene.receiveShadow = true

                if (parameters[6]) {
                    gltf.scene.position.x = parameters[6][0]
                    gltf.scene.position.y = parameters[6][1]
                    gltf.scene.position.z = parameters[6][2]
                    gltf.scene.rotation.x = parameters[6][3]
                    gltf.scene.rotation.y = parameters[6][4]
                    gltf.scene.rotation.z = parameters[6][5]
                    gltf.scene.scale.x = parameters[6][6]
                    gltf.scene.scale.y = parameters[6][7]
                    gltf.scene.scale.z = parameters[6][8]
                }

                addInteractionBoxes(gltf.scene, parameters[7], parameters[8], parameters[9])

                if (parameters[4]) {
                    for (const animName of parameters[4]) {
                        const anim = gltf.animations.find(animation => animation.name === animName)

                        if (anim) object.anims.push(new AnimationPlayer(anim, object.obj))
                    }
                }

                scene.add(object.obj)

                this.objects.push(object)
            },

            undefined,

            (error) => {
                console.error(error)
                alert(`${parameters[2]} model failed: ${error}`)
            }
        )
    }



    private remove_object(parameters: ActionParameters, scene: Scene) {
        if (parameters[2]) {
            const target = this.objects.find(objt => objt.uuid === parameters[2])

            if (target) {
                scene.remove(target.obj)
                this.objects.splice(this.objects.indexOf(target), 1)
            }
        }
    }



    private send_request(parameters: ActionParameters, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
        socketConnection.emit('move_request', { source_uuid: parameters[2], target_uuid: parameters[3], action: parameters[5] })
    }



    private add_interaction(parameters: ActionParameters, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
        const object = this.objects.find(obj => obj.uuid === parameters[2])

        if (object) addInteractionBoxes(object.obj, parameters[6], parameters[7], parameters[8])
    }



    private remove_interaction(parameters: ActionParameters, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
        const object = this.objects.find(obj => obj.uuid === parameters[2])

        if (object) {
            if (parameters[7]) {
                const box = object.obj.children.find(objt => objt.name === 'pointer_down')
                if (box) object.obj.remove(box)
            }

            if (parameters[8]) {
                const box = object.obj.children.find(objt => objt.name === 'pointer_up')
                if (box) object.obj.remove(box)
            }

            if (parameters[9]) {
                const box = object.obj.children.find(objt => objt.name === 'pointer_hover')
                if (box) object.obj.remove(box)
            }
        }
    }



    private set_vectors(parameters: ActionParameters) {
        const object = this.objects.find(objt => objt.uuid === parameters[2])

        if (object && parameters[6]) {
            if (parameters[6][0]) object.obj.position.x = parameters[6][0]
            if (parameters[6][1]) object.obj.position.y = parameters[6][1]
            if (parameters[6][2]) object.obj.position.z = parameters[6][2]
            if (parameters[6][3]) object.obj.quaternion.x = parameters[6][3]
            if (parameters[6][4]) object.obj.quaternion.y = parameters[6][4]
            if (parameters[6][5]) object.obj.quaternion.z = parameters[6][5]
            if (parameters[6][6]) object.obj.scale.x = parameters[6][6]
            if (parameters[6][7]) object.obj.scale.y = parameters[6][7]
            if (parameters[6][8]) object.obj.scale.z = parameters[6][8]
        }
    }






    private animation_modifier(event: GeneratedEvent) {
        const origin = this.objects.find(obj => obj.uuid === event.event_data.animation_modifier_uuid)

        if (origin && event.event_data.animation_type) {
            const animDesc = origin.obj.userData[event.event_data.animation_type] as ModelAnimationData
            const anim = origin.anims.find(animation => animation.animation_name === animDesc?.animation_name)

            if (animDesc && anim) {
                for (const param of animDesc.parameters) {
                    let valueA: number | undefined
                    let valueB: number | undefined

                    for (const calculation of param[5]) {
                        if (typeof calculation[0][0] === 'string') {
                            let target: { uuid: string, obj: Object3D, anims: AnimationPlayer[] } | undefined

                            switch (calculation[0][0]) {
                                case 'source':
                                    target = this.objects.find(obj => obj.uuid === event.source_uuid)
                                    break
                                case 'target':
                                    target = this.objects.find(obj => obj.uuid === event.target_uuid)
                                    break
                                default:
                                    target = this.objects.find(obj => obj.uuid === calculation[0][0])
                            }

                            target ?
                                valueA = operations[calculation[1]](valueA ?? 0, calculation[0][1] === 'hitbox_size' ? target.obj.userData.hitbox_size[calculation[0][2]] : target.obj[calculation[0][1]][calculation[0][2]]) :
                                valueA = operations[calculation[1]](valueA ?? 0, 0)
                        }

                        else valueA = operations[calculation[1]](valueA ?? 0, calculation[0][0])
                    }

                    for (const calculation of param[6]) {
                        if (typeof calculation[0][0] === 'string') {
                            let target: { uuid: string, obj: Object3D, anims: AnimationPlayer[] } | undefined

                            switch (calculation[0][0]) {
                                case 'source':
                                    target = this.objects.find(obj => obj.uuid === event.source_uuid)
                                    break
                                case 'target':
                                    target = this.objects.find(obj => obj.uuid === event.target_uuid)
                                    break
                                default:
                                    target = this.objects.find(obj => obj.uuid === calculation[0][0])
                            }

                            target ?
                                valueB = operations[calculation[1]](valueB ?? 0, calculation[0][1] === 'hitbox_size' ? target.obj.userData.hitbox_size[calculation[0][2]] : target.obj[calculation[0][1]][calculation[0][2]]) :
                                valueB = operations[calculation[1]](valueB ?? 0, 0)
                        }

                        else valueB = operations[calculation[1]](valueB ?? 0, calculation[0][0])
                    }

                    anim.setInterpolation(param[0], param[1], param[2], param[3], param[4], valueA, valueB)
                }
            }
        }
    }



    private timestamps_modifier(event: GeneratedEvent) {
        if (event.event_data.timestamp_time && event.event_data.timestamp_parameters) {
            this.timestamps[event.event_data.timestamp_time] = event.event_data.timestamp_parameters
        }
    }



    private emitter_modifier(event: GeneratedEvent) {
        if (event.event_data.emitter_anchor_types) {
            for (const anchor of event.event_data.emitter_anchor_types as [string, string][]) {
                const object = this.objects.find(objt => objt.uuid === anchor[0])
                const anchorData = object?.obj.userData.emitter_types[anchor[1]] as ParticleEmitterAnchorData
                const emitter = this.emitters.find(emttr => anchorData.emitter_tag === emttr.tag)

                if (object && emitter && anchorData) {
                    let valueX: number | undefined
                    let valueY: number | undefined
                    let valueZ: number | undefined

                    for (const operation of anchorData.operations_x) {
                        if (typeof operation[0] === 'number') valueX = operations[operation[2]](valueX ?? 0, operation[0])

                        else if (operation[0] === 'hitbox_size') valueX = operations[operation[2]](valueX ?? 0, object.obj.userData.hitbox_size[operation[1]])

                        else valueX = operations[operation[2]](valueX ?? 0, object.obj[operation[0]][operation[1]])
                    }

                    for (const operation of anchorData.operations_y) {
                        if (typeof operation[0] === 'number') valueY = operations[operation[2]](valueY ?? 0, operation[0])

                        else if (operation[0] === 'hitbox_size') valueY = operations[operation[2]](valueY ?? 0, object.obj.userData.hitbox_size[operation[1]])

                        else valueY = operations[operation[2]](valueY ?? 0, object.obj[operation[0]][operation[1]])
                    }

                    for (const operation of anchorData.operations_z) {
                        if (typeof operation[0] === 'number') valueZ = operations[operation[2]](valueZ ?? 0, operation[0])

                        else if (operation[0] === 'hitbox_size') valueZ = operations[operation[2]](valueZ ?? 0, object.obj.userData.hitbox_size[operation[1]])

                        else valueZ = operations[operation[2]](valueZ ?? 0, object.obj[operation[0]][operation[1]])
                    }

                    if (valueX) emitter.position[0] = valueX
                    if (valueY) emitter.position[1] = valueY
                    if (valueZ) emitter.position[2] = valueZ
                }
            }
        }
    }






    execute(event: GeneratedEvent) {
        if (this.trigger === event.event_result) {
            this.running = true

            for (const modifier of this.modifiers) {
                this[modifier](event)
            }
        }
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

        for (const obj of this.objects) {
            for (const anim of obj.anims) anim.update()
        }

        for (const emitter of this.active_emitters) {
            emitter.updateParticles()
            emitter.updateLifetime(scene)

            if (emitter.expired) this.active_emitters.splice(this.active_emitters.indexOf(emitter), 1)
        }
    }



    cancel(scene: Scene) {
        this.running = false
        this.time = 0

        for (const obj of this.objects) {
            for (const anim of obj.anims) anim.reset()
        }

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