<script setup>
import { asset } from '../lib/asset.js'
const features = [
  {
    number: '01',
    title: 'Захват движений',
    text: 'Записывайте движение через камеру смартфона без сложного оборудования и специальных костюмов. Сохраните удачный фрагмент и возвращайтесь к нему в любой момент.',
    bullets: ['Запись через камеру смартфона', 'Библиотека сохранённых движений', 'Быстрый просмотр результата'],
    image: asset('/images/editor-animation.webp'),
    imageAlt: 'Скриншот редактора анимации из макета Trust Dance',
  },
  {
    number: '02',
    title: 'Модель',
    text: 'Подберите тип модели и количество танцоров для сцены. Посмотрите на выбранную композицию с разных ракурсов, прежде чем перейти к деталям.',
    bullets: ['Выбор аватара и состава группы', 'Настройка сцены под постановку', 'Просмотр в 3D'],
    image: asset('/images/models/model-catalog.webp'),
    imageAlt: 'Каталог 3D-моделей из макета Trust Dance',
  },
  {
    number: '03',
    title: 'Анимации',
    text: 'Создавайте библиотеку движений, назначайте сохранённую анимацию группе танцоров или проекту и редактируйте её на временной шкале кадров.',
    bullets: ['Повторное использование движений', 'Точная настройка по кадрам', 'Удобная временная шкала'],
    image: asset('/images/references/animation-canvas.webp'),
    imageAlt: 'Рабочая область анимации из макета Trust Dance',
  },
  {
    number: '04',
    title: '3D-редактор сцены',
    text: 'Работайте с выбранной сценой: изменяйте параметры пространства и расставляйте модели. Редактор показывает выбранного танцора и точку времени.',
    bullets: ['Настройка пространства', 'Позиции и траектории моделей', 'Список компонентов аватара'],
    image: asset('/images/references/scene-canvas.webp'),
    imageAlt: 'Сцена с контрольными точками из макета Trust Dance',
  },
  {
    number: '05',
    title: '2D-режим — вид сверху',
    text: 'Создавайте постановку и осматривайте перемещение танцоров в плоском виде. Переключайтесь между 2D и 3D, чтобы увидеть сцену с нужной перспективы.',
    bullets: ['Понятная схема перемещений', 'Переключение 2D / 3D', 'Контроль рисунка танца'],
    image: asset('/images/references/scene-canvas.webp'),
    imageAlt: 'Вид рабочей сцены сверху из макета Trust Dance',
  },
]
</script>

<template>
  <main class="page page--inner page--features">
    <section class="container page-heading page-heading--wide">
      <p class="eyebrow">Творчество в новом измерении</p>
      <h1>Возможности<br /><span class="heading-accent">и преимущества</span></h1>
      <p>Всё необходимое, чтобы увидеть постановку целиком — от первого движения до финальной сцены.</p>
    </section>

    <section class="container feature-list">
      <article v-for="(feature, index) in features" :key="feature.number" class="feature-row" :class="{ 'feature-row--reverse': index % 2 === 1 }">
        <div class="feature-row__copy">
          <span class="feature-row__number">{{ feature.number }} <i></i></span>
          <h2>{{ feature.title }}</h2>
          <p>{{ feature.text }}</p>
          <ul class="feature-checks">
            <li v-for="bullet in feature.bullets" :key="bullet"><span>✓</span>{{ bullet }}</li>
          </ul>
        </div>
        <div class="feature-row__visual">
          <img class="feature-screenshot" :src="feature.image" :alt="feature.imageAlt" />
          <span class="feature-row__visual-caption">Интерфейс платформы · демо-макет</span>
        </div>
      </article>
    </section>

    <section class="container feature-cta">
      <div>
        <p class="eyebrow">Начните с идеи</p>
        <h2>Пусть ваша постановка<br />обретёт форму</h2>
      </div>
      <RouterLink class="button button--primary" to="/register">Создать первый проект <span>↗</span></RouterLink>
    </section>
  </main>
</template>
