import type { CitizenUser } from './citizen.types'

export interface RegisterPayload {
  dni: string
  nombres: string
  apellidos: string
  correo: string
  celular: string
  password: string
}

export interface LoginPayload {
  identifier: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user?: CitizenUser
  usuario?: CitizenUser
  ciudadano?: CitizenUser
}
