import { Scene, Object3D, BoxGeometry, Mesh } from 'three'
import { GLTFLoader } from 'three/examples/jsm/Addons.js'
import { AnimationPlayer } from './actions/animations'

type PositionRotationScale = [number, number, number, number, number, number, number, number, number] // [position x, y, z; rotation x, y, z; scale x, y, z]

const vectorProperties: ('position' | 'rotation' | 'scale')[] = [
    'position',
    'rotation',
    'scale'
]

const dimensions: ('x' | 'y' | 'z')[] = ['x', 'y', 'z']



export function updateObjectVectorValue(object: any, input: HTMLInputElement) {
    object[input.dataset.vector as string][input.dataset.value as string] = input.valueAsNumber
}



export function getObjectVectorsValues(object: Object3D, inputs: NodeListOf<HTMLInputElement>) {
    for (const input of inputs) {
        if (input.dataset.vector === 'position') {
            if (input.dataset.value === 'x') {
                input.value = String(object.position.x)
            }
            else if (input.dataset.value === 'y') {
                input.value = String(object.position.y)
            }
            else if (input.dataset.value === 'z') {
                input.value = String(object.position.z)
            }
        }
        else if (input.dataset.vector === 'rotation') {
            if (input.dataset.value === 'x') {
                input.value = String(object.rotation.x)
            }
            else if (input.dataset.value === 'y') {
                input.value = String(object.rotation.y)
            }
            else if (input.dataset.value === 'z') {
                input.value = String(object.rotation.z)
            }
        }
    }
}



export function addSceneObject(loader: GLTFLoader, scene: Scene, filepath: string, animations: AnimationPlayer[], objectName?: string, transform?: PositionRotationScale, pointerDownBox?: PositionRotationScale, hoverBox?: PositionRotationScale, pointerUpBox?: PositionRotationScale) {
    loader.load(
        `models/${filepath}.glb`,

        (gltf) => {
            gltf.scene.name = objectName ?? 'object'
            gltf.scene.castShadow = true
            gltf.scene.receiveShadow = true

            if (transform) {
                for (let index = 1; index < 10; ++index) {
                    const propertyIndex = Math.ceil(index / 3) - 1

                    gltf.scene[vectorProperties[propertyIndex]][dimensions[(index - 1) - 3 * propertyIndex]] = transform[index - 1]
                }
            }

            if (pointerDownBox) {
                const geometry = new BoxGeometry(pointerDownBox[6], pointerDownBox[7], pointerDownBox[8])
                const box = new Mesh(geometry)

                for (let index = 1; index < 7; ++index) {
                    const propertyIndex = Math.ceil(index / 3) - 1

                    box[vectorProperties[propertyIndex]][dimensions[(index - 1) - 3 * propertyIndex]] = pointerDownBox[index - 1]
                }

                box.layers.enable(1)
                box.layers.disable(0)

                gltf.scene.add(box)
            }

            if (hoverBox) {
                const geometry = new BoxGeometry(hoverBox[6], hoverBox[7], hoverBox[8])
                const box = new Mesh(geometry)

                for (let index = 1; index < 7; ++index) {
                    const propertyIndex = Math.ceil(index / 3) - 1

                    box[vectorProperties[propertyIndex]][dimensions[(index - 1) - 3 * propertyIndex]] = hoverBox[index - 1]
                }

                box.layers.enable(3)
                box.layers.disable(0)

                gltf.scene.add(box)
            }

            if (pointerUpBox) {
                const geometry = new BoxGeometry(pointerUpBox[6], pointerUpBox[7], pointerUpBox[8])
                const box = new Mesh(geometry)

                for (let index = 1; index < 7; ++index) {
                    const propertyIndex = Math.ceil(index / 3) - 1

                    box[vectorProperties[propertyIndex]][dimensions[(index - 1) - 3 * propertyIndex]] = pointerUpBox[index - 1]
                }

                box.layers.enable(2)
                box.layers.disable(0)

                gltf.scene.add(box)
            }

            gltf.scene.animations = gltf.animations

            for (const anim of gltf.animations) {
                animations.push(new AnimationPlayer(anim, gltf.scene, 3))
            }

            scene.add(gltf.scene)
        },

        undefined,

        (error) => {
            console.error(error)
            alert(`${filepath} model failed: ${error}`)
        }
    )
}