import type { CitizenUser } from './citizen.types'
import type { IncidentEvidence, IncidentReport, IncidentStatus, TimelineEvent } from './report.types'

export type { IncidentEvidence, IncidentReport, IncidentStatus, TimelineEvent }

export interface DemoReport extends IncidentReport {
  ciudadano_id: string
  timeline: TimelineEvent[]
}

export interface DemoSession {
  token: string
  user: CitizenUser
}
