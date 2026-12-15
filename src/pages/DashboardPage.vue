<script setup>
import { asset } from '../lib/asset.js'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppShell from '../components/AppShell.vue'
import DialogPanel from '../components/DialogPanel.vue'
import { addProject, removeProject, updateProfile, workspace } from '../lib/workspaceStore'
import { notify } from '../lib/ui'

const router = useRouter()
const createDialogOpen = ref(false)
const profileDialogOpen = ref(false)
const deleteDialogOpen = ref(false)
const projectToDelete = ref(null)
const projectName = ref('')
const profileDraft = reactive({ name: '', email: '', phone: '' })
const busy = ref(false)

async function withBusy(action) {
  if (busy.value) return
  busy.value = true
  try {
    await action()
  } catch (error) {
    notify(error.message, 'error')
  } finally {
    busy.value = false
  }
}

function openProject(project) {
  workspace.activeProjectId = project.id
  router.push(`/workspace/${project.id}`)
}

function createAndOpenProject() {
  return withBusy(async () => {
    const project = await addProject(projectName.value || 'Новый проект')
    projectName.value = ''
    createDialogOpen.value = false
    router.push(`/workspace/${project.id}`)
  })
}

function openProfileEditor() {
  Object.assign(profileDraft, { name: workspace.profile.name, email: workspace.profile.email, phone: workspace.profile.phone })
  profileDialogOpen.value = true
}

function saveProfile() {
  return withBusy(async () => {
    await updateProfile({ ...profileDraft })
    profileDialogOpen.value = false
    notify('Профиль сохранён.')
  })
}

function askDelete(project) {
  projectToDelete.value = project
  deleteDialogOpen.value = true
}

function confirmDelete() {
  return withBusy(async () => {
    const name = projectToDelete.value?.name
    if (projectToDelete.value) await removeProject(projectToDelete.value.id)
    deleteDialogOpen.value = false
    projectToDelete.value = null
    notify(`Проект «${name}» удалён.`)
  })
}
</script>

<template>
  <AppShell
    eyebrow="Личный кабинет"
    :title="`Добро пожаловать, ${workspace.profile.name.split(' ')[0]}`"
    subtitle="Ваши проекты, библиотеки и инструменты для следующей постановки — в одном месте."
  >
    <template #actions>
      <button class="button button--primary" type="button" @click="createDialogOpen = true">＋ Создать проект</button>
    </template>

    <section class="dashboard-overview-grid">
      <article class="dashboard-welcome-card">
        <div class="dashboard-welcome-card__content">
          <p class="eyebrow">Ваше пространство для идей</p>
          <h2>Превратите движение<br />в постановку</h2>
          <p>Создайте сцену, добавьте моделей и покажите команде, как будет выглядеть танец.</p>
          <button class="button button--outline" type="button" @click="createDialogOpen = true">Начать новый проект <span>↗</span></button>
        </div>
      </article>

      <article class="profile-summary-card">
        <div class="profile-summary-card__top"><span class="eyebrow">Ваш профиль</span><button class="icon-button" type="button" aria-label="Редактировать профиль" @click="openProfileEditor">✎</button></div>
        <div class="profile-summary-card__identity"><div class="profile-summary-card__avatar">{{ workspace.profile.name.split(' ').map((part) => part[0]).slice(0, 2).join('') }}</div><div><h2>{{ workspace.profile.name }}</h2><p>{{ workspace.profile.email }}</p></div></div>
        <div class="profile-summary-card__details"><span><small>Телефон</small>{{ workspace.profile.phone || 'Не указан' }}</span><span><small>Логин</small>{{ workspace.profile.username }}</span></div>
        <button class="profile-summary-card__edit" type="button" @click="openProfileEditor">Редактировать профиль <span>↗</span></button>
      </article>
    </section>

    <section class="dashboard-section">
      <div class="product-section-heading"><div><p class="eyebrow">Продолжайте с того места, где остановились</p><h2>Мои проекты <span>{{ workspace.projects.length }}</span></h2></div><button class="quiet-button" type="button" @click="createDialogOpen = true">＋ Новый проект</button></div>
      <div class="project-card-grid">
        <article v-for="(project, index) in workspace.projects" :key="project.id" class="dashboard-project-card" @click="openProject(project)">
          <div class="dashboard-project-card__cover" :class="`dashboard-project-card__cover--${index % 3}`">
            <img :src="asset('/images/references/scene-canvas.webp')" alt="Пример рабочей сцены" />
            <span class="dashboard-project-card__tag">{{ project.scene.type }}</span>
            <button class="project-card-menu" type="button" aria-label="Удалить проект" @click.stop="askDelete(project)">···</button>
          </div>
          <div class="dashboard-project-card__body"><div><h3>{{ project.name }}</h3><p>{{ project.updatedAt }}</p></div><span class="project-card-arrow">↗</span></div>
          <div class="dashboard-project-card__meta"><span>◈ {{ project.actors.length }} модели</span><span>♫ {{ project.timeline.clips.length }} клипов</span></div>
        </article>
        <button class="new-project-card" type="button" @click="createDialogOpen = true"><span>＋</span><strong>Создать новый проект</strong><small>Начните с чистой сцены</small></button>
      </div>
    </section>

    <section class="dashboard-lower-grid">
      <div class="dashboard-library-card">
        <div class="product-section-heading"><div><p class="eyebrow">Быстрый доступ</p><h2>Моя библиотека</h2></div><span class="dashboard-library-card__mark">TD</span></div>
        <div class="dashboard-library-links">
          <RouterLink to="/library/motions"><span class="library-icon">↗</span><span><strong>Движения</strong><small>Сохранённые анимации</small></span><b>{{ workspace.library.motions.length }}</b><i>→</i></RouterLink>
          <RouterLink to="/library/videos"><span class="library-icon">▷</span><span><strong>Видео</strong><small>Ваши записи</small></span><b>{{ workspace.library.videos.length }}</b><i>→</i></RouterLink>
          <RouterLink to="/library/music"><span class="library-icon">♫</span><span><strong>Музыка</strong><small>Треки и категории</small></span><b>{{ workspace.library.music.length }}</b><i>→</i></RouterLink>
          <RouterLink to="/library/models"><span class="library-icon">◈</span><span><strong>Модели</strong><small>Аватары для сцены</small></span><b>{{ workspace.library.models.length }}</b><i>→</i></RouterLink>
        </div>
      </div>

      <article class="dashboard-subscription-card">
        <div class="dashboard-subscription-card__top"><p class="eyebrow">Подписка и настройки</p><span class="subscription-status"><i></i>{{ workspace.subscription.status }}</span></div>
        <h2>{{ workspace.subscription.plan }}</h2>
        <p>Доступ ко всем основным инструментам Trust Dance.</p>
        <div class="subscription-meter"><span></span></div>
        <div class="dashboard-subscription-card__info"><span>Доступно ещё</span><strong>{{ workspace.subscription.expires }}</strong></div>
        <RouterLink class="button button--primary button--full" to="/plans">Продлить или сменить план <span>↗</span></RouterLink>
      </article>
    </section>

    <section class="dashboard-hint"><span class="dashboard-hint__icon">✦</span><div><strong>Подсказка для нового проекта</strong><p>Добавьте модели, затем поставьте контрольные точки на сцене — так вы зададите траекторию движения.</p></div><RouterLink to="/guide">Открыть инструкцию ↗</RouterLink></section>
  </AppShell>

  <DialogPanel v-model="createDialogOpen" title="Создать проект">
    <form class="form-stack" @submit.prevent="createAndOpenProject">
      <p class="modal-note">Начните с названия — параметры сцены можно изменить позже.</p>
      <label class="field-label">Название проекта<input v-model="projectName" required autofocus placeholder="Например, Танец для фестиваля" /></label>
      <button class="button button--primary button--full" type="submit" :disabled="busy">Создать и открыть проект <span>↗</span></button>
    </form>
  </DialogPanel>

  <DialogPanel v-model="profileDialogOpen" title="Редактировать профиль">
    <form class="form-stack" @submit.prevent="saveProfile">
      <label class="field-label">ФИО<input v-model="profileDraft.name" required autocomplete="name" /></label>
      <label class="field-label">Электронная почта<input v-model="profileDraft.email" required type="email" autocomplete="email" /></label>
      <label class="field-label">Номер телефона<input v-model="profileDraft.phone" type="tel" autocomplete="tel" /></label>
      <button class="button button--primary button--full" type="submit" :disabled="busy">Сохранить изменения</button>
    </form>
  </DialogPanel>

  <DialogPanel v-model="deleteDialogOpen" title="Удалить проект?">
    <div class="form-stack"><p class="modal-note">«{{ projectToDelete?.name }}» будет удалён из вашего аккаунта. Это действие нельзя отменить.</p><button class="button button--danger button--full" type="button" :disabled="busy" @click="confirmDelete">Удалить проект</button></div>
  </DialogPanel>
</template>
