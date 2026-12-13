import { IS_DEMO_MODE } from '../config/app.config'
import { demoService } from './demo.service'
import { api } from './api'
import type { LoginPayload, LoginResponse, RegisterPayload } from '../types/auth.types'

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    if (IS_DEMO_MODE) return demoService.login(payload)
    return api.post<LoginResponse>('/auth/login', {
      identifier: payload.identifier,
      password: payload.password,
    })
  },

  register(payload: RegisterPayload) {
    if (IS_DEMO_MODE) return demoService.register(payload)
    return api.post<unknown>('/auth/register', payload)
  },
}
