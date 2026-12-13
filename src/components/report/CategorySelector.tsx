import { Check, ChevronDown, Tag } from 'lucide-react'
import type { Category } from '../../types/category.types'

interface CategorySelectorProps {
  categories: Category[]
  value: string
  onChange: (value: string) => void
}

export function CategorySelector({ categories, value, onChange }: CategorySelectorProps) {
  return (
    <label className="field-label">
      <span className="field-caption">Categoría de incidencia</span>
      <span className="field-control">
        <Tag size={18} className="shrink-0 text-slate-400" />
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 appearance-none bg-transparent text-base outline-none"
          required
        >
          <option value="">Selecciona una categoría</option>
          {categories.map((category) => (
            <option key={category.id} value={String(category.id)}>
              {category.nombre}
            </option>
          ))}
        </select>
        {value ? <Check size={17} className="text-emerald-600" /> : <ChevronDown size={17} className="text-slate-400" />}
      </span>
    </label>
  )
}
