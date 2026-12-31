<script setup lang="ts">
import { onMounted, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { defineSchema } from '@hotshoe/core'
import { HsButton, HsField, HsProForm, fieldBindings, useForm } from '@hotshoe/vue'
import { APP_TITLE, redirectTarget } from '@/router'
import { useUserStore, type LoginForm } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const submitting = shallowRef(false)
/** The captcha to solve; undefined while captchas are turned off in RuoYi. */
const captcha = shallowRef<{ uuid?: string; image: string }>()

const schema = defineSchema<LoginForm>([
  {
    prop: 'username',
    label: '账号',
    rules: [{ required: true }],
    fieldProps: { autocomplete: 'username' }
  },
  {
    prop: 'password',
    label: '密码',
    valueType: 'password',
    rules: [{ required: true }],
    fieldProps: { autocomplete: 'current-password' }
  },
  {
    prop: 'code',
    label: '验证码',
    rules: [{ required: true }],
    fieldProps: { autocomplete: 'off' },
    visible: () => Boolean(captcha.value)
  }
])
const form = useForm({ schema })

async function loadCaptcha() {
  try {
    const { captchaEnabled, uuid, img } = await user.captcha()
    captcha.value = captchaEnabled ? { uuid, image: `data:image/jpeg;base64,${img}` } : undefined
  } catch {
    // The request layer has shown the reason; the image button tries again.
    captcha.value ??= { image: '' }
  }
}
onMounted(loadCaptcha)

async function submit() {
  if (!(await form.validate())) return
  submitting.value = true
  try {
    await user.login({ ...form.model } as LoginForm, captcha.value?.uuid)
    await router.replace(redirectTarget(route.query.redirect))
  } catch {
    // The request layer has shown the reason. RuoYi accepts each captcha once.
    form.setValue('code', '')
    form.clearErrors('code')
    await loadCaptcha()
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="login">
    <section class="login__card" aria-labelledby="login-title">
      <h1 id="login-title" class="login__title">{{ APP_TITLE }}</h1>
      <form @submit.prevent="submit">
        <HsProForm :form="form" label-position="top">
          <template #field-code="{ field }">
            <div class="login__captcha">
              <HsField v-bind="fieldBindings(form, field)" />
              <button type="button" aria-label="换一张验证码" @click="loadCaptcha">
                <img v-if="captcha?.image" :src="captcha.image" alt="验证码图片" />
                <span v-else>点击获取</span>
              </button>
            </div>
          </template>
        </HsProForm>
        <HsButton type="primary" native-type="submit" block :loading="submitting">登录</HsButton>
      </form>
    </section>
  </main>
</template>

<style scoped>
.login {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 16px;
  box-sizing: border-box;
  background: linear-gradient(160deg, #eef2ff, #f5f7fa 60%);
}

.login__card {
  width: 100%;
  max-width: 380px;
  padding: 32px;
  box-sizing: border-box;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgb(15 23 42 / 8%);
}

.login__title {
  margin: 0 0 24px;
  font-size: 22px;
}

.login__captcha {
  display: flex;
  gap: 8px;
  width: 100%;
}

.login__captcha button {
  flex: none;
  min-width: 82px;
  height: 32px;
  padding: 0;
  overflow: hidden;
  color: var(--el-color-primary);
  font: inherit;
  background: #ffffff;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  cursor: pointer;
}

.login__captcha img {
  display: block;
  height: 100%;
}
</style>
