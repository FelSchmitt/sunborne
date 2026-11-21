import { Object3D, Intersection, Scene, TextureLoader } from 'three'
import { OutlinePass } from 'three/examples/jsm/Addons.js'
import { GLTFLoader } from 'three/examples/jsm/Addons.js'
import { GeneratedEvent } from '../types'
import { moveResponse } from './socket_channels'



export function pointerDown(objects: Intersection<Object3D>[], selectedObject: { object: Object3D | null }, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
    const events: GeneratedEvent[] = []

    if (objects.length > 0) {
        if (selectedObject.object && objects[0].object !== selectedObject.object) {
            events.push({ eventResult: 'unselected', source_uuid: selectedObject.object.uuid })
            selectedObject.object = null
        }

        events.push({ eventResult: 'selected', source_uuid: (objects[0].object.parent as Object3D).uuid })

        selectedObject.object = objects[0].object.parent
    }

    else if (selectedObject.object) {
        events.push({ eventResult: 'unselected', source_uuid: selectedObject.object.uuid })
        selectedObject.object = null
    }

    if (events.length > 0) moveResponse(events, scene, loader, textureLoader)
}



export function pointerUp(objects: Intersection<Object3D>[], selectedObject: { object: Object3D | null }, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
    if (objects.length > 0 && selectedObject.object) {
        moveResponse(
            [
                { eventResult: 'dragged_onto', source_uuid: selectedObject.object.uuid, target_uuid: (objects[0].object.parent as Object3D).uuid },
                { eventResult: 'dragged_over', source_uuid: (objects[0].object.parent as Object3D).uuid, target_uuid: selectedObject.object.uuid },
                { eventResult: 'drag_released', source_uuid: selectedObject.object.uuid }
            ],
            scene,
            loader,
            textureLoader
        )
    }
}



export function pointerMove(objects: Intersection<Object3D>[], selectedObject: { object: Object3D | null }, outline: OutlinePass, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
    const events: GeneratedEvent[] = []

    if (objects.length > 0) {
        if (!selectedObject.object) outline.selectedObjects = [objects[0].object.parent as Object3D]

        events.push({ eventResult: 'hovered', target_uuid: (objects[0].object.parent as Object3D).uuid })
    }

    else outline.selectedObjects = []

    if (selectedObject.object) events.push({ eventResult: 'dragged', target_uuid: selectedObject.object.uuid })

    if (events.length > 0) moveResponse(events, scene, loader, textureLoader)
}