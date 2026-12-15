<script setup>
import BrandLogo from '../components/BrandLogo.vue'
import ThemeToggle from '../components/ThemeToggle.vue'
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DialogPanel from '../components/DialogPanel.vue'
import { api, setToken } from '../lib/api'
import { notify } from '../lib/ui'
import { resetAccount } from '../lib/workspaceStore'

const route = useRoute()
const router = useRouter()
const submitting = ref(false)
const showPassword = ref(false)
const forgotOpen = ref(false)
const form = reactive({ username: '', password: '' })
const forgotEmail = ref('')

function redirectTarget() {
  const target = route.query.redirect
  return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') ? target : '/app'
}

async function submitLogin() {
  if (submitting.value) return
  submitting.value = true
  try {
    const session = await api('/auth/login', { method: 'POST', auth: false, body: { login: form.username, password: form.password } })
    resetAccount()
    setToken(session.access_token)
    form.password = ''
    notify(`Добро пожаловать, ${session.user.name}!`)
    router.push(redirectTarget())
  } catch (error) {
    notify(error.message, 'error')
  } finally {
    submitting.value = false
  }
}

function sendReset() {
  forgotOpen.value = false
  forgotEmail.value = ''
  notify('Восстановление пароля по почте пока не подключено. Обратитесь в поддержку Trust Dance.', 'error')
}

function socialLogin(name) {
  notify(`Вход через ${name} пока недоступен.`)
}
</script>

<template>
  <main class="auth-page auth-page--login">
    <div class="auth-page__photo" aria-hidden="true"></div>
    <div class="auth-page__grain" aria-hidden="true"></div>
    <ThemeToggle floating />
    <div class="auth-layout auth-layout--login">
      <section class="auth-welcome">
        <RouterLink class="auth-brand" to="/" aria-label="Trust Dance — главная"><BrandLogo /></RouterLink>
        <p class="eyebrow">Танец начинается с идеи</p>
        <h1>Добро<br />пожаловать!</h1>
        <p>Ещё нет аккаунта?<br /><span>Создайте его за минуту.</span></p>
        <RouterLink class="button button--primary" to="/register">Зарегистрироваться <span>↗</span></RouterLink>
      </section>

      <section class="auth-form-panel">
        <div class="auth-form-heading"><p class="eyebrow">Рады видеть вас снова</p><h2>Вход в аккаунт</h2><p>Продолжите работу над постановкой</p></div>
        <form class="auth-form" @submit.prevent="submitLogin">
          <label class="field-label">Имя пользователя или почта<input v-model="form.username" required autocomplete="username" placeholder="Введите имя пользователя или почту" /></label>
          <label class="field-label field-label--password">Пароль<input v-model="form.password" required :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="Введите пароль" /><button type="button" :aria-label="showPassword ? 'Скрыть пароль' : 'Показать пароль'" @click="showPassword = !showPassword">{{ showPassword ? '◉' : '◎' }}</button></label>
          <button class="auth-forgot" type="button" @click="forgotOpen = true">Забыли пароль?</button>
          <button class="button button--primary button--full auth-submit" type="submit" :disabled="submitting">{{ submitting ? 'Входим…' : 'Войти' }}</button>
        </form>
        <div class="auth-social"><span>Войти с помощью</span><div><button type="button" aria-label="Telegram" @click="socialLogin('Telegram')">✈</button><button type="button" aria-label="ВКонтакте" @click="socialLogin('ВКонтакте')">ᴠк</button><button type="button" aria-label="Одноклассники" @click="socialLogin('Одноклассники')">◎</button></div></div>
        <p class="auth-mobile-switch">Нет аккаунта? <RouterLink to="/register">Создать аккаунт</RouterLink></p>
      </section>
    </div>
  </main>

  <DialogPanel v-model="forgotOpen" title="Восстановление пароля">
    <form class="form-stack" @submit.prevent="sendReset">
      <p class="modal-note">Укажите почту, привязанную к аккаунту. Отправка писем для сброса пароля в этой версии ещё не подключена.</p>
      <label class="field-label">Электронная почта<input v-model="forgotEmail" required type="email" placeholder="name@example.com" /></label>
      <button class="button button--primary button--full" type="submit">Продолжить</button>
    </form>
  </DialogPanel>
</template>
