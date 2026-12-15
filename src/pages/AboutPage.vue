<script setup>
import { asset } from '../lib/asset.js'
const team = [
  { initials: 'АР', name: 'Алёна Рудакова', role: 'Руководитель проекта', text: 'Стратегия, коммуникации и развитие продукта.' },
  { initials: 'МК', name: 'Михаил Кузьмин', role: 'Frontend / 3D-разработчик', text: '3D-визуализация и захват движений.' },
  { initials: 'АС', name: 'Арсений Шпаковский', role: 'Backend-разработчик', text: 'Серверная часть, API и базы данных.' },
  { initials: 'ЕН', name: 'Елизавета Новикова', role: 'Аналитик / PM', text: 'Исследования, roadmap и обратная связь.' },
]
const values = [
  { number: '01', title: 'Простота', text: 'Убираем лишнее. Инструмент должен быть понятным с первого знакомства.' },
  { number: '02', title: 'Доступность', text: 'Создаём пространство, где можно работать без дорогого оборудования.' },
  { number: '03', title: 'Культура и наследие', text: 'Помогаем сохранять танцевальное искусство в цифровом формате.' },
]
</script>

<template>
  <main class="page page--inner page--about">
    <section class="container about-hero">
      <p class="eyebrow">Наша история</p>
      <h1>Мы верим,<br /><span class="heading-accent">что танец можно увидеть</span></h1>
      <p class="about-hero__lead">TRUST DANCE — команда молодых специалистов из Иркутска, которые соединяют танец и технологии, чтобы у хореографов оставалось больше времени на творчество.</p>
      <div class="about-hero__stats"><div><strong>2025</strong><span>год основания идеи</span></div><div><strong>22</strong><span>интервью с хореографами</span></div><div><strong>3D</strong><span>визуализация до репетиции</span></div></div>
    </section>

    <section id="story" class="container story-section">
      <div class="story-section__label"><span class="eyebrow">Как всё началось</span><span class="story-section__line"></span></div>
      <div class="story-section__content"><h2>История проекта</h2><p>Всё началось в 2025 году, когда мы участвовали в акселераторе «Стартап как диплом» в Иркутском ГАУ. Мы заметили одну проблему: хореографы тратят часы на бумажные схемы и слайды, а на репетиции всё равно приходится объяснять постановку заново.</p><p>Мы спросили себя: «А что, если хореограф увидит свой танец в 3D ещё до того, как войдёт в зал?» Так появилась идея TRUST DANCE — платформы, которая превращает обычное видео движения в цифровую постановку.</p><blockquote>«Технологии должны освобождать место для творчества, а не отнимать его»</blockquote></div>
    </section>

    <section id="team" class="container team-section">
      <div class="section-heading section-heading--left"><p class="eyebrow">Те, кто создаёт TRUST DANCE</p><h2 class="section-title">Наша команда</h2></div>
      <div class="team-grid">
        <article class="team-card team-card--featured"><img :src="asset('/images/team-karolina.webp')" alt="Каролина Катунева" /><div class="team-card__body"><span class="team-card__role">UI / UX</span><h3>Каролина Катунева</h3><p>Создаёт интерфейс и дизайн-систему, опираясь на опыт танцевального коллектива.</p></div></article>
        <article v-for="member in team" :key="member.name" class="team-card team-card--initials"><div class="team-card__avatar">{{ member.initials }}</div><div class="team-card__body"><span class="team-card__role">{{ member.role }}</span><h3>{{ member.name }}</h3><p>{{ member.text }}</p></div></article>
      </div>
    </section>

    <section class="values-band">
      <div class="container">
        <div class="section-heading section-heading--left"><p class="eyebrow">То, что для нас важно</p><h2 class="section-title">Наши ценности</h2></div>
        <div class="values-grid"><article v-for="value in values" :key="value.number"><span>{{ value.number }}</span><h3>{{ value.title }}</h3><p>{{ value.text }}</p></article></div>
      </div>
    </section>

    <section class="container partner-section">
      <div><p class="eyebrow">Растём вместе</p><h2>Наши партнёры</h2><p>Благодарны тем, кто поддержал нас на старте и помогает развивать проект.</p></div>
      <div class="partner-tags"><span>Иркутский ГАУ</span><span>Современная академия бизнеса</span><span>Танцевальные студии Иркутска</span><span>Форум «Байкал»</span></div>
    </section>

    <section class="container about-cta"><p class="eyebrow">Создаём культуру вместе</p><h2>Танец заслуживает<br />цифрового пространства</h2><RouterLink class="button button--primary" to="/register">Попробовать TRUST DANCE <span>↗</span></RouterLink></section>
  </main>
</template>
