<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { APP_NAME } from '../../config'
import { useCityStore } from '../../stores/cityStore'
const store=useCityStore(); const menu=ref(false); const scrolled=ref(false)
const links=[['Услуги','#categories'],['Цены','#pricing'],['О сервисе','#concept'],['Контакты','#contacts']]
function update(){scrolled.value=window.scrollY>8} onMounted(()=>window.addEventListener('scroll',update,{passive:true})); onBeforeUnmount(()=>window.removeEventListener('scroll',update))
function closeOnEscape(event:KeyboardEvent){if(event.key==='Escape')menu.value=false}
function changeCity(event: Event){store.setCity((event.target as HTMLSelectElement).value)}
</script>
<template>
  <a
    class="skip-link"
    href="#main-content"
  >Перейти к содержимому</a>
  <header
    class="site-header"
    data-testid="header"
    :class="{scrolled}"
    @keydown="closeOnEscape"
  >
    <div class="header-inner">
      <a
        class="brand"
        href="#top"
        :aria-label="APP_NAME"
      ><span class="brand-dot"></span><span>{{ APP_NAME }}</span></a>
      <nav
        class="desktop-nav"
        aria-label="Главная навигация"
      >
        <a
          v-for="link in links"
          :key="link[1]"
          :href="link[1]"
        >{{ link[0] }}</a>
      </nav>
      <div class="header-actions">
        <label class="city-select"><span
          class="city-dot"
          aria-hidden="true"
        ></span><span class="sr-only">Город</span><span
          class="city-label"
          aria-hidden="true"
        >Город:</span><select
          :value="store.city"
          aria-haspopup="listbox"
          @change="changeCity"
        ><option value="moscow">Москва</option><option value="spb">СПб</option><option value="nn">НН</option></select></label><a
          class="status-link"
          href="/status"
        >Статус</a><a
          class="auth-login"
          href="/login"
        >Войти</a><a
          class="button primary auth-register"
          href="/register"
        >Регистрация</a><a
          class="button primary booking-cta"
          href="#lead"
        >Записаться</a>
      </div>
      <button
        class="menu-button"
        type="button"
        aria-controls="mobile-navigation"
        :aria-expanded="menu"
        :aria-label="menu ? 'Закрыть меню' : 'Открыть меню'"
        @click="menu=!menu"
      >
        <span></span><span></span>
      </button>
    </div><Teleport to="body">
      <div
        v-if="menu"
        id="mobile-navigation"
        class="mobile-menu"
        @keydown.esc.stop="menu=false"
      >
        <nav aria-label="Мобильная навигация">
          <a
            v-for="link in links"
            :key="link[1]"
            :href="link[1]"
            @click="menu=false"
          >{{ link[0] }}</a><a
            href="/login"
            @click="menu=false"
          >Войти</a><a
            href="/register"
            @click="menu=false"
          >Зарегистрироваться</a>
        </nav><a
          class="button primary mobile-cta"
          href="#lead"
          @click="menu=false"
        >Записаться</a>
      </div>
    </Teleport>
  </header>
</template>
