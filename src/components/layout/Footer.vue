<script setup lang="ts">
import { APP_NAME } from '../../config'
import { cities } from '../../data/cities'
import { categories } from '../../data/categories'
</script>
<template>
  <footer
    class="footer"
    data-testid="footer"
  >
    <div class="container footer-grid">
      <div>
        <a
          class="brand"
          href="#top"
        ><span class="brand-dot"></span><span>{{ APP_NAME }}</span></a><p>Премиальный сервис техники с 2013 года.</p>
      </div><div>
        <strong>Услуги</strong><a
          v-for="item in categories"
          :key="item.slug"
          href="#pricing"
        >{{ item.title }}</a>
      </div><div><strong>Клиентам</strong><a href="#lead">Запись онлайн</a><a href="#categories">Виды услуг</a><a href="#contacts">Отправка из других городов</a><a href="#reviews">Отзывы клиентов</a></div><div>
        <strong>Контакты</strong><p
          v-for="city in cities"
          :key="city.id"
        >
          {{ city.name }} · {{ city.address }}
        </p><a href="mailto:info@sfera-remonta.ru">info@sfera-remonta.ru</a>
      </div>
    </div><div class="container legal">
      <span>© {{ APP_NAME }}, 2026. Все права защищены.</span><nav aria-label="Юридические материалы">
        <a href="mailto:info@sfera-remonta.ru?subject=Запрос%20Политики%20конфиденциальности">Запросить Политику конфиденциальности</a><a href="mailto:info@sfera-remonta.ru?subject=Запрос%20документов">Запросить документы</a>
      </nav>
    </div>
  </footer>
</template>
