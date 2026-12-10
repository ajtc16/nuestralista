import type { Adventure, Chapter, PlanTag } from './types'

const romance = [
  'Tener una cita sorpresa organizada por cada uno', 'Ver el amanecer juntos con un café',
  'Bailar abrazados en la sala de la casa', 'Recrear nuestra primera cita',
  'Escribirnos una carta de amor y leerla juntos', 'Tener una noche de películas, vino y comida rica',
  'Cocinar juntos algo que nunca hayamos preparado', 'Salir a caminar de noche, tomados de la mano',
  'Hacernos un regalo con un presupuesto máximo de $5', 'Pasar una noche sin celulares, solo conversando',
  'Hacer una lista de nuestros sueños para el 2027', 'Besarnos bajo las luces de Navidad'
]
const family = [
  'Hacer un picnic familiar', 'Preparar y decorar galletas navideñas', 'Acampar todos juntos en la sala',
  'Hacer una guerra de globos de agua', 'Salir en pijamas a ver las luces de Navidad',
  'Organizar un campeonato familiar de videojuegos', 'Hacer una búsqueda del tesoro en casa',
  'Preparar pizzas caseras en familia', 'Organizar una noche de karaoke',
  'Tomarnos una fotografía familiar divertida', 'Salir de paseo sin un destino previamente decidido',
  'Hacer una guerra de almohadas', 'Construir una casa de jengibre',
  'Ver películas navideñas con chocolate caliente', 'Hacer una fiesta de baile en casa',
  'Realizar un acto de generosidad como familia'
]
const farewell = [
  'Grabar un video familiar con nuestros mejores recuerdos del año',
  'Crear una cápsula del tiempo para abrir en diciembre de 2027',
  'Escribir tres deseos por cada integrante de la familia', 'Hacer un mural con nuestros sueños familiares',
  'Agradecernos mutuamente por todo lo vivido este año', 'Preparar un desayuno especial el 31 de diciembre',
  'Darnos un abrazo familiar enorme antes de recibir el 2027'
]

const homeWords = /casa|sala|película|cocinar|galleta|pizza|karaoke|videojuego|almohada|jengibre|mural|cápsula|carta|bailar/i
const paidWords = /vino|regalo|paseo|picnic|pizza/i

function make(items: string[], chapter: Chapter, offset: number): Adventure[] {
  return items.map((title, index) => {
    const tags: PlanTag[] = []
    if (homeWords.test(title)) tags.push('home')
    if (!paidWords.test(title)) tags.push('free')
    return { id: `${chapter}-${index + 1}`, title, chapter, tags, completed: false, photos: [], createdAt: offset + index }
  })
}

export const retiredAdventureIds = new Set(['romance-4', 'romance-9', 'family-11'])
export const initialAdventures = [...make(romance, 'romance', 100), ...make(family, 'family', 200), ...make(farewell, 'farewell', 300)]
  .filter(adventure => !retiredAdventureIds.has(adventure.id))

export const chapterMeta = {
  romance: { kicker: 'Capítulo I', title: 'Flor y Antonio', icon: '♥', blurb: 'Pausas para seguir eligiéndose.' },
  family: { kicker: 'Capítulo II', title: 'Aventuras en familia', icon: '✦', blurb: 'Ideas pequeñas para cinco grandes recuerdos.' },
  farewell: { kicker: 'Capítulo III', title: 'Despidiendo el 2026', icon: '★', blurb: 'Guardar lo vivido y recibir juntos lo que viene.' }
} as const
