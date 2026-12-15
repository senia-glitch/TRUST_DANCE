<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DialogPanel from '../components/DialogPanel.vue'
import { isSignedIn } from '../lib/api'
import { notify } from '../lib/ui'
import { checkout, loadAccount } from '../lib/workspaceStore'

const route = useRoute()
const router = useRouter()
const submitting = ref(false)
const activeUntil = ref('')
const method = ref('card')
const successOpen = ref(false)
const form = reactive({
  cardNumber: '',
  expiry: '',
  cvc: '',
  fullName: '',
  country: '',
  email: '',
})

const plan = computed(() => route.query.plan === 'advanced' ? 'Продвинутая версия' : 'Базовая версия')
const account = computed(() => route.query.type === 'business' ? 'Юридическое лицо' : 'Физическое лицо')
const price = computed(() => route.query.plan === 'advanced' ? 600 : 400)

function formatCard(event) {
  const digits = event.target.value.replace(/\D/g, '').slice(0, 16)
  form.cardNumber = digits.replace(/(.{4})/g, '$1 ').trim()
}

async function submitOrder() {
  if (submitting.value) return
  if (!isSignedIn()) {
    notify('Войдите в аккаунт, чтобы оформить подписку.', 'error')
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  submitting.value = true
  try {
    await loadAccount()
    // Only the tariff choice is sent; card and address fields never leave the browser.
    const result = await checkout(route.query.plan === 'advanced' ? 'advanced' : 'basic', route.query.type === 'business' ? 'business' : 'physical')
    activeUntil.value = new Date(result.expires_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
    form.cardNumber = ''
    form.expiry = ''
    form.cvc = ''
    successOpen.value = true
    notify('Подписка оформлена — оплата не списывалась.')
  } catch (error) {
    if (error.status !== 401) notify(error.message, 'error')
    else router.push({ name: 'login', query: { redirect: route.fullPath } })
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="page page--inner page--checkout">
    <section class="container checkout-intro">
      <RouterLink class="back-link" to="/plans">← Вернуться к тарифам</RouterLink>
      <p class="eyebrow">Последний шаг</p>
      <h1>Оформление подписки</h1>
      <p>Проверьте выбранный тариф. Оплата пока не подключена: подписка активируется без списания средств.</p>
    </section>

    <section class="container checkout-card">
      <form class="checkout-form" @submit.prevent="submitOrder">
        <div class="checkout-section">
          <div class="checkout-section__heading"><span>01</span><h2>Способ оплаты</h2></div>
          <div class="payment-choice-grid">
            <button class="payment-choice" :class="{ 'payment-choice--selected': method === 'card' }" type="button" @click="method = 'card'">
              <span class="payment-choice__radio"></span><span>Банковская карта</span><b class="card-symbol">▰</b>
            </button>
            <button class="payment-choice" :class="{ 'payment-choice--selected': method === 'paypal' }" type="button" @click="method = 'paypal'">
              <span class="payment-choice__radio"></span><span>PayPal</span><b class="paypal-symbol">P</b>
            </button>
          </div>
          <template v-if="method === 'card'">
            <label class="field-label">Номер карты<input v-model="form.cardNumber" required inputmode="numeric" autocomplete="cc-number" maxlength="19" placeholder="0000 0000 0000 0000" @input="formatCard" /></label>
            <div class="field-row">
              <label class="field-label">Срок действия<input v-model="form.expiry" required autocomplete="cc-exp" placeholder="ММ / ГГ" maxlength="7" /></label>
              <label class="field-label">CVC / CVV<input v-model="form.cvc" required inputmode="numeric" autocomplete="cc-csc" placeholder="•••" maxlength="4" /></label>
            </div>
          </template>
          <div v-else class="paypal-message"><span class="paypal-symbol">P</span><p>Оплата через PayPal пока не подключена: подписка активируется без перехода на платёжную страницу.</p></div>
        </div>

        <div class="checkout-section">
          <div class="checkout-section__heading"><span>02</span><h2>Платёжный адрес</h2></div>
          <label class="field-label">Имя и фамилия<input v-model="form.fullName" required autocomplete="name" placeholder="Как к вам обращаться" /></label>
          <label class="field-label">Страна или регион<input v-model="form.country" required autocomplete="country-name" placeholder="Например, Россия" /></label>
          <label class="field-label">Электронная почта<input v-model="form.email" required type="email" autocomplete="email" placeholder="name@example.com" /></label>
          <p class="privacy-note">Данные карты и адреса не отправляются на сервер и не сохраняются: на сервер уходит только выбранный тариф.</p>
        </div>

        <button class="button button--primary button--full checkout-submit" type="submit" :disabled="submitting">{{ submitting ? 'Оформляем…' : 'Подтвердить заказ' }} <span>↗</span></button>
      </form>

      <aside class="order-summary">
        <p class="eyebrow">Ваш выбор</p>
        <div class="order-summary__brand"><span class="brand-monogram">TD</span><span>Trust Dance<br /><small>Подписка на 1 месяц</small></span></div>
        <div class="order-summary__plan"><span>{{ account }}</span><strong>{{ plan }}</strong><small>Доступ к платформе на 1 месяц</small></div>
        <ul class="order-perks"><li>3D-сцены и модели</li><li>Библиотека движений</li><li>Экспорт постановки</li><li>Доступ к обучающим материалам</li></ul>
        <div class="order-summary__line"><span>Стоимость покупки</span><b>{{ price }} ₽</b></div>
        <div class="order-summary__line"><span>Скидка</span><b>0 ₽</b></div>
        <div class="order-summary__total"><span>Итого за месяц</span><strong>{{ price }} ₽</strong></div>
        <p class="order-summary__notice">Макет оплаты: средства не списываются.</p>
      </aside>
    </section>
  </main>

  <DialogPanel v-model="successOpen" title="Готово!">
    <div class="success-state">
      <span class="success-state__icon">✓</span>
      <p>Тариф «{{ plan }}» активен до {{ activeUntil }} Реальная оплата не выполнялась.</p>
      <RouterLink class="button button--primary button--full" to="/app">В личный кабинет</RouterLink>
    </div>
  </DialogPanel>
</template>
