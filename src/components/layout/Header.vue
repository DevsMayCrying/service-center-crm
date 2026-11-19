<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useCityStore } from '../../stores/cityStore'
const store=useCityStore(); const brandName='Сфера ремонта'; const menu=ref(false); const scrolled=ref(false)
const links=[['Виды ремонта','#categories'],['Стоимость','#pricing'],['Новая техника','#categories'],['Клиентам','#reviews'],['О нас','#concept'],['Контакты','#contacts']]
function update(){scrolled.value=window.scrollY>8} onMounted(()=>window.addEventListener('scroll',update,{passive:true})); onBeforeUnmount(()=>window.removeEventListener('scroll',update))
function closeOnEscape(event:KeyboardEvent){if(event.key==='Escape')menu.value=false}
function changeCity(event: Event){store.setCity((event.target as HTMLSelectElement).value)}
</script>
<template>
<a class="skip-link" href="#main-content">Перейти к содержимому</a>
<header class="site-header" data-testid="header" :class="{scrolled}" @keydown="closeOnEscape">
<div class="header-inner"><a class="brand" href="#top" aria-label="Сфера ремонта"><span class="brand-dot"></span><span>{{ brandName }}</span></a>
<nav class="desktop-nav" aria-label="Главная навигация"><a v-for="link in links" :key="link[1]" :href="link[1]">{{ link[0] }}</a></nav>
<div class="header-actions"><label class="city-select"><span class="sr-only">Город</span><select :value="store.city" aria-haspopup="listbox" @change="changeCity"><option value="moscow">Москва</option><option value="spb">СПб</option><option value="nn">НН</option></select></label><a class="status-link" href="/status">Статус</a><a class="button primary" href="#lead">Запись онлайн</a></div>
<button class="menu-button" type="button" :aria-expanded="menu" aria-label="Открыть меню" @click="menu=!menu"><span></span><span></span></button>
</div><div v-if="menu" class="mobile-menu"><nav aria-label="Мобильная навигация"><a v-for="link in links" :key="link[1]" :href="link[1]" @click="menu=false">{{ link[0] }}</a></nav><a class="button primary mobile-cta" href="#lead" @click="menu=false">Записаться</a></div>
</header>
</template>
