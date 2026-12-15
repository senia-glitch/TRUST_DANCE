<script setup>
const chapters = [
  {
    number: '01',
    title: 'Начало работы',
    text: 'Перейдите на сайт TRUST DANCE и выберите «Войти» или «Зарегистрироваться». После создания аккаунта вам станет доступен пробный период. В личном кабинете нажмите «Создать проект» и придумайте ему название.',
    note: 'Например: «Постановка для выступления»',
  },
  {
    number: '02',
    title: 'Запишите движение',
    text: 'Откройте раздел «Запись движения», разрешите доступ к камере и нажмите «Записать». Выполните движение, затем завершите запись и сохраните результат — через несколько секунд он будет доступен как 3D-анимация.',
    note: 'Для записи выберите хорошо освещённое место и оставьте пространство вокруг себя.',
  },
  {
    number: '03',
    title: 'Переключайтесь между режимами',
    text: 'Используйте переключатель 2D / 3D. В 3D-режиме можно осматривать сцену с разных ракурсов. В 2D-режиме видна схема сверху: танцоры и направления их движения.',
    note: 'Меняйте ракурс в любой момент — проект сохранит выбранные позиции.',
  },
  {
    number: '04',
    title: 'Добавьте танцоров и настройте траектории',
    text: 'Выберите персонажа из библиотеки, добавьте его на сцену и задайте движение. В 2D-режиме нарисуйте путь стрелкой. Настройте время начала и окончания, чтобы синхронизировать участников.',
    note: 'Для нескольких участников повторите шаги и сверьте временные шкалы.',
  },
  {
    number: '05',
    title: 'Сохраните и экспортируйте проект',
    text: 'Нажмите «Сохранить», чтобы не потерять изменения. Когда постановка готова, выберите «Экспорт» и подготовьте результат для просмотра, презентации или командной работы.',
    note: 'Проекты сохраняются в личном кабинете — к ним можно вернуться позже.',
  },
]
</script>

<template>
  <main class="page page--inner page--guide">
    <section class="container page-heading page-heading--wide">
      <p class="eyebrow">Быстрый старт</p>
      <h1>Инструкция</h1>
      <p>Пройдите путь от первого проекта до готовой постановки. Всё необходимое — в пяти шагах.</p>
    </section>

    <section class="container guide-layout">
      <aside class="guide-toc">
        <p class="eyebrow">Содержание</p>
        <a v-for="chapter in chapters" :key="chapter.number" :href="`#step-${chapter.number}`"><span>{{ chapter.number }}</span>{{ chapter.title }}</a>
        <a href="#help"><span>?</span>Нужна помощь?</a>
      </aside>
      <div class="guide-content">
        <article v-for="chapter in chapters" :id="`step-${chapter.number}`" :key="chapter.number" class="guide-step">
          <span class="guide-step__number">{{ chapter.number }}</span>
          <div><h2>{{ chapter.title }}</h2><p>{{ chapter.text }}</p><div class="guide-step__note"><span>✦</span>{{ chapter.note }}</div></div>
        </article>
        <section id="help" class="guide-help">
          <p class="eyebrow">Мы рядом</p>
          <h2>Нужна помощь?</h2>
          <p>Если у вас возникли вопросы, напишите нам — команда TRUST DANCE подскажет, с чего начать.</p>
          <a class="button button--outline" href="mailto:trustdance@gmail.com">Написать в поддержку <span>↗</span></a>
        </section>
      </div>
    </section>
  </main>
</template>
