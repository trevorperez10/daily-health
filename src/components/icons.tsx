import { Apple, Ban, Bed, BookOpen, Brain, Camera, Check, CigaretteOff, Droplets, Dumbbell, Flame, Footprints, HeartPulse, Leaf, PenLine, PersonStanding, Pill, Scale, Smartphone, Snowflake, Star, Sunrise, Trees, Utensils, WineOff, type LucideIcon } from 'lucide-react'
import type { Task } from '../types'

export const ICONS: Record<string, [LucideIcon, string]> = {
  water: [Droplets, 'Water'], dumbbell: [Dumbbell, 'Weights'], heart: [HeartPulse, 'Cardio'], steps: [Footprints, 'Steps'],
  outdoors: [Trees, 'Outdoors'], stretch: [PersonStanding, 'Stretch'], food: [Utensils, 'Food'], fruit: [Apple, 'Fruit'],
  'no-alcohol': [WineOff, 'No alcohol'], 'no-smoking': [CigaretteOff, 'No smoking'], ban: [Ban, 'Avoid'], phone: [Smartphone, 'Phone'],
  book: [BookOpen, 'Reading'], write: [PenLine, 'Writing'], mind: [Brain, 'Mind'], calm: [Leaf, 'Calm'],
  sleep: [Bed, 'Sleep'], early: [Sunrise, 'Early start'], cold: [Snowflake, 'Cold'], pill: [Pill, 'Vitamins'],
  scale: [Scale, 'Weigh in'], camera: [Camera, 'Photo'], flame: [Flame, 'Flame'], star: [Star, 'Star'], check: [Check, 'Tick'],
}

export function TaskIcon({ task, className = 'size-7', strokeWidth = 2 }: { task: Pick<Task, 'icon'>; className?: string; strokeWidth?: number }) {
  const [Icon] = ICONS[task.icon] ?? ICONS.check
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />
}
