import { ColorRepresentation, Blending } from 'three'



export type ActionParameters = [
    'animate' | 'emit' | 'play_sound' | 'set_texture' | 'load_model' | 'remove_object',
    number,
    string?,
    string?
]



export type ActionConfig = {
    trigger: EventResult
    duration: number
    timestamps: Record<number, ActionParameters[]>
    objects: { object_path: string, animation_name?: string }[]
    emitters: ParticleConfig[]
    sound_paths: string[][]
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



export type CardRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'titanic' | 'colossal'



export type RitualSpellName = 'bloodbind' | 'ashen_strike' | 'soul_harvest' | 'purge' | 'rebirth' |
    'dark_convergence' | 'summon_from_deep' | 'annihilation' | 'necromancy_curse'



export type StatusModifier = { value: number, source: string | GameCard }



export type GameCard = {
    card_id: string
    uuid: string
    mana_cost: number
    mana_cost_modifiers: StatusModifier[]
    life: number
    life_modifiers: StatusModifier[]
    swapped_life_enemy_uuid?: string
    base_life: number
    attack_damage: number
    attack_modifiers: StatusModifier[]
    can_attack: boolean
    classes: { name: string, function_index?: number, trigger?: EventResult }[]
    custom_properties: { persist: boolean, source?: GameCard, properties: any[] }[]
    rarity: CardRarity
    is_hero?: boolean
    is_master?: boolean
    is_defense?: boolean
    owner_id?: string
}



export type MatchPlayer = {
    id: string
    socket_id: string
    nickname: string
    hand_cards: GameCard[]
    table_cards: GameCard[]
    deck: GameCard[]
    soul_vessel_life?: number
    ritual_energy?: number
    life_pool?: number
    favorable_rolls_streak?: number
    mana_level: number
    mana_capacity: number
}



export type GameMode = 'classic' | 'destiny' | 'chaos' | 'ritual' | 'dungeon_run' | 'eclipse'



export type ChaosEffectName = 'earthquake' | 'mass_confusion' | 'blood_moon' | 'surge' | 'silence' | 'arcane_wind' | 'the_cull' | 'void_rift'



export type MatchObject = {
    mode: GameMode
    player1: MatchPlayer
    player2: MatchPlayer
    current_turn_player: 'player1' | 'player2'
    start_time: string
    total_turns_count: number
    graveyard: GameCard[]
    winner_id?: string
    both_players_lost?: boolean

    action_die?: number
    fate_die?: number
    mercy_roll_used?: boolean
    reversal_coin?: boolean
    reversal_coin_counter?: number
    one_card_constraint_used?: boolean
    chain_attack_damage_used?: boolean
    double_damage_bonus_used?: boolean

    eclipse_timer?: number
    eclipse_active?: boolean
    eclipse_current_max_count?: number

    chaos_deck?: ChaosEffectName[]
    current_chaos_effects?: ChaosEffectName[]
    chaos_deck_exhausted_count?: number
    chaos_draws_per_turn?: number
}



export type MoveAction = 'throw_onto_table' | 'attack_minion' | 'attack_life_pool' |
    'end_turn' | 'sacrifice_card' | 'cast_ritual_spell' | 'choose_hero_minion'



export type MoveRequest = {
    card_uuid?: string
    target_uuid?: string
    mode: GameMode
    action: MoveAction
}



export type EventResult = 'turn_changed' | 'summoned' | 'died' | 'ressurected' | 'attacked' | 'damaged' | 'card_drawn' |
    'ability_triggered' | 'chose_hero' | 'chose_card' | 'dice_and_coin_reset' | 'chaos_effects_applied' |
    'chaos_effects_reset' | 'card_sacrificed' | 'spell_cast' | 'attacked_life_pool' | 'eclipse_timer_countdown' |
    'eclipse_began' | 'eclipse_ended' | 'minion_enabled_attack' | 'match_ended' | 'any' |
    'selected' | 'unselected' | 'dragged' | 'dragged_onto' | 'dragged_over' | 'drag_released' | 'hovered'



export type GeneratedEvent = {
    eventResult: EventResult
    player?: MatchPlayer
    opponent?: MatchPlayer
    source_uuid?: string
    target_uuid?: string
    event_data?: Record<string, any>
}