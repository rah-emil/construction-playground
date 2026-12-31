import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from '@/app/App.vue'
import { router } from '@/app/router'
import { usePersistenceStore } from '@/stores/persistence'
import '@/styles/main.css'

const app = createApp(App)
app.use(createPinia())
// The saved place must be known before the first navigation.
void usePersistenceStore()
  .start()
  .finally(() => app.use(router).mount('#app'))
