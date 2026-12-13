import type { LoginPayload, RegisterPayload, LoginResponse } from '../types/auth.types'
import type { CitizenUser } from '../types/citizen.types'
import type { Category } from '../types/category.types'
import type { CreateReportPayload, IncidentEvidence } from '../types/report.types'
import type { DemoReport, IncidentStatus, TimelineEvent } from '../types/demo.types'

const USERS_KEY = 'sigeiu_demo_users_v1'
const SESSION_KEY = 'sigeiu_demo_session_v1'
const REPORTS_KEY = 'sigeiu_demo_reports_v1'
const DB_NAME = 'sigeiu-demo-db'
const DB_VERSION = 1
const EVIDENCE_STORE = 'evidences'

interface StoredUser {
  user: CitizenUser
  salt: string
  passwordHash: string
}

interface StoredEvidence {
  reportId: string
  dataUrl: string
  descripcion?: string | null
  fecha_subida?: string
}

const demoCategories: Category[] = [
  { id: 1, nombre: 'Alumbrado público', descripcion: 'Postes sin luz, luminarias dañadas o cables expuestos.', area: 'Infraestructura Eléctrica y Alumbrado', sla: '48 h', color: '#0284C7', background: '#E0F2FE', activa: true },
  { id: 2, nombre: 'Vías y pavimento', descripcion: 'Baches, pistas deterioradas y veredas rotas.', area: 'Mantenimiento Vial y Pistas', sla: '72 h', color: '#B8860B', background: '#FEF3C7', activa: true },
  { id: 3, nombre: 'Limpieza y residuos', descripcion: 'Basura acumulada, desmonte y contenedores llenos.', area: 'Limpieza Pública y Residuos Sólidos', sla: '24 h', color: '#003B73', background: '#DBEAFE', activa: true },
  { id: 4, nombre: 'Parques y árboles', descripcion: 'Ramas en riesgo, parques descuidados y falta de riego.', area: 'Parques, Jardines y Arbolado', sla: '48 h', color: '#15803D', background: '#DCFCE7', activa: true },
  { id: 5, nombre: 'Seguridad ciudadana', descripcion: 'Zonas sin patrullaje, cámaras dañadas y vandalismo.', area: 'Seguridad Ciudadana y Serenazgo', sla: '6 h', color: '#002B54', background: '#E2E8F0', activa: true },
  { id: 6, nombre: 'Tránsito y señales', descripcion: 'Semáforos averiados, señalización y vehículos abandonados.', area: 'Tránsito y Seguridad Vial', sla: '36 h', color: '#B45309', background: '#FEF3C7', activa: true },
  { id: 7, nombre: 'Agua y drenaje', descripcion: 'Fugas de agua, buzones abiertos y aniegos.', area: 'Servicios Básicos y Drenaje', sla: '12 h', color: '#0369A1', background: '#E0F2FE', activa: true },
  { id: 8, nombre: 'Ruido y ambiente', descripcion: 'Ruidos molestos, quema de residuos, olores o humo.', area: 'Fiscalización y Gestión Ambiental', sla: '48 h', color: '#475569', background: '#F1F5F9', activa: true },
  { id: 9, nombre: 'Espacio público', descripcion: 'Invasión de veredas, comercio informal y obras sin licencia.', area: 'Fiscalización y Comercio en Vía Pública', sla: '72 h', color: '#92400E', background: '#FEF3C7', activa: true },
  { id: 10, nombre: 'Mobiliario urbano', descripcion: 'Bancas dañadas, rampas y paraderos deteriorados.', area: 'Obras Públicas y Mobiliario Urbano', sla: '96 h', color: '#1E40AF', background: '#DBEAFE', activa: true },
  { id: 11, nombre: 'Sanidad animal', descripcion: 'Animales en riesgo, perros callejeros y maltrato animal.', area: 'Salud Pública y Sanidad Animal', sla: '48 h', color: '#854D0E', background: '#FEF9C3', activa: true },
  { id: 12, nombre: 'Riesgos y defensa', descripcion: 'Muros en riesgo, deslizamientos e inundaciones.', area: 'Gestión del Riesgo de Desastres', sla: '4 h', color: '#B91C1C', background: '#FEE2E2', activa: true },
]

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value))
}

function makeId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function makeSalt() {
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('')
  }
  return makeId()
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
    return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('')
  }
  let hash = 2166136261
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return `demo-${(hash >>> 0).toString(16)}`
}

function openEvidenceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('Este navegador no permite guardar evidencias localmente.'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(EVIDENCE_STORE)) {
        db.createObjectStore(EVIDENCE_STORE, { keyPath: 'reportId' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir el almacenamiento local.'))
  })
}

async function saveEvidence(entry: StoredEvidence) {
  const db = await openEvidenceDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(EVIDENCE_STORE, 'readwrite')
    transaction.objectStore(EVIDENCE_STORE).put(entry)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
  db.close()
}

async function getEvidenceEntry(reportId: string): Promise<StoredEvidence | null> {
  const db = await openEvidenceDb()
  const result = await new Promise<StoredEvidence | undefined>((resolve, reject) => {
    const request = db.transaction(EVIDENCE_STORE, 'readonly').objectStore(EVIDENCE_STORE).get(reportId)
    request.onsuccess = () => resolve(request.result as StoredEvidence | undefined)
    request.onerror = () => reject(request.error)
  })
  db.close()
  return result ?? null
}

async function compressPhoto(file: File): Promise<string> {
  try {
    const bitmap = await createImageBitmap(file)
    const maxDimension = 1440
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No se pudo preparar la fotografía.')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    return canvas.toDataURL('image/jpeg', 0.76)
  } catch {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('No se pudo leer la fotografía seleccionada.'))
      reader.readAsDataURL(file)
    })
  }
}

function createTimelineEvent(estado: IncidentStatus, descripcion: string, fecha = new Date().toISOString()): TimelineEvent {
  return { id: makeId(), estado, descripcion, fecha }
}

function getUsers(): StoredUser[] {
  return readJson<StoredUser[]>(USERS_KEY, [])
}

function getReports(): DemoReport[] {
  const rawList = readJson<Array<DemoReport & { direccion?: string; categoria_id?: string | number }>>(REPORTS_KEY, [])
  return rawList.map((item) => ({
    ...item,
    titulo: item.titulo || item.categoria_nombre || 'Incidencia urbana',
    ubicacion: item.ubicacion || item.direccion || 'Lima',
    id_categoria: item.id_categoria ?? item.categoria_id ?? '',
  }))
}

function saveReports(reports: DemoReport[]) {
  writeJson(REPORTS_KEY, reports)
}

export const demoService = {
  async ensureSeedData() {
    const users = getUsers()
    const demoUser = users.find((item) => item.user.dni === '12345678')
    let user = demoUser?.user

    if (!demoUser) {
      user = {
        id: 'citizen-demo-001',
        dni: '12345678',
        nombres: 'Usuario',
        apellidos: 'Demostración',
        correo: 'demo@sigeiu.pe',
        celular: '999888777',
      }
      const salt = 'sigeiu-demo-account-salt'
      users.push({ user, salt, passwordHash: await hashPassword('demo1234', salt) })
      writeJson(USERS_KEY, users)
    }

    if (user && !getReports().some((report) => report.ciudadano_id === user?.id)) {
      const now = Date.now()
      const samples: DemoReport[] = [
        {
          id: 'demo-report-1003',
          codigo: 'SIG-2026-003',
          ciudadano_id: user.id,
          id_categoria: 2,
          categoria_nombre: 'Vías y pavimento',
          titulo: 'Bache profundo en vía principal',
          descripcion: 'Se observa un bache de tamaño considerable que dificulta el tránsito de vehículos y puede provocar accidentes.',
          referencia: 'A media cuadra del parque',
          ubicacion: 'Av. Los Próceres, Lima',
          latitud: -12.0732,
          longitud: -76.9504,
          estado: 'Pendiente',
          fecha_registro: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
          evidencia_preview: null,
          timeline: [createTimelineEvent('Pendiente', 'La incidencia fue registrada y está pendiente de evaluación.', new Date(now - 1000 * 60 * 60 * 5).toISOString())],
        },
        {
          id: 'demo-report-1002',
          codigo: 'SIG-2026-002',
          ciudadano_id: user.id,
          id_categoria: 1,
          categoria_nombre: 'Alumbrado público',
          titulo: 'Luminaria apagada en esquina',
          descripcion: 'La luminaria de la esquina permanece apagada durante la noche.',
          referencia: 'Frente al colegio',
          ubicacion: 'Jr. Las Begonias, Lima',
          latitud: -12.0804,
          longitud: -76.9432,
          estado: 'En proceso',
          fecha_registro: new Date(now - 1000 * 60 * 60 * 24 * 2).toISOString(),
          evidencia_preview: null,
          timeline: [
            createTimelineEvent('Pendiente', 'La incidencia fue registrada correctamente.', new Date(now - 1000 * 60 * 60 * 24 * 2).toISOString()),
            createTimelineEvent('En proceso', 'El equipo municipal recibió la incidencia para su atención.', new Date(now - 1000 * 60 * 60 * 20).toISOString()),
          ],
        },
        {
          id: 'demo-report-1001',
          codigo: 'SIG-2026-001',
          ciudadano_id: user.id,
          id_categoria: 3,
          categoria_nombre: 'Limpieza y residuos',
          titulo: 'Acumulación de residuos en vía pública',
          descripcion: 'Se acumuló basura en el espacio público y se requiere recojo.',
          referencia: 'Al costado de la losa deportiva',
          ubicacion: 'Calle Los Eucaliptos, Lima',
          latitud: -12.0861,
          longitud: -76.9518,
          estado: 'Resuelta',
          fecha_registro: new Date(now - 1000 * 60 * 60 * 24 * 8).toISOString(),
          evidencia_preview: null,
          timeline: [
            createTimelineEvent('Pendiente', 'La incidencia fue registrada correctamente.', new Date(now - 1000 * 60 * 60 * 24 * 8).toISOString()),
            createTimelineEvent('En proceso', 'La atención fue programada por el equipo responsable.', new Date(now - 1000 * 60 * 60 * 24 * 7).toISOString()),
            createTimelineEvent('Resuelta', 'La incidencia fue atendida. Este estado es una demostración.', new Date(now - 1000 * 60 * 60 * 24 * 6).toISOString()),
          ],
        },
      ]
      saveReports([...getReports(), ...samples])
    }
  },

  async login(payload: LoginPayload): Promise<LoginResponse & { user: CitizenUser }> {
    await this.ensureSeedData()
    const identifier = payload.identifier.trim().toLowerCase()
    const account = getUsers().find((item) =>
      item.user.dni === identifier || item.user.correo.toLowerCase() === identifier,
    )
    if (!account || (await hashPassword(payload.password, account.salt)) !== account.passwordHash) {
      throw new Error('DNI/correo o contraseña incorrectos. En modo demo prueba 12345678 / demo1234.')
    }
    const token = `demo-session-${makeId()}`
    writeJson(SESSION_KEY, { token, user: account.user })
    return { access_token: token, token_type: 'demo', user: account.user }
  },

  async register(payload: RegisterPayload) {
    await this.ensureSeedData()
    const users = getUsers()
    const dniExists = users.some((item) => item.user.dni === payload.dni)
    const emailExists = users.some((item) => item.user.correo.toLowerCase() === payload.correo.toLowerCase())
    if (dniExists) throw new Error('Ya existe una cuenta registrada con ese DNI.')
    if (emailExists) throw new Error('Ya existe una cuenta registrada con ese correo electrónico.')

    const user: CitizenUser = {
      id: `citizen-${makeId()}`,
      dni: payload.dni,
      nombres: payload.nombres,
      apellidos: payload.apellidos,
      correo: payload.correo,
      celular: payload.celular,
    }
    const salt = makeSalt()
    users.push({ user, salt, passwordHash: await hashPassword(payload.password, salt) })
    writeJson(USERS_KEY, users)
    return user
  },

  getSessionUser(): CitizenUser | null {
    const session = readJson<{ token: string; user: CitizenUser } | null>(SESSION_KEY, null)
    return session?.user ?? null
  },

  logout() {
    localStorage.removeItem(SESSION_KEY)
  },

  async getCategories(): Promise<Category[]> {
    await this.ensureSeedData()
    return demoCategories
  },

  async createReport(payload: CreateReportPayload, citizen: CitizenUser): Promise<DemoReport> {
    await this.ensureSeedData()
    const category = demoCategories.find((item) => String(item.id) === String(payload.id_categoria))
    const id = `report-${makeId()}`
    const report: DemoReport = {
      ...payload,
      id,
      codigo: `SIG-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`,
      ciudadano_id: citizen.id,
      categoria_nombre: category?.nombre ?? 'Otras incidencias',
      estado: 'Pendiente',
      fecha_registro: new Date().toISOString(),
      evidencia_preview: null,
      timeline: [createTimelineEvent('Pendiente', 'La incidencia fue registrada en el modo demostración.')],
    }
    saveReports([report, ...getReports()])
    return report
  },

  async uploadEvidence(reportId: string, file: File, descripcion?: string): Promise<IncidentEvidence> {
    const dataUrl = await compressPhoto(file)
    const fecha_subida = new Date().toISOString()
    await saveEvidence({ reportId, dataUrl, descripcion: descripcion?.trim() || null, fecha_subida })
    return {
      id: `demo-ev-${reportId}`,
      url: dataUrl,
      descripcion: descripcion?.trim() || null,
      fecha_subida,
    }
  },

  async getEvidencesByReport(reportId: string): Promise<IncidentEvidence[]> {
    const entry = await getEvidenceEntry(reportId)
    if (!entry) return []
    return [{
      id: `demo-ev-${reportId}`,
      url: entry.dataUrl,
      descripcion: entry.descripcion ?? null,
      fecha_subida: entry.fecha_subida ?? null,
    }]
  },

  async getAllReports(): Promise<DemoReport[]> {
    await this.ensureSeedData()
    const reports = getReports().sort((a, b) => new Date(b.fecha_registro).getTime() - new Date(a.fecha_registro).getTime())
    return reports.map((report) => ({ ...report, evidencia_preview: null }))
  },

  async getMyReports(citizenId: string): Promise<DemoReport[]> {
    const reports = getReports()
      .filter((report) => report.ciudadano_id === citizenId)
      .sort((a, b) => new Date(b.fecha_registro).getTime() - new Date(a.fecha_registro).getTime())
    return Promise.all(reports.map(async (report) => {
      const entry = await getEvidenceEntry(report.id).catch(() => null)
      return {
        ...report,
        evidencia_preview: report.evidencia_preview || entry?.dataUrl || null,
      }
    }))
  },

  async getReportById(id: string, citizenId: string): Promise<DemoReport | null> {
    const report = getReports().find((item) => item.id === id && item.ciudadano_id === citizenId)
    if (!report) return null
    const entry = await getEvidenceEntry(id).catch(() => null)
    return { ...report, evidencia_preview: report.evidencia_preview || entry?.dataUrl || null }
  },

  // Only public status history is stored and returned. Internal staff comments are not part of this model.
  getPublicTimeline(report: DemoReport): TimelineEvent[] {
    return (report.timeline ?? []).map((event) => ({ ...event }))
  },

  getStatusCounts(reports: DemoReport[]) {
    return reports.reduce((counts, report) => {
      counts[report.estado] += 1
      return counts
    }, { Pendiente: 0, 'En proceso': 0, Resuelta: 0 } satisfies Record<IncidentStatus, number>)
  },
}
