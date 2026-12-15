import { createRouter, createWebHistory } from 'vue-router'
import { BASE_PATH } from './lib/asset.js'
import HomePage from './pages/HomePage.vue'
import VideosPage from './pages/VideosPage.vue'
import FeaturesPage from './pages/FeaturesPage.vue'
import PlansPage from './pages/PlansPage.vue'
import ExtensionsPage from './pages/ExtensionsPage.vue'
import CheckoutPage from './pages/CheckoutPage.vue'
import LoginPage from './pages/LoginPage.vue'
import RegisterPage from './pages/RegisterPage.vue'
import GuidePage from './pages/GuidePage.vue'
import AboutPage from './pages/AboutPage.vue'
import ReviewsPage from './pages/ReviewsPage.vue'
import DashboardPage from './pages/DashboardPage.vue'
import LibraryPage from './pages/LibraryPage.vue'
import WorkspacePage from './pages/WorkspacePage.vue'
import { isSignedIn } from './lib/api'
import { loadAccount } from './lib/workspaceStore'
import { notify } from './lib/ui'

const router = createRouter({
  history: createWebHistory(BASE_PATH),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/videos', name: 'videos', component: VideosPage },
    { path: '/features', name: 'features', component: FeaturesPage },
    { path: '/plans', name: 'plans', component: PlansPage },
    { path: '/extensions', name: 'extensions', component: ExtensionsPage },
    { path: '/checkout', name: 'checkout', component: CheckoutPage },
    { path: '/login', name: 'login', component: LoginPage },
    { path: '/register', name: 'register', component: RegisterPage },
    { path: '/guide', name: 'guide', component: GuidePage },
    { path: '/about', name: 'about', component: AboutPage },
    { path: '/reviews', name: 'reviews', component: ReviewsPage },
    { path: '/app', name: 'dashboard', component: DashboardPage, meta: { product: true } },
    { path: '/workspace', redirect: '/app' },
    { path: '/workspace/:projectId', name: 'workspace', component: WorkspacePage, meta: { product: true } },
    { path: '/library/:kind', name: 'library', component: LibraryPage, meta: { product: true } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0, behavior: 'smooth' }
  },
})

router.beforeEach(async (to, from) => {
  if (!to.meta.product) return true
  if (!isSignedIn()) return { name: 'login', query: { redirect: to.fullPath } }
  try {
    await loadAccount()
    return true
  } catch (error) {
    if (error?.status === 401) return { name: 'login', query: { redirect: to.fullPath } }
    notify(error?.message || 'Не удалось загрузить кабинет.', 'error')
    // On a first visit there is no previous page to stay on.
    return from.matched.length ? false : { name: 'home' }
  }
})

export default router
