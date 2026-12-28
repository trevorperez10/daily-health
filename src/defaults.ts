import { EVERY_DAY } from './dates'
import type { AppState, Habit } from './types'

const habit = (id: string, name: string, category: string): Habit => ({
  id, name, category, target: '', enabled: true, days: [...EVERY_DAY],
})

export const defaultHabits = (): Habit[] => [
  habit('water-1', 'Drink water bottle #1', 'Hydration'),
  habit('water-2', 'Drink water bottle #2', 'Hydration'),
  habit('water-3', 'Drink water bottle #3', 'Hydration'),
  habit('water-4', 'Drink water bottle #4', 'Hydration'),
  habit('gym', 'Gym / Strength Training', 'Fitness'),
  habit('cardio', 'Cardio', 'Fitness'),
  habit('stretching', 'Stretching', 'Fitness'),
  habit('protein', 'Hit daily protein goal', 'Nutrition'),
  habit('read', 'Read', 'Personal Development'),
]

export const freshState = (today: string): AppState => ({
  version: 1, habits: defaultHabits(), days: {}, startDay: today, openDay: today, theme: 'system',
})
