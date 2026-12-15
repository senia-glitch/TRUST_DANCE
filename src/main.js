import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { onUnauthorized } from './lib/api'
import { onSaveError, resetAccount } from './lib/workspaceStore'
import { notify } from './lib/ui'
import { initTheme } from './lib/theme'
import './assets/styles.css'
import './assets/product.css'
import './assets/editor.css'

onUnauthorized((message) => {
  resetAccount()
  notify(message, 'error')
  const current = router.currentRoute.value
  if (current.meta.product) router.push({ name: 'login', query: { redirect: current.fullPath } })
})
onSaveError((message) => notify(message, 'error'))

initTheme()
createApp(App).use(router).mount('#app')
