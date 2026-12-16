import { asset } from './asset.js'

// The people behind TRUST DANCE, shown on the home page and on «О нас». The first one is the founder;
// the first photo of each member is the main one.
export const team = [
  {
    name: 'Алёна Рудакова',
    role: 'Основатель проекта, backend-разработчик',
    text: 'Позитивная активистка и backend-разработчик, основатель многих проектов — и просто хороший человек.',
    photos: [
      { src: asset('/images/team-alena.webp'), focus: 'center 30%' },
      { src: asset('/images/team-alena-2.webp'), focus: 'center 25%' },
    ],
  },
  {
    name: 'Арсений Шпаковский',
    role: 'Fullstack-разработчик',
    text: 'Мозг системы: отвечает за всё — от базы данных до API и логики приложения. Добрый, честный и просто красавчик.',
    photos: [{ src: asset('/images/team-arseniy.webp'), focus: 'center 30%' }],
  },
  {
    name: 'Каролина Катунцева',
    role: 'UI / UX-дизайнер',
    text: 'Создаёт интерфейс и дизайн-систему, опираясь на опыт танцевального коллектива. Внутреннее сердце проекта: вкладывает душу в каждую деталь.',
    photos: [{ src: asset('/images/team-karolina.webp'), focus: 'center 28%' }],
  },
  {
    name: 'Елизавета Новикова',
    role: 'HR и аналитика',
    text: 'Внешнее сердце проекта: люди, аналитика и связь с теми, для кого мы делаем TRUST DANCE.',
    photos: [
      { src: asset('/images/team-elizaveta.webp'), focus: 'center 25%' },
      { src: asset('/images/team-elizaveta-2.webp'), focus: 'center 25%' },
    ],
  },
  {
    name: 'Михаил Кузьмин',
    role: 'Разработчик ИИ',
    text: 'Отвечает за искусственный интеллект в TRUST DANCE.',
    photos: [{ src: asset('/images/team-mikhail.webp'), focus: 'center 25%' }],
  },
]
