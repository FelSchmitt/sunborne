import { ColorRepresentation, Blending } from 'three'
import { Vector, InterpolationMode } from './actions/animations'



type PositionRotationScale = [number, number, number, number, number, number, number, number, number]



export type ActionParameters = [
    'animate' | 'emit' | 'play_sound' | 'set_texture' | 'load_model' | 'remove_object'
    | 'send_request' | 'add_interaction' | 'remove_interaction' | 'set_vectors',
    number,
    string?,
    string?,
    string[]?,
    MoveAction?,
    PositionRotationScale?,
    PositionRotationScale?,
    PositionRotationScale?,
    PositionRotationScale?
]



export type ActionModifiers = 'animation_modifier' | 'timestamps_modifier' | 'emitter_modifier'



export type ModelAnimationData = {
    animation_name: string
    parameters: [
        number,
        Vector,
        number,
        number,
        InterpolationMode,
        [[string | number, 'position' | 'quaternion' | 'scale' | 'hitbox_size', 'x' | 'y' | 'z'], number][],
        [[string | number, 'position' | 'quaternion' | 'scale' | 'hitbox_size', 'x' | 'y' | 'z'], number][]
    ][]
}



export type ParticleEmitterAnchorData = {
    emitter_tag: string
    operations_x: [number | 'position' | 'quaternion' | 'scale' | 'hitbox_size', 'x' | 'y' | 'z', number][]
    operations_y: [number | 'position' | 'quaternion' | 'scale' | 'hitbox_size', 'x' | 'y' | 'z', number][]
    operations_z: [number | 'position' | 'quaternion' | 'scale' | 'hitbox_size', 'x' | 'y' | 'z', number][]
}



export type ActionConfig = {
    trigger: EventResult
    duration: number
    timestamps: Record<number, ActionParameters[]>
    objects: {
        object_path: string
        uuid: string | null
        animations: [string, boolean?, number?, ('forward' | 'backward' | 'alternate')?, number?][]
        pointer_down_box: ActionParameters[7] | null
        pointer_up_box: ActionParameters[8] | null
        hover_box: ActionParameters[9] | null
    }[]
    emitters: ParticleConfig[]
    sound_paths: string[][]
    modifiers: ActionModifiers[]
}



export type PlayerIdentifiers = {
    id: string
    socket_id: string
    nickname: string
}



export type EmitterForce = {
    position: [number, number, number]
    dimensions: [number, number, number]
    radius: number
    shape: 'sphere' | 'box'
    type: 'point' | 'parallel' | 'resistive'
    strength: number
    point_direction: [number, number]
    point_position: [number, number, number]
    relative: boolean
}



export type ParticleConfig = {
    emitter: {
        position: [number, number, number]
        dimensions: [number, number, number]
        radius: number
        shape: 'sphere' | 'box'
        surface_only: boolean
        max_lifetime: number
        rate: number
        tag: string
    },

    particles: {
        initial_speed: [number, number, number]
        max_lifetime: number
        size: number
        color: ColorRepresentation
        opacity: number
        blend: Blending
        texture?: {
            path: string
            uv: [number, number]
            uv_size: [number, number]
            frames?: [number, number][]
            mode?: 'forward' | 'backward' | 'alternate'
        }
    }

    forces: EmitterForce[]
}



export type GameMode = 'classic' | 'destiny' | 'chaos' | 'ritual' | 'dungeon_run' | 'eclipse'



export type MoveAction = 'throw_onto_table' | 'attack_minion' | 'attack_life_pool' |
    'end_turn' | 'sacrifice_card' | 'cast_ritual_spell' | 'choose_hero_minion'



export type MoveRequest = {
    source_uuid?: string
    target_uuid?: string
    action: MoveAction
}



export type EventResult = 'turn_changed' | 'summoned' | 'died' | 'ressurected' | 'attacked' | 'damaged' | 'card_drawn' |
    'ability_triggered' | 'chose_hero' | 'chose_card' | 'dice_and_coin_reset' | 'chaos_effects_applied' |
    'chaos_effects_reset' | 'card_sacrificed' | 'spell_cast' | 'attacked_life_pool' | 'eclipse_timer_countdown' |
    'eclipse_began' | 'eclipse_ended' | 'minion_enabled_attack' | 'match_ended' | 'any' |
    'selected' | 'unselected' | 'dragged' | 'dragged_onto' | 'dragged_over' | 'drag_released' | 'hovered'



export type GeneratedEvent = {
    event_result: EventResult
    source_uuid?: string
    target_uuid?: string
    event_data: Record<string, any>
}