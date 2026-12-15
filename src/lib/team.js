import { asset } from './asset.js'

// The people behind TRUST DANCE, shown on the home page and on «О нас». The first one is the founder.
export const team = [
  {
    name: 'Алёна Рудакова',
    role: 'Основатель проекта, backend-разработчик',
    text: 'Позитивная активистка и backend-разработчик, основатель многих проектов — и просто хороший человек.',
    photo: asset('/images/team-alena.webp'),
    focus: 'center 30%',
  },
  {
    name: 'Арсений Шпаковский',
    role: 'Fullstack-разработчик',
    text: 'Мозг системы: отвечает за всё — от базы данных до API и логики приложения. Добрый, честный и просто красавчик.',
    photo: asset('/images/team-arseniy.webp'),
    focus: 'center 30%',
  },
  {
    name: 'Каролина Катунева',
    role: 'UI / UX-дизайнер',
    text: 'Создаёт интерфейс и дизайн-систему, опираясь на опыт танцевального коллектива. Внутреннее сердце проекта: вкладывает душу в каждую деталь.',
    photo: asset('/images/team-karolina.webp'),
    focus: 'center 28%',
  },
  {
    name: 'Елизавета Новикова',
    role: 'HR и аналитика',
    text: 'Внешнее сердце проекта: люди, аналитика и связь с теми, для кого мы делаем TRUST DANCE.',
    photo: asset('/images/team-elizaveta.webp'),
    focus: 'center 25%',
  },
  {
    name: 'Михаил Кузьмин',
    role: 'Разработчик ИИ',
    text: 'Отвечает за искусственный интеллект в TRUST DANCE.',
    photo: asset('/images/team-mikhail.webp'),
    focus: 'center 20%',
  },
]
