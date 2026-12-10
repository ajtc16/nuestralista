export type Chapter = 'romance' | 'family' | 'farewell'
export type PlanTag = 'free' | 'home'

export interface Adventure {
  id: string
  title: string
  chapter: Chapter
  tags: PlanTag[]
  completed: boolean
  date?: string
  note?: string
  photos: string[]
  createdAt: number
}

export interface AppState {
  adventures: Adventure[]
  started: boolean
  musicOn: boolean
}
