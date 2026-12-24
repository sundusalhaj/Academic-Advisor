import type { Difficulty } from '../api/types'

export const difficultyLabels: Record<Difficulty, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' }
export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']
