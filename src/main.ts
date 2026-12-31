import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'element-plus/dist/index.css'
import '@hotshoe/element-plus/style.css'
import App from './App.vue'
import { kit } from './hotshoe'
import { router } from './router'
import './styles.css'

createApp(App).use(createPinia()).use(router).use(kit).mount('#app')
