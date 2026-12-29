import { EVERY_DAY } from './dates'
import type { AppState, Task } from './types'

const task = (id: string, name: string, part: Partial<Task>): Task => ({
  id, name, icon: 'check', color: 'slate', kind: 'check', goal: 1, unit: '', step: 1, detail: '', days: [...EVERY_DAY], enabled: true, ...part,
})

const water = (part: Partial<Task>) => task('water', 'Water', { icon: 'water', color: 'blue', kind: 'count', ...part })
const read = () => task('read', 'Read', { icon: 'book', color: 'violet', kind: 'count', goal: 10, unit: 'pages', step: 5 })
const photo = () => task('photo', 'Progress photo', { icon: 'camera', color: 'rose', kind: 'photo' })
const workout = (id: string, name: string, part: Partial<Task> = {}) =>
  task(id, name, { icon: 'dumbbell', color: 'ember', kind: 'timer', goal: 45, unit: 'min', ...part })

export interface Preset {
  id: string
  name: string
  summary: string
  misses: number | null
  tasks: () => Task[]
}

export const myTasks = (): Task[] => [
  water({ goal: 4, unit: 'bottles' }),
  task('gym', 'Gym', { icon: 'dumbbell', color: 'ember', detail: 'Strength training' }),
  task('cardio', 'Cardio', { icon: 'heart', color: 'rose' }),
  task('stretching', 'Stretching', { icon: 'stretch', color: 'teal', kind: 'timer', goal: 10, unit: 'min' }),
  task('protein', 'Protein goal', { icon: 'food', color: 'green' }),
  read(),
  task('photo', 'Progress photo', { icon: 'camera', color: 'amber', kind: 'photo' }),
]

export const PRESETS: Preset[] = [
  {
    id: 'mine', name: 'My 75', misses: 0, tasks: myTasks,
    summary: 'Your list: water, gym, cardio, stretching, protein, reading and a photo.',
  },
  {
    id: 'hard', name: '75 Hard', misses: 0,
    summary: 'The original rules. Miss anything and you go back to day 1.',
    tasks: () => [
      water({ goal: 128, unit: 'oz', step: 16 }),
      workout('workout-1', 'Workout'),
      workout('workout-2', 'Second workout', { icon: 'outdoors', color: 'amber', detail: 'Outdoors' }),
      task('diet', 'Follow your diet', { icon: 'food', color: 'green', detail: 'No cheat meals' }),
      task('alcohol', 'No alcohol', { icon: 'no-alcohol', color: 'teal' }),
      { ...read(), detail: 'Non-fiction' },
      photo(),
    ],
  },
  {
    id: 'medium', name: '75 Medium', misses: 3,
    summary: 'One workout and a walk, with room for three missed days.',
    tasks: () => [
      water({ goal: 100, unit: 'oz', step: 20 }),
      workout('workout-1', 'Workout'),
      workout('walk', 'Walk', { icon: 'steps', color: 'amber', goal: 20 }),
      task('diet', 'Follow your diet', { icon: 'food', color: 'green', detail: 'One cheat meal a week' }),
      task('alcohol', 'No alcohol', { icon: 'no-alcohol', color: 'teal' }),
      read(),
      photo(),
    ],
  },
  {
    id: 'soft', name: '75 Soft', misses: null,
    summary: 'One workout and eating well. Missed days are marked and you keep going.',
    tasks: () => [
      water({ goal: 100, unit: 'oz', step: 20 }),
      workout('workout-1', 'Workout'),
      task('diet', 'Eat well', { icon: 'food', color: 'green' }),
      task('alcohol', 'Drink only socially', { icon: 'no-alcohol', color: 'teal' }),
      read(),
    ],
  },
]

export const newTask = (): Task => task(`task-${Date.now().toString(36)}`, '', { icon: 'star', color: 'teal' })

export const freshState = (today: string): AppState => ({
  version: 2, tasks: myTasks(), days: {}, startDay: today, openDay: today, challenge: null, attempts: [], timer: null, theme: 'system',
})
