import type { Tour } from '../types'
import { platformOverviewTour } from './platform-overview'
import { inboxTour } from './inbox-tour'
import { analyticsTour } from './analytics-tour'

export const ALL_TOURS: Tour[] = [
  platformOverviewTour,
  inboxTour,
  analyticsTour,
]

export function getTourById(id: string): Tour | undefined {
  return ALL_TOURS.find((t) => t.id === id)
}
