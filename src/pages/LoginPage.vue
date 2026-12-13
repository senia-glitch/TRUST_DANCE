<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import DialogPanel from '../components/DialogPanel.vue'
import { notify } from '../lib/ui'

const router = useRouter()
const showPassword = ref(false)
const forgotOpen = ref(false)
const form = reactive({ username: '', password: '' })
const forgotEmail = ref('')

function submitLogin() {
  window.localStorage.setItem('trustdans-demo-session', JSON.stringify({ username: form.username, signedInAt: new Date().toISOString() }))
  notify(`Демо-вход выполнен. Добро пожаловать, ${form.username}!`)
  router.push('/app')
}

function sendReset() {
  forgotOpen.value = false
  forgotEmail.value = ''
  notify('Если бы сервер был подключён, инструкция пришла бы на вашу почту.')
}

function socialLogin(name) {
  notify(`Вход через ${name} пока недоступен в демо-макете.`)
}
</script>

<template>
  <main class="auth-page auth-page--login">
    <div class="auth-page__photo" aria-hidden="true"></div>
    <div class="auth-page__grain" aria-hidden="true"></div>
    <div class="auth-layout auth-layout--login">
      <section class="auth-welcome">
        <RouterLink class="auth-brand" to="/">Trust<span>Dans</span></RouterLink>
        <p class="eyebrow">Танец начинается с идеи</p>
        <h1>Добро<br />пожаловать!</h1>
        <p>Ещё нет аккаунта?<br /><span>Создайте его за минуту.</span></p>
        <RouterLink class="button button--primary" to="/register">Зарегистрироваться <span>↗</span></RouterLink>
      </section>

      <section class="auth-form-panel">
        <div class="auth-form-heading"><p class="eyebrow">Рады видеть вас снова</p><h2>Вход в аккаунт</h2><p>Продолжите работу над постановкой</p></div>
        <form class="auth-form" @submit.prevent="submitLogin">
          <label class="field-label">Имя пользователя<input v-model="form.username" required autocomplete="username" placeholder="Введите имя пользователя" /></label>
          <label class="field-label field-label--password">Пароль<input v-model="form.password" required :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="Введите пароль" /><button type="button" :aria-label="showPassword ? 'Скрыть пароль' : 'Показать пароль'" @click="showPassword = !showPassword">{{ showPassword ? '◉' : '◎' }}</button></label>
          <button class="auth-forgot" type="button" @click="forgotOpen = true">Забыли пароль?</button>
          <button class="button button--outline button--full auth-submit" type="submit">Войти</button>
        </form>
        <div class="auth-social"><span>Войти с помощью</span><div><button type="button" aria-label="Telegram" @click="socialLogin('Telegram')">✈</button><button type="button" aria-label="ВКонтакте" @click="socialLogin('ВКонтакте')">ᴠк</button><button type="button" aria-label="Одноклассники" @click="socialLogin('Одноклассники')">◎</button></div></div>
        <p class="auth-mobile-switch">Нет аккаунта? <RouterLink to="/register">Создать аккаунт</RouterLink></p>
      </section>
    </div>
  </main>

  <DialogPanel v-model="forgotOpen" title="Восстановление пароля">
    <form class="form-stack" @submit.prevent="sendReset">
      <p class="modal-note">Укажите почту, привязанную к аккаунту. В этой версии запрос не отправляется на сервер.</p>
      <label class="field-label">Электронная почта<input v-model="forgotEmail" required type="email" placeholder="name@example.com" /></label>
      <button class="button button--primary button--full" type="submit">Продолжить</button>
    </form>
  </DialogPanel>
</template>
