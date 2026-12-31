import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BottomSheet } from '../../core/ui/BottomSheet'
import { Button } from '../../core/ui/Button'
import { EmptyState } from '../../core/ui/EmptyState'
import { LinkButton } from '../../core/ui/LinkButton'
import { IconoCuadricula, IconoFiltros, IconoLista, IconoPerchero } from '../../core/ui/icons'
import { Pill } from '../../core/ui/Pill'
import { SegmentedControl } from '../../core/ui/SegmentedControl'
import { Chaqueta } from '../../core/ui/illustrations'
import { CLIMA_LABELS, OCASION_LABELS, TIPO_LABELS } from './catalog'
import { ColorChoices } from './ColorChoices'
import { filterPrendas, listPrendas, setEnLavado, type PrendaFilters } from './store'
import { CLIMAS, OCASIONES, TIPOS_PRENDA, type Prenda } from './types'
import styles from './ArmarioPage.module.css'

type Vista = 'catalogo' | 'perchero' | 'lista'

// Al volver de una prenda, el armario sigue como se dejó.
let remembered: { filters: PrendaFilters; vista: Vista } = { filters: {}, vista: 'catalogo' }

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return <fieldset className={styles.filterGroup}><legend>{title}</legend>{children}</fieldset>
}

export function ArmarioPage() {
  const [prendas, setPrendas] = useState<Prenda[] | null>(null)
  const [filters, setFilters] = useState<PrendaFilters>(remembered.filters)
  const [vista, setVista] = useState<Vista>(remembered.vista)
  const [sheetOpen, setSheetOpen] = useState(false)

  useEffect(() => { remembered = { filters, vista } }, [filters, vista])

  useEffect(() => {
    let active = true
    void listPrendas().then((records) => { if (active) setPrendas(records) })
    return () => { active = false }
  }, [])

  if (prendas === null) {
    return <div className={styles.page}><h1>Armario</h1><p className={styles.muted}>Ordenando tus prendas…</p></div>
  }

  if (prendas.length === 0) {
    return (
      <div className={styles.emptyPage}>
        <EmptyState title="Armario" description="Añade tu primera prenda con una foto. Empieza por lo que más te pones." color="--app-armario">
          <Chaqueta />
        </EmptyState>
        <LinkButton to="/armario/nueva" className={styles.primaryAction}>Añadir primera prenda</LinkButton>
      </div>
    )
  }

  const sucias = prendas.filter((prenda) => prenda.enLavado)

  async function todoLimpio() {
    await setEnLavado(sucias.map((prenda) => prenda.id), false)
    setPrendas(await listPrendas())
    setFilters((current) => ({ ...current, enLavado: undefined }))
  }

  const filtered = filterPrendas(prendas, filters)
  const extraCount = [filters.color, filters.ocasion, filters.clima].filter(Boolean).length
  const viewClass = vista === 'catalogo' ? styles.catalog : vista === 'perchero' ? styles.rack : styles.list

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Armario</h1>
        <p className={styles.count}>{prendas.length} {prendas.length === 1 ? 'prenda' : 'prendas'}</p>
      </header>

      <div className={styles.typeFilters} role="group" aria-label="Filtrar por tipo">
        <Pill active={!filters.tipo} onClick={() => setFilters((current) => ({ ...current, tipo: undefined }))}>Todas</Pill>
        {TIPOS_PRENDA.map((tipo) => (
          <Pill key={tipo} active={filters.tipo === tipo} onClick={() => setFilters((current) => ({ ...current, tipo: current.tipo === tipo ? undefined : tipo }))}>
            {TIPO_LABELS[tipo]}
          </Pill>
        ))}
        {(sucias.length > 0 || filters.enLavado) && (
          <Pill active={filters.enLavado} onClick={() => setFilters((current) => ({ ...current, enLavado: current.enLavado ? undefined : true }))}>En lavado ({sucias.length})</Pill>
        )}
      </div>

      {filters.enLavado && sucias.length > 0 && <Button variant="quiet" onClick={() => void todoLimpio()}>Todo está limpio</Button>}

      <div className={styles.tools}>
        <Button variant="quiet" className={styles.filterButton} onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
          <IconoFiltros /> Filtros{extraCount > 0 ? ` (${extraCount})` : ''}
        </Button>
        <SegmentedControl<Vista>
          label="Vista del armario"
          value={vista}
          onChange={setVista}
          options={[
            { value: 'catalogo', label: 'Catálogo', icon: <IconoCuadricula /> },
            { value: 'perchero', label: 'Perchero', icon: <IconoPerchero /> },
            { value: 'lista', label: 'Lista', icon: <IconoLista /> },
          ]}
        />
      </div>

      {filtered.length > 0 ? (
        <ul className={`${styles.collection} ${viewClass}`} role="list">
          {filtered.map((prenda, index) => (
            <li key={prenda.id} className={styles.item}>
              <Link to={`/armario/prenda/${prenda.id}`} className={styles.cardLink} aria-label={`Ver ${prenda.nombre}`}>
                <span className={styles.imageFrame}>
                  <img
                    src={prenda.foto}
                    alt={prenda.nombre}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : undefined}
                    decoding="async"
                  />
                </span>
                <span className={styles.name}>{prenda.nombre}</span>
                <span className={styles.type}>{TIPO_LABELS[prenda.tipo]}{prenda.enLavado && ', en lavado'}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className={styles.noResults}>
          <Chaqueta />
          <h2>No hay prendas con estos filtros</h2>
          <p>Prueba otra combinación o limpia los filtros para volver a ver todo.</p>
          <Button variant="quiet" onClick={() => setFilters({})}>Limpiar filtros</Button>
        </section>
      )}

      <LinkButton to="/armario/nueva" className={styles.primaryAction}>Nueva prenda</LinkButton>

      <BottomSheet open={sheetOpen} title="Filtrar el armario" onClose={() => setSheetOpen(false)}>
        <div className={styles.sheetBody}>
          <FilterGroup title="Color principal">
            <div className={styles.colorOptions}>
              <Pill active={!filters.color} onClick={() => setFilters((current) => ({ ...current, color: undefined }))}>Todos los colores</Pill>
              <ColorChoices value={filters.color ?? null} onChange={(color) => setFilters((current) => ({ ...current, color }))} />
            </div>
          </FilterGroup>
          <FilterGroup title="Ocasión">
            <div className={styles.pillWrap}>
              {OCASIONES.map((ocasion) => (
                <Pill key={ocasion} active={filters.ocasion === ocasion} onClick={() => setFilters((current) => ({ ...current, ocasion: current.ocasion === ocasion ? undefined : ocasion }))}>
                  {OCASION_LABELS[ocasion]}
                </Pill>
              ))}
            </div>
          </FilterGroup>
          <FilterGroup title="Clima">
            <div className={styles.pillWrap}>
              {CLIMAS.map((clima) => (
                <Pill key={clima} active={filters.clima === clima} onClick={() => setFilters((current) => ({ ...current, clima: current.clima === clima ? undefined : clima }))}>
                  {CLIMA_LABELS[clima]}
                </Pill>
              ))}
            </div>
          </FilterGroup>
          <div className={styles.sheetActions}>
            <Button variant="quiet" onClick={() => setFilters((current) => ({ tipo: current.tipo }))}>Limpiar filtros</Button>
            <Button onClick={() => setSheetOpen(false)}>Ver {filtered.length} {filtered.length === 1 ? 'prenda' : 'prendas'}</Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
