import { asset } from './asset.js'

// The people behind TRUST DANCE, shown on the home page and on «О нас». The first one is the founder.
export const team = [
  {
    name: 'Алёна Рудакова',
    role: 'Основатель и руководитель проекта',
    text: 'Стратегия, коммуникации и развитие продукта. Позитивная активистка, основатель многих проектов — и просто хороший человек.',
    photo: asset('/images/team-alena.webp'),
    focus: 'center 30%',
  },
  {
    name: 'Арсений Шпаковский',
    role: 'Fullstack-разработчик',
    text: 'Мозг системы: серверная часть, API и базы данных, связь backend с интерфейсом. Добрый, честный и просто красавчик.',
    photo: asset('/images/team-arseniy.webp'),
    focus: 'center 30%',
  },
  {
    name: 'Каролина Катунева',
    role: 'UI/UX-дизайнер и разработчик интерфейса',
    text: 'Проектирует и верстает интерфейс сайта, ведёт дизайн-систему, опираясь на опыт танцевального коллектива.',
    photo: asset('/images/team-karolina.webp'),
    focus: 'center 28%',
  },
  {
    name: 'Елизавета Новикова',
    role: 'Аналитик, PM и HR',
    text: 'Внешнее сердце проекта: исследования, roadmap и обратная связь, работа с людьми и с теми, для кого мы делаем TRUST DANCE.',
    photo: asset('/images/team-elizaveta.webp'),
    focus: 'center 25%',
  },
  {
    name: 'Михаил Кузьмин',
    role: 'Разработчик ИИ и 3D',
    text: 'Искусственный интеллект проекта, 3D-визуализация и захват движений.',
    photo: asset('/images/team-mikhail.webp'),
    focus: 'center 20%',
  },
]
