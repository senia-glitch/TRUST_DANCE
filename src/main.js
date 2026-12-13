import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './assets/styles.css'
import './assets/product.css'
import './assets/editor.css'

createApp(App).use(router).mount('#app')
