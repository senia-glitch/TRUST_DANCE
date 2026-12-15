<script setup>
import BrandLogo from '../components/BrandLogo.vue'
import ThemeToggle from '../components/ThemeToggle.vue'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, setToken } from '../lib/api'
import { notify } from '../lib/ui'
import { resetAccount } from '../lib/workspaceStore'

const router = useRouter()
const showPassword = ref(false)
const submitting = ref(false)
const form = reactive({ username: '', email: '', password: '', agree: false })

async function submitRegistration() {
  if (submitting.value) return
  submitting.value = true
  try {
    const session = await api('/auth/register', {
      method: 'POST',
      auth: false,
      body: { username: form.username, email: form.email, password: form.password },
    })
    resetAccount()
    setToken(session.access_token)
    form.password = ''
    notify(`Аккаунт создан. Добро пожаловать, ${session.user.name}!`)
    router.push('/app')
  } catch (error) {
    notify(error.message, 'error')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="auth-page auth-page--register">
    <div class="auth-page__photo" aria-hidden="true"></div>
    <div class="auth-page__grain" aria-hidden="true"></div>
    <ThemeToggle floating />
    <div class="auth-layout auth-layout--register">
      <section class="auth-form-panel auth-form-panel--register">
        <RouterLink class="auth-brand auth-brand--mobile" to="/" aria-label="Trust Dance — главная"><BrandLogo /></RouterLink>
        <div class="auth-form-heading"><p class="eyebrow">Ваше пространство для идей</p><h2>Регистрация</h2><p>Начните бесплатно — пробный период 14 дней</p></div>
        <form class="auth-form" @submit.prevent="submitRegistration">
          <label class="field-label">Имя пользователя<input v-model="form.username" required autocomplete="username" placeholder="Как к вам обращаться" /></label>
          <label class="field-label">Электронная почта<input v-model="form.email" required type="email" autocomplete="email" placeholder="name@example.com" /></label>
          <label class="field-label field-label--password">Пароль<input v-model="form.password" required minlength="8" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="Не менее 8 символов" /><button type="button" :aria-label="showPassword ? 'Скрыть пароль' : 'Показать пароль'" @click="showPassword = !showPassword">{{ showPassword ? '◉' : '◎' }}</button></label>
          <label class="auth-consent"><input v-model="form.agree" type="checkbox" required /><span>Я принимаю условия использования и политику конфиденциальности</span></label>
          <button class="button button--primary button--full auth-submit" type="submit" :disabled="submitting">{{ submitting ? 'Создаём…' : 'Создать аккаунт' }} <span>↗</span></button>
        </form>
        <div class="auth-social"><span>Или зарегистрируйтесь с помощью</span><div><button type="button" aria-label="Telegram" @click="notify('Регистрация через соцсети пока недоступна.')">✈</button><button type="button" aria-label="ВКонтакте" @click="notify('Регистрация через соцсети пока недоступна.')">ᴠк</button><button type="button" aria-label="Одноклассники" @click="notify('Регистрация через соцсети пока недоступна.')">◎</button></div></div>
        <p class="auth-mobile-switch">Уже есть аккаунт? <RouterLink to="/login">Войти</RouterLink></p>
      </section>
      <section class="auth-welcome auth-welcome--register">
        <RouterLink class="auth-brand" to="/" aria-label="Trust Dance — главная"><BrandLogo /></RouterLink>
        <p class="eyebrow">С возвращением</p>
        <h1>Рады, что<br />вы с нами</h1>
        <p>Уже есть аккаунт?<br /><span>Продолжайте создавать.</span></p>
        <RouterLink class="button button--outline" to="/login">Войти в аккаунт <span>↗</span></RouterLink>
      </section>
    </div>
  </main>
</template>
