import { Object3D, Intersection, Scene, TextureLoader } from 'three'
import { OutlinePass } from 'three/examples/jsm/Addons.js'
import { GLTFLoader } from 'three/examples/jsm/Addons.js'
import { GeneratedEvent } from './types'
import { moveResponse } from './socket_channels'



export function pointerDown(objects: Intersection<Object3D>[], selectedObject: { object: Object3D | null }, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
    const events: GeneratedEvent[] = []

    if (objects.length > 0) {
        if (selectedObject.object && objects[0].object !== selectedObject.object) {
            events.push({ event_result: 'unselected', source_uuid: selectedObject.object.uuid, event_data: {} })
            selectedObject.object = null
        }

        events.push({ event_result: 'selected', source_uuid: (objects[0].object.parent as Object3D).uuid, event_data: {} })

        selectedObject.object = objects[0].object.parent
    }

    else if (selectedObject.object) {
        events.push({ event_result: 'unselected', source_uuid: selectedObject.object.uuid, event_data: {} })
        selectedObject.object = null
    }

    if (events.length > 0) moveResponse(events, scene, loader, textureLoader)
}



export function pointerUp(objects: Intersection<Object3D>[], selectedObject: { object: Object3D | null }, scene: Scene, loader: GLTFLoader, textureLoader: TextureLoader) {
    if (objects.length > 0 && selectedObject.object) {
        moveResponse(
            [
                { event_result: 'dragged_onto', source_uuid: selectedObject.object.uuid, target_uuid: (objects[0].object.parent as Object3D).uuid, event_data: {} },
                { event_result: 'dragged_over', source_uuid: (objects[0].object.parent as Object3D).uuid, target_uuid: selectedObject.object.uuid, event_data: {} },
                { event_result: 'drag_released', source_uuid: selectedObject.object.uuid, event_data: {} }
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

        events.push({ event_result: 'hovered', target_uuid: (objects[0].object.parent as Object3D).uuid, event_data: {} })
    }

    else outline.selectedObjects = []

    if (selectedObject.object) events.push({ event_result: 'dragged', target_uuid: selectedObject.object.uuid, event_data: {} })

    if (events.length > 0) moveResponse(events, scene, loader, textureLoader)
}