<script setup>
import BrandLogo from './BrandLogo.vue'
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer__inner">
      <div class="footer-links">
        <div class="footer-column">
          <h3>Информация <span>⌄</span></h3>
          <RouterLink to="/guide">Документация</RouterLink>
          <RouterLink to="/plans">Для физ. лиц</RouterLink>
          <RouterLink to="/plans?type=business">Для юр. лиц</RouterLink>
          <a href="mailto:trustdance@gmail.com">Поддержка</a>
          <RouterLink to="/plans">Подписка</RouterLink>
        </div>
        <div class="footer-column">
          <h3>О нас <span>⌄</span></h3>
          <RouterLink to="/about">О компании</RouterLink>
          <RouterLink to="/about#story">О проекте</RouterLink>
          <RouterLink to="/about#team">Команда</RouterLink>
        </div>
        <div class="footer-column">
          <h3>Дополнительно <span>⌄</span></h3>
          <RouterLink to="/videos">Видео каталог</RouterLink>
          <RouterLink to="/features">Видео уроки</RouterLink>
          <RouterLink to="/guide">Инструкция</RouterLink>
          <RouterLink to="/extensions">Пакет расширений</RouterLink>
        </div>
      </div>

      <div class="footer-contact">
        <a class="footer-phone" href="tel:88005553535">8-800-555-35-35</a>
        <a href="mailto:trustdance@gmail.com">trustdance@gmail.com</a>
        <div class="social-links" aria-label="Социальные сети">
          <a href="https://t.me/" aria-label="Telegram">✈</a>
          <a href="https://vk.com/" aria-label="ВКонтакте">ᴠк</a>
          <a href="https://ok.ru/" aria-label="Одноклассники">◎</a>
        </div>
      </div>
    </div>
    <div class="site-footer__bottom">
      <span>г. Иркутск</span>
      <RouterLink class="footer-wordmark" to="/" aria-label="Trust Dance — главная"><BrandLogo small /></RouterLink>
      <span class="footer-copy">© Trust Dance, 2026</span>
    </div>
  </footer>
</template>
