import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, parseBackup, replaceFromBackup } from '../../core/backup'
import { db } from '../../core/db'
import { cerrarBloqueCumplido, getActiva, getAjustesEnfoque, guardarProyecto, guardarSesion, iniciar, listProyectos, listSesiones, pausar, reanudar, terminar } from './store'
import { MINUTO, transcurrido } from './time'

const inicio = new Date(2026, 11, 31, 9).getTime()
const min = (value: number) => inicio + value * MINUTO

describe('sesiones de enfoque', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('la sesión activa sobrevive a cerrar la app y sigue contando', async () => {
    await iniciar({ proyectoId: 'tesis', modo: 'libre' }, inicio)
    db.close()
    await db.open()
    expect(transcurrido((await getActiva())!, min(10))).toBe(10 * MINUTO)
  })

  it('iniciar dos veces no reemplaza la sesión que corre', async () => {
    await Promise.all([iniciar({ proyectoId: 'a', modo: 'libre' }, inicio), iniciar({ proyectoId: 'b', modo: 'libre' }, min(1))])
    expect(await getActiva()).toMatchObject({ proyectoId: 'a', inicio })
  })

  it('pausar y terminar guardan el tiempo real', async () => {
    await iniciar({ proyectoId: 'tesis', modo: 'libre' }, inicio)
    await pausar(min(10))
    await pausar(min(11))
    await reanudar(min(15))
    await terminar(min(20))
    expect(await listSesiones()).toMatchObject([{ proyectoId: 'tesis', inicio, fin: min(20), pausado: 5 * MINUTO, tipo: 'enfoque' }])
    expect(await getActiva()).toBeNull()
  })

  it('terminar en pausa cierra en el momento de la pausa', async () => {
    await iniciar({ proyectoId: null, modo: 'libre' }, inicio)
    await pausar(min(10))
    expect(await terminar(min(90))).toMatchObject({ fin: min(10), pausado: 0 })
  })

  it('descarta las de menos de un minuto', async () => {
    await iniciar({ proyectoId: null, modo: 'libre' }, inicio)
    expect(await terminar(inicio + 59_000)).toBeNull()
    expect(await listSesiones()).toEqual([])
    expect(await getActiva()).toBeNull()
  })

  it('al reabrir tarde, el bloque quedó cerrado a los 25 minutos exactos y una sola vez', async () => {
    await iniciar({ proyectoId: 'tesis', modo: 'pomodoro' }, inicio)
    expect(await cerrarBloqueCumplido(min(24))).toBeNull()
    const results = await Promise.all([cerrarBloqueCumplido(min(80)), cerrarBloqueCumplido(min(80))])
    expect(results.filter(Boolean)).toEqual([{ tipo: 'enfoque', fin: min(25) }])
    expect(await listSesiones()).toMatchObject([{ inicio, fin: min(25) }])
    expect((await getAjustesEnfoque()).bloqueTerminado).toEqual({ tipo: 'enfoque', fin: min(25) })
  })

  it('recuerda proyecto y modo sin tocar el resto de los ajustes', async () => {
    await db.ajustes.put({ id: 'ajustes', tema: 'papel', armarioHoy: { fecha: 'x' } })
    await iniciar({ proyectoId: 'tesis', modo: 'libre' }, inicio)
    expect(await db.ajustes.toArray()).toMatchObject([{ tema: 'papel', armarioHoy: { fecha: 'x' }, enfoque: { proyectoId: 'tesis', modo: 'libre' } }])
  })

  it('editar conserva la pausa si cabe, el tipo y la fecha de creación', async () => {
    await iniciar({ proyectoId: 'tesis', modo: 'libre' }, inicio)
    await pausar(min(10))
    await reanudar(min(15))
    const sesion = (await terminar(min(30)))!
    expect(await guardarSesion({ proyectoId: null, inicio, fin: min(40), nota: ' lectura ' }, sesion.id, 5)).toEqual({ ...sesion, proyectoId: null, fin: min(40), nota: 'lectura', actualizadoEn: 5 })
    expect(await guardarSesion({ proyectoId: null, inicio, fin: min(5), nota: '' }, sesion.id)).toMatchObject({ pausado: 0 })
    expect(await listSesiones()).toHaveLength(1)
  })

  it('proyectos, sesiones y sesión activa entran en el respaldo', async () => {
    const proyecto = await guardarProyecto({ nombre: 'Tesis', color: 'azul', metaSemanal: 6, archivado: false })
    await guardarSesion({ proyectoId: proyecto.id, inicio, fin: min(30), nota: '' })
    await iniciar({ proyectoId: proyecto.id, modo: 'pomodoro' }, min(40))
    const backup = await parseBackup(JSON.stringify(await exportBackup()))
    const before = [await listProyectos(), await listSesiones(), await getActiva(), await getAjustesEnfoque()]
    await db.delete()
    await db.open()
    await replaceFromBackup(backup)
    expect([await listProyectos(), await listSesiones(), await getActiva(), await getAjustesEnfoque()]).toEqual(before)
  })
})
