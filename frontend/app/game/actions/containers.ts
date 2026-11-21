import { EventResult, ParticleConfig } from '@/app/types'
import { Scene, Object3D, AudioListener, AudioLoader, Audio, AnimationClip } from 'three'
import { AnimationPlayer } from './animations'
import { ParticleEmitter } from './particles'



type ActionParameters = ['animate' | 'emit' | 'play_sound', number]



export class ActionContainer {
    trigger: EventResult
    running: boolean
    duration: number
    time: number
    timestamps: Record<number, ActionParameters>
    animation?: AnimationPlayer
    emitters?: ParticleEmitter[]
    active_emitters?: ParticleEmitter[]
    sound_effects?: Audio[][]



    constructor(trigger: EventResult, duration: number, timestamps: Record<number, ActionParameters>, scene: Scene, audioLoader: AudioLoader, listener: AudioListener, object?: Object3D, animation?: AnimationClip, particles?: ParticleConfig[], soundPaths?: string[][]) {
        this.timestamps = timestamps
        this.trigger = trigger
        this.duration = duration
        this.time = 0
        this.running = false

        if (animation && object) this.animation = new AnimationPlayer(animation, object)

        if (particles && particles.length > 0) {
            this.emitters = []
            this.active_emitters = []

            for (const config of particles) this.emitters.push(new ParticleEmitter(config, scene))
        }

        if (soundPaths && soundPaths.length > 0 && soundPaths[0].length > 0) {
            this.sound_effects = []

            for (const sounds of soundPaths) {
                const array: Audio[] = []

                for (const sound of sounds) {
                    audioLoader.load(
                        `sfx/${sound}`,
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
    }



    private animate(index: number) {
        if (this.animation) this.animation.running = true
    }



    private emit(index: number) {
        if (this.emitters && this.emitters[index]) this.active_emitters?.push(this.emitters[index])
    }



    private play_sound(index: number) {
        if (this.sound_effects) {
            const soundArray = this.sound_effects[index]

            if (soundArray && soundArray.length > 0) {
                soundArray[Math.floor(Math.random() * soundArray.length)].play()
            }
        }
    }



    execute(eventTrigger: EventResult) {
        if (this.trigger === eventTrigger) {
            this.running = true
            if (this.animation) this.animation.running = true
        }
    }



    update() {
        if (this.running && this.time <= this.duration) {

            if (this.timestamps[this.time]) this[this.timestamps[this.time][0]](this.timestamps[this.time][1])

            this.time++

            if (this.time > this.duration) this.cancel()
        }


        if (this.animation) {
            this.animation.update()

            if (this.animation.current_loop >= this.animation.max_loops) this.animation.reset()
        }

        if (this.active_emitters) {
            for (const emitter of this.active_emitters) {
                emitter.updateParticles()
                emitter.updateLifetime()

                if (emitter.expired) this.active_emitters.splice(this.active_emitters.indexOf(emitter), 1)
            }
        }
    }



    cancel() {
        this.running = false
        this.time = 0

        if (this.animation) {
            this.animation.running = false
            this.animation.reset()
        }

        if (this.active_emitters) {
            this.active_emitters.splice(0)

            if (this.emitters) for (const emitter of this.emitters) emitter.reset()
        }

        if (this.sound_effects) {
            for (const array of this.sound_effects) {
                for (const audio of array) audio.stop()
            }
        }
    }
}