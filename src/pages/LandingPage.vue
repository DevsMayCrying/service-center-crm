<script setup lang="ts">
import { computed, nextTick, reactive, ref } from "vue";
import Header from "../components/layout/Header.vue";
import Footer from "../components/layout/Footer.vue";
import CookieBanner from "../components/layout/CookieBanner.vue";
import { categories } from "../data/categories";
import { mobileServices, computerServices } from "../data/services";
import { advantages } from "../data/advantages";
import { processSteps } from "../data/processSteps";
import { faqs } from "../data/faqs";
import { reviews } from "../data/reviews";
import { cities } from "../data/cities";
import { hero, concept, blockTitles, brand } from "../data/landing";
import { useCity } from "../composables/useCity";
import { submitLead } from "../composables/useLeadForm";

const { city } = useCity();
const selectedTab = ref<"mobile" | "computer">("mobile");
const selectedCategory = ref("");
const openFaq = ref<number | null>(0);
const reviewIndex = ref(0);
const activeReview = computed(() => reviews[reviewIndex.value]!);
const serviceCards = computed(() => {
  const allServices = [...mobileServices, ...computerServices];
  const categoryMap: Record<string, string> = {
    iphone: "iPhone",
    watch: "Apple Watch",
    ipad: "iPad",
    macbook: "MacBook",
    imac: "iMac",
  };
  if (selectedCategory.value === "other") return [];
  if (selectedCategory.value && categoryMap[selectedCategory.value])
    return allServices.filter(
      (item) => item.category === categoryMap[selectedCategory.value],
    );
  return selectedTab.value === "mobile" ? mobileServices : computerServices;
});
const emailFallback = computed(() => {
  const body = [
    `Город: ${city.value.name}`,
    `Имя: ${form.name}`,
    `Способ связи: ${form.messenger}`,
    `Контакт: ${form.messenger === "Звонок" ? form.phone : `${form.messenger === "Telegram" ? "Макс" : "VK"}: ${form.username}`}`,
    `Устройство: ${form.device}`,
    `Описание: ${form.problem || "не указано"}`,
    `Удобное время: ${form.preferredTime || "не указано"}`,
  ].join("\n");
  return `mailto:info@sfera-remonta.ru?subject=${encodeURIComponent("Заявка на ремонт")}&body=${encodeURIComponent(body)}`;
});
const form = reactive({
  name: "",
  messenger: "Telegram" as "Telegram" | "VK" | "Звонок",
  username: "",
  phone: "",
  device: "",
  problem: "",
  preferredTime: "",
  privacy: false,
  marketing: false,
  website: "",
});
const errors = reactive<Record<string, string>>({});
const status = ref<"idle" | "loading" | "success" | "error">("idle");
const messengerOptions = [
  { name: "Telegram", label: "Макс", icon: "/img/max-red.svg" },
  { name: "VK", label: "VK", icon: "/img/vk-red.svg" },
  { name: "Звонок", label: "Телефон", icon: "/img/phone-red.svg" },
] as const;

function scrollToPricing(slug: string) {
  selectedCategory.value = slug;
  if (slug === "macbook" || slug === "imac") selectedTab.value = "computer";
  else selectedTab.value = "mobile";
  document.querySelector("#pricing")?.scrollIntoView({ behavior: "smooth" });
}
function clearCategoryFilter() {
  selectedCategory.value = "";
}
function moveReview(delta: number) {
  reviewIndex.value =
    (reviewIndex.value + delta + reviews.length) % reviews.length;
}
function validate() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (!form.name.trim()) errors.name = "Укажите ваше имя";
  if (["Telegram", "VK"].includes(form.messenger) && !form.username.trim())
    errors.username =
      form.messenger === "VK" ? "Укажите username VK" : "Укажите username Макс";
  if (!form.phone.trim()) errors.phone = "Укажите номер телефона";
  if (!form.device) errors.device = "Выберите тип устройства";
  if (!form.privacy)
    errors.privacy = "Требуется согласие с Политикой конфиденциальности";
  return Object.keys(errors).length === 0;
}
async function submit() {
  if (status.value === "loading" || !validate()) return;
  if (form.website) return;
  status.value = "loading";
  try {
    await submitLead({
      name: form.name.trim(),
      messenger: form.messenger,
      username: form.username.trim(),
      noTelegram: false,
      phone: form.phone.trim(),
      device: form.device,
      problem: form.problem,
      preferredTime: form.preferredTime,
      privacy: form.privacy,
      marketing: form.marketing,
    });
    status.value = "success";
  } catch {
    status.value = "error";
  }
}
function reset() {
  Object.assign(form, {
    name: "",
    messenger: "Telegram",
    username: "",
    phone: "",
    device: "",
    problem: "",
    preferredTime: "",
    privacy: false,
    marketing: false,
    website: "",
  });
  status.value = "idle";
}
</script>
<template>
  <div
    id="top"
    class="landing-page"
  >
    <Header />
    <main id="main-content">
      <section
        class="hero section"
        data-testid="header"
      >
        <div class="container hero-grid">
          <div class="hero-copy">
            <p class="eyebrow">
              {{ hero.eyebrow }}
            </p>
            <h1>{{ hero.title }}</h1>
            <p class="hero-subtitle">
              {{ hero.subtitle }}
            </p>
            <div class="cta-row">
              <a
                class="button primary"
                href="#lead"
              >Записаться онлайн</a><a
                class="button secondary"
                href="#pricing"
              >Узнать стоимость</a>
            </div>
            <div
              class="trust-row"
              aria-label="Преимущества"
            >
              <div><b>★ 4,9</b><span>450+ отзывов</span></div>
              <div>
                <b class="trust-icon-title guarantee-title"><img
                  class="trust-icon guarantee-icon"
                  src="/img/guarantee.svg"
                  alt=""
                  aria-hidden="true"
                />Гарантия</b><span>1 год</span>
              </div>
              <div>
                <b class="trust-icon-title photo-report-title"><img
                  class="trust-icon photo-report-icon"
                  src="/img/photo-report.svg"
                  alt=""
                  aria-hidden="true"
                />Фотоотчёт</b><span>после ремонта</span>
              </div>
            </div>
          </div>
          <div
            class="hero-visual hero-repair-stack"
            role="img"
            aria-label="Составные части iPhone в разобранном виде"
          >
            <div class="hero-parts-stack">
              <img
                class="hero-part hero-part--display"
                src="/img/iphone-parts/display.svg"
                alt="Дисплей iPhone"
              /><img
                class="hero-part hero-part--battery"
                src="/img/iphone-parts/battery.svg"
                alt="Аккумулятор iPhone"
              /><img
                class="hero-part hero-part--board"
                src="/img/iphone-parts/board.svg"
                alt="Плата iPhone"
              /><img
                class="hero-part hero-part--body"
                src="/img/iphone-parts/body.svg"
                alt="Корпус iPhone"
              />
            </div>
            <span class="hero-address">{{ city.address }} · ежедневно 10:00–20:00</span>
          </div>
        </div>
      </section>

      <section
        id="categories"
        class="section categories-section"
        data-testid="categories"
      >
        <div class="container">
          <p class="eyebrow">
            {{ blockTitles.categories.eyebrow }}
          </p>
          <h2>{{ blockTitles.categories.title }}</h2>
          <div class="category-grid">
            <button
              v-for="item in categories"
              :key="item.slug"
              type="button"
              class="category-card"
              :data-category="item.slug"
              :aria-label="`Показать ремонт: ${item.title}`"
              @click="scrollToPricing(item.slug)"
            >
              <img
                class="category-image"
                :src="item.image"
                alt=""
                loading="lazy"
                decoding="async"
              /><span class="category-title">{{ item.title }}</span>
            </button>
          </div>
        </div>
      </section>

      <section
        id="concept"
        class="section"
        data-testid="concept"
      >
        <div class="container concept-grid">
          <div>
            <p class="eyebrow">
              {{ concept.eyebrow }}
            </p>
            <h2>{{ concept.title }}</h2>
            <p>{{ concept.paragraph1 }}</p>
            <p>{{ concept.paragraph2 }}</p>
            <a
              class="text-link"
              href="#advantages"
            >Подробнее о нас →</a>
          </div>
          <div class="concept-image">
            <img
              src="/img/Mask_group-1.svg"
              width="350"
              height="350"
              loading="lazy"
              decoding="async"
              alt="Разобранное устройство"
            />
          </div>
        </div>
      </section>

      <section
        id="advantages"
        class="section"
        data-testid="advantages"
      >
        <div class="container">
          <p class="eyebrow">
            {{ blockTitles.advantages.eyebrow }}
          </p>
          <h2>{{ blockTitles.advantages.title }}</h2>
          <div class="advantages-grid">
            <article
              v-for="item in advantages"
              :key="item.number"
              class="advantage-card"
            >
              <span>{{ item.number }}</span>
              <h3>{{ item.title }}</h3>
              <p>{{ item.description }}</p>
            </article>
          </div>
          <a
            class="button primary advantages-cta"
            href="#lead"
          >Записаться онлайн</a>
        </div>
      </section>

      <section
        id="pricing"
        class="section"
        data-testid="pricing"
      >
        <div class="container">
          <p class="eyebrow">
            {{ blockTitles.pricing.eyebrow }}
          </p>
          <h2>{{ blockTitles.pricing.title }}</h2>
          <div
            class="tabs"
            role="tablist"
          >
            <button
              type="button"
              :class="{ active: selectedTab === 'mobile' }"
              role="tab"
              aria-controls="price-list"
              :aria-selected="selectedTab === 'mobile'"
              @click="
                selectedTab = 'mobile';
                clearCategoryFilter();
              "
            >
              Телефоны / Часы / Планшеты
            </button><button
              type="button"
              :class="{ active: selectedTab === 'computer' }"
              role="tab"
              aria-controls="price-list"
              :aria-selected="selectedTab === 'computer'"
              @click="
                selectedTab = 'computer';
                clearCategoryFilter();
              "
            >
              Ноутбуки / Компьютеры
            </button>
          </div>
          <div
            v-if="selectedCategory"
            class="active-filter"
          >
            <span>Услуги:
              {{
                categories.find((item) => item.slug === selectedCategory)?.title
              }}</span><button
              type="button"
              class="text-link"
              @click="clearCategoryFilter"
            >
              Показать все
            </button>
          </div>
          <p
            v-if="selectedCategory === 'other'"
            class="empty-services"
          >
            Стоимость дополнительных услуг зависит от устройства и объёма работ.
            <a href="mailto:info@sfera-remonta.ru">Уточнить по почте</a>
          </p>
          <div
            id="price-list"
            class="price-grid"
            role="tabpanel"
          >
            <article
              v-for="(item, index) in serviceCards"
              :key="item.title"
              class="price-card"
            >
              <span class="price-number">{{
                String(index + 1).padStart(2, "0")
              }}</span><small>{{ item.category }}</small>
              <h3>{{ item.title }}</h3>
              <strong>{{ item.price }}</strong><a href="#lead">Подробнее →</a>
            </article>
          </div>
          <div class="info-strip">
            В стоимость включено: проверка по чек-листу, работа инженера,
            детали, фотоотчёт, гарантия 1 год. Диагностика — бесплатно.
          </div>
          <div class="cta-row">
            <a
              class="button secondary"
              href="#pricing"
              @click="clearCategoryFilter"
            >Все услуги</a><a
              class="button primary"
              href="#lead"
            >Узнать стоимость</a>
          </div>
        </div>
      </section>

      <section
        id="process"
        class="section"
        data-testid="process"
      >
        <div class="container">
          <p class="eyebrow">
            {{ blockTitles.process.eyebrow }}
          </p>
          <h2>{{ blockTitles.process.title }}</h2>
          <div class="process-grid">
            <article
              v-for="item in processSteps"
              :key="item.number"
              class="process-step"
            >
              <span>{{ item.number }}</span>
              <h3>{{ item.title }}</h3>
              <p>{{ item.description }}</p>
            </article>
          </div>
          <a
            class="text-link"
            href="#concept"
          >Больше о нашей работе →</a>
        </div>
      </section>

      <section
        id="photo-report"
        class="section accent-section"
        data-testid="photo-report"
      >
        <div class="container photo-grid">
          <div>
            <p class="eyebrow">
              {{ blockTitles.photo.eyebrow }}
            </p>
            <h2>{{ blockTitles.photo.title }}</h2>
            <p>
              После ремонта присылаем ссылку на Я.Диск с фотографиями: состояние
              до обслуживания, ключевые этапы, итоговый результат. Такой формат
              подтверждает качество работ и обеспечивает прозрачность сервиса.
            </p>
            <a
              class="button primary"
              href="#lead"
            >Записаться онлайн</a>
          </div>
          <div class="photo-collage">
            <img
              src="/img/zlataa2.svg"
              width="350"
              height="350"
              loading="lazy"
              decoding="async"
              alt="Фотоотчёт по ремонту техники"
            />
          </div>
        </div>
      </section>

      <section
        id="data-safety"
        class="section"
        data-testid="data-safety"
      >
        <div class="container data-grid">
          <div>
            <p class="eyebrow">
              {{ blockTitles.data.eyebrow }}
            </p>
            <h2>{{ blockTitles.data.title }}</h2>
            <p>
              Перед началом работ уточняем наличие резервной копии. Если её нет
              — предложим создать на нашем сервисном компьютере, безопасно и до
              вмешательства в устройство.
            </p>
          </div>
          <aside class="lock-card">
            <span>◉</span><strong>Работаем только с вашими данными</strong>
          </aside>
        </div>
      </section>

      <section
        id="reviews"
        class="section"
        data-testid="reviews"
      >
        <div class="container">
          <p class="eyebrow">
            {{ blockTitles.reviews.eyebrow }}
          </p>
          <h2>{{ blockTitles.reviews.title }}</h2>
          <div
            class="review-carousel"
            role="region"
            aria-label="Отзывы клиентов"
            aria-roledescription="карусель"
          >
            <article
              class="review-card"
              aria-live="polite"
            >
              <blockquote>{{ activeReview.text }}</blockquote>
              <footer class="review-attribution">
                <strong>{{ activeReview.name }}</strong><span>{{
                  activeReview.city
                }}</span><time>{{ activeReview.date }}</time>
              </footer>
            </article>
            <div class="review-controls">
              <button
                type="button"
                class="button secondary"
                aria-label="Предыдущий отзыв"
                @click="moveReview(-1)"
              >
                ←
              </button><span
                class="review-count"
                aria-live="polite"
              >{{ String(reviewIndex + 1).padStart(2, "0") }} /
                {{ String(reviews.length).padStart(2, "0") }}</span><button
                type="button"
                class="button secondary"
                aria-label="Следующий отзыв"
                @click="moveReview(1)"
              >
                →
              </button>
            </div>
          </div>
        </div>
      </section>

      <section
        id="faq"
        class="section"
        data-testid="faq"
      >
        <div class="container">
          <p class="eyebrow">
            {{ blockTitles.faq.eyebrow }}
          </p>
          <h2>{{ blockTitles.faq.title }}</h2>
          <div class="faq-list">
            <article
              v-for="(item, index) in faqs"
              :key="item.question"
              class="faq-item"
              role="region"
            >
              <button
                type="button"
                :aria-expanded="openFaq === index"
                @click="openFaq = openFaq === index ? null : index"
              >
                <span>{{ item.question }}</span><b>{{
                  openFaq === index ? "−" : "+"
                }}</b>
              </button>
              <p v-show="openFaq === index">
                {{ item.answer }}
              </p>
            </article>
          </div>
          <a
            class="text-link"
            href="mailto:info@sfera-remonta.ru"
          >Не нашли ответ? Напишите нам →</a>
        </div>
      </section>

      <section
        id="lead"
        class="section"
        data-testid="lead-form"
      >
        <div class="container">
          <p class="eyebrow">
            {{ blockTitles.lead.eyebrow }}
          </p>
          <h2>{{ blockTitles.lead.title }}</h2>
          <p>
            Оставьте заявку, и менеджер свяжется с вами для уточнения деталей.
          </p>
          <div class="lead-grid">
            <div class="form-card">
              <div
                v-if="status === 'success'"
                class="success-state"
                aria-live="polite"
              >
                <h3>Заявка отправлена</h3>
                <p>
                  Заказ сохранён в базе сервисного центра. Менеджер свяжется для
                  подтверждения.
                </p>
                <button
                  type="button"
                  class="button secondary"
                  @click="reset"
                >
                  Отправить ещё одну заявку
                </button>
              </div>
              <form
                v-else
                novalidate
                @submit.prevent="submit"
              >
                <fieldset>
                  <legend>Предпочитаемый способ связи</legend>
                  <div class="messenger-grid">
                    <label
                      v-for="option in messengerOptions"
                      :key="option.name"
                      :class="{ selected: form.messenger === option.name }"
                      :aria-label="option.label"
                      :title="option.label"
                    >
                      <input
                        v-model="form.messenger"
                        type="radio"
                        :value="option.name"
                      /><img
                        class="messenger-icon"
                        :src="option.icon"
                        width="28"
                        height="28"
                        alt=""
                        aria-hidden="true"
                      />
                    </label>
                  </div>
                </fieldset>
                <input
                  v-model="form.website"
                  class="honeypot"
                  tabindex="-1"
                  autocomplete="off"
                  aria-hidden="true"
                />
                <label>Ваше имя<input
                  v-model="form.name"
                  name="name"
                  type="text"
                  autocomplete="name"
                  maxlength="120"
                  :aria-invalid="!!errors.name"
                /></label>
                <p
                  v-if="errors.name"
                  class="field-error"
                >
                  {{ errors.name }}
                </p>
                <label>Телефон для связи<input
                  v-model="form.phone"
                  type="tel"
                  inputmode="tel"
                  autocomplete="tel"
                  placeholder="+7 900 000-00-00"
                  :aria-invalid="!!errors.phone"
                /></label>
                <p
                  v-if="errors.phone"
                  class="field-error"
                >
                  {{ errors.phone }}
                </p>
                <label v-if="form.messenger === 'Telegram' || form.messenger === 'VK'">{{
                  form.messenger === "Telegram"
                    ? "Макс имя пользователя"
                    : "VK username"
                }}<input
                  v-model="form.username"
                  type="text"
                  placeholder="@username"
                  :aria-invalid="!!errors.username"
                /></label>
                <p
                  v-if="errors.username"
                  class="field-error"
                >
                  {{ errors.username }}
                </p>
                <label>Тип устройства<select
                  v-model="form.device"
                  :aria-invalid="!!errors.device"
                >
                  <option value="">Выберите устройство</option>
                  <option>iPhone</option>
                  <option>Apple Watch</option>
                  <option>iPad</option>
                  <option>MacBook</option>
                  <option>iMac</option>
                  <option>Дополнительно</option>
                </select></label>
                <p
                  v-if="errors.device"
                  class="field-error"
                >
                  {{ errors.device }}
                </p>
                <label>Опишите проблему<textarea
                  v-model="form.problem"
                  rows="4"
                ></textarea>
                </label>
                <label>Удобное время<input
                  v-model="form.preferredTime"
                  type="text"
                  placeholder="Сегодня после 15:00"
                /></label>
                <label class="check"><input
                  v-model="form.privacy"
                  type="checkbox"
                />Я согласен на
                  обработку данных и ознакомился с
                  <a
                    href="mailto:info@sfera-remonta.ru?subject=Запрос%20Политики%20конфиденциальности"
                  >Политикой конфиденциальности</a></label>
                <p
                  v-if="errors.privacy"
                  class="field-error"
                >
                  {{ errors.privacy }}
                </p>
                <div
                  v-if="status === 'error'"
                  class="field-error"
                  aria-live="polite"
                >
                  <p>Не удалось сохранить заявку в локальной базе.</p>
                  <a :href="emailFallback">Отправить заявку по электронной почте</a>
                </div>
                <button
                  class="button primary submit-button"
                  type="submit"
                  :disabled="status === 'loading'"
                >
                  {{
                    status === "loading" ? "Сохранение..." : "Отправить заявку"
                  }}
                </button>
              </form>
            </div>
            <aside class="address-card">
              <a
                class="map-placeholder"
                :href="`https://yandex.ru/maps/?text=${encodeURIComponent(city.address)}`"
                target="_blank"
                rel="noopener noreferrer"
              ><span>●</span><strong>Открыть на карте</strong><small>{{ city.address }}</small></a>
              <h3>{{ city.name }}</h3>
              <p>{{ city.address }}</p>
              <a :href="`tel:${city.phone.replace(/[^+0-9]/g, '')}`">{{
                city.phone
              }}</a>
              <p>Ежедневно 10:00–20:00</p>
            </aside>
          </div>
        </div>
      </section>

      <section
        id="contacts"
        class="section"
        data-testid="contacts"
      >
        <div class="container">
          <p class="eyebrow">
            {{ blockTitles.contacts.eyebrow }}
          </p>
          <h2>{{ blockTitles.contacts.title }}</h2>
          <div class="city-grid">
            <article
              v-for="item in cities"
              :key="item.id"
              class="city-card"
            >
              <h3>{{ item.name }}</h3>
              <p>{{ item.address }}</p>
              <p>Ежедневно 10:00–20:00</p>
              <a
                class="text-link"
                :href="`https://yandex.ru/maps/?text=${encodeURIComponent(item.address)}`"
                target="_blank"
                rel="noopener noreferrer"
              >Маршрут →</a>
            </article>
          </div>
          <div class="contacts-row">
            <a href="mailto:info@sfera-remonta.ru">Написать нам: info@sfera-remonta.ru</a>
          </div>
        </div>
      </section>
    </main>
    <Footer /><CookieBanner />
  </div>
</template>

<style scoped>
#categories {
  padding-block: 48px;
  background: #fff;
  color: #242424;
}

#categories .container {
  width: 100%;
  max-width: none;
  padding-inline: 10px;
}

#categories .eyebrow {
  color: #666;
}

#categories .eyebrow::after {
  background: #c8c8c8;
}

#categories h2 {
  color: #222;
}

#categories .category-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
  border-top: 1px solid #e5e5e5;
  border-left: 1px solid #e5e5e5;
}

#categories .category-card {
  position: relative;
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 0;
  aspect-ratio: 1.32;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-right: 1px solid #e5e5e5;
  border-bottom: 1px solid #e5e5e5;
  border-radius: 0;
  background: #fff;
  color: #3c3c3c;
  text-align: left;
  cursor: pointer;
}

#categories .category-card:hover {
  border-color: #e5e5e5;
  background: #fafafa;
  box-shadow: none;
  transform: none;
}

#categories .category-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

#categories .category-card[data-category="other"] .category-image {
  filter: brightness(0);
  opacity: 0.1;
}

#categories .category-title {
  position: absolute;
  z-index: 1;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  min-height: 42px;
  align-items: center;
  padding: 7px 16px;
  border-top: 1px solid #e9e9e9;
  background: #fff;
  color: #414141;
  font-size: 18px;
  font-weight: 400;
}

@media (max-width: 767px) {
  #categories {
    padding-block: 36px;
  }

  #categories .category-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  #categories .category-card {
    aspect-ratio: 1.05;
  }

  #categories .category-title {
    min-height: 38px;
    padding-inline: 10px;
    font-size: 15px;
  }
}

#reviews .review-carousel {
  max-width: 760px;
  margin: 32px auto 0;
}

#reviews .review-card {
  min-height: 0;
  padding: clamp(24px, 4vw, 40px);
  border-left: 3px solid var(--red-500);
}

#reviews .review-card blockquote {
  margin: 0;
  color: var(--text-primary);
  font-size: clamp(18px, 2vw, 22px);
  line-height: 1.6;
}

#reviews .review-attribution {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 12px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid var(--border-subtle);
}

#reviews .review-attribution strong {
  color: var(--text-primary);
}

#reviews .review-attribution span,
#reviews .review-attribution time {
  color: var(--text-muted);
  font-size: 13px;
}

#reviews .review-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 16px;
}

#reviews .review-count {
  min-width: 56px;
  color: var(--text-muted);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.hero-visual.hero-repair-stack {
  height: 620px;
  border: 0;
  border-radius: 0;
  background: transparent;
}

.hero-parts-stack {
  position: absolute;
  inset: 0 0 56px;
}

.hero-repair-stack .hero-part {
  position: absolute;
  z-index: 1;
  left: 9%;
  display: block;
  width: 82%;
  height: auto;
  object-fit: contain;
}

.hero-repair-stack .hero-part--display {
  top: 0;
  z-index: 4;
  filter: drop-shadow(0 8px 7px rgb(0 0 0 / 38%));
}
.hero-repair-stack .hero-part--battery {
  top: 15%;
  left: 13%;
  width: 74%;
  z-index: 3;
  filter: drop-shadow(0 8px 7px rgb(0 0 0 / 38%));
}
.hero-repair-stack .hero-part--board {
  top: 30%;
  left: 13%;
  width: 74%;
  z-index: 2;
  filter: drop-shadow(0 8px 7px rgb(0 0 0 / 38%));
}
.hero-repair-stack .hero-part--body {
  top: 45%;
  z-index: 1;
}

.hero-repair-stack .hero-address {
  z-index: 2;
  right: 12px;
  bottom: 12px;
  left: 12px;
  width: fit-content;
  max-width: calc(100% - 24px);
  border-color: #dedede;
  background: var(--bg-elevated);
  color: var(--text-primary);
}

@media (max-width: 767px) {
  .hero-visual.hero-repair-stack {
    height: 550px;
  }
}
</style>
