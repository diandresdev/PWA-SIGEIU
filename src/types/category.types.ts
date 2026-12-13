export interface Category {
  id: string | number
  nombre: string
  descripcion?: string | null
  icono?: string | null
  activa?: boolean
  area?: string
  sla?: string
  color?: string
  background?: string
}

export interface ApiCategory {
  id_categoria?: string | number
  nombre_categoria?: string
  id?: string | number
  nombre?: string
  descripcion?: string | null
  icono?: string | null
  activa?: boolean
  activo?: boolean
  estado?: boolean | string
  area?: string
  sla?: string
  color?: string
  background?: string
}
