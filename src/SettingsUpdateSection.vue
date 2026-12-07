<script setup lang="ts">
// Update section of the Settings frame: version line, the one switch, a manual check and its outcome.
// Nothing runs on its own (AD-15, AD-74): check, download and install each start from a button.
import { t, tError } from './i18n'
import {
  installUpdate,
  openUpdateReleasePage,
  startUpdateDownload,
  runUpdateCheck,
  setUpdateCheckEnabled,
  updateAppVersion,
  updateCheckEnabled,
  updateCheckError,
  updateChecking,
  updateInstallError,
  updatePhase,
  updateProgress,
  updateOpenError,
  updateOutcome,
  updateSaveError,
} from './updateCheckState'

function progressPercent(): number | null {
  const p = updateProgress.value
  if (p === null || p.total === null || p.total <= 0) return null
  return Math.min(100, Math.floor((p.downloaded / p.total) * 100))
}

function downloadingLabel(): string {
  const percent = progressPercent()
  return percent === null ? t('settings.update.downloading') : t('settings.update.downloading_percent', { percent: String(percent) })
}

function onToggle(): void {
  void setUpdateCheckEnabled(!updateCheckEnabled.value)
}
</script>

<template>
  <div class="su-body" data-settings-update>
    <p class="su-lead">{{ t('settings.update.lead') }}</p>
    <p class="su-row" data-update-version>{{ t(updateAppVersion === '' ? 'settings.update.version_unknown' : 'settings.update.version', { version: updateAppVersion }) }}</p>

    <div class="su-row">
      <span class="su-label">{{ t('settings.update.switch_label') }}</span>
      <form class="su-form" @submit.prevent="onToggle()">
        <button type="submit" class="su-btn ui-btn ui-btn--lg" :aria-pressed="updateCheckEnabled" data-update-toggle>
          {{ t(updateCheckEnabled ? 'settings.update.switch_on' : 'settings.update.switch_off') }}
        </button>
      </form>
    </div>
    <p v-if="updateSaveError !== null" class="su-alert" role="alert">
      <!-- aura-allow-text: KẾT QUẢ của `tError()`. -->
      {{ tError(updateSaveError) }}
    </p>

    <form class="su-form su-row" @submit.prevent="runUpdateCheck()">
      <button type="submit" class="su-btn ui-btn ui-btn--lg" :disabled="!updateCheckEnabled || updateChecking" data-update-check>
        {{ t(updateChecking ? 'settings.update.checking' : 'settings.update.check') }}
      </button>
    </form>

    <p v-if="updateCheckError !== null" class="su-alert" role="alert" data-update-error>
      <!-- aura-allow-text: KẾT QUẢ của `tError()`. -->
      {{ tError(updateCheckError) }}
    </p>
    <form v-if="updateCheckError !== null" class="su-form su-row" @submit.prevent="openUpdateReleasePage()">
      <button type="submit" class="su-btn ui-btn ui-btn--lg" data-update-open>{{ t('settings.update.open_page') }}</button>
    </form>
    <p v-if="updateCheckError !== null && updateOutcome === null && updateOpenError !== null" class="su-alert" role="alert">
      <!-- aura-allow-text: KẾT QUẢ của `tError()`. -->
      {{ tError(updateOpenError) }}
    </p>
    <div v-if="updateOutcome !== null" class="su-row" role="status" data-update-outcome :data-update-kind="updateOutcome.kind">
      <p v-if="updateOutcome.kind === 'up_to_date'" class="su-result">
        {{ t('settings.update.up_to_date', { version: updateOutcome.current }) }}
      </p>
      <template v-else>
        <p class="su-result">{{ t('settings.update.available', { version: updateOutcome.latest }) }}</p>
        <form v-if="updatePhase === 'idle'" class="su-form" @submit.prevent="startUpdateDownload()">
          <button type="submit" class="su-btn ui-btn ui-btn--lg" data-update-install>{{ t('settings.update.install') }}</button>
        </form>
        <div v-else-if="updatePhase === 'downloading'" class="su-progress" data-update-progress>
          <div class="su-bar" aria-hidden="true">
            <i :style="{ width: `${progressPercent() ?? 0}%` }"></i>
          </div>
          <!-- aura-allow-text: KẾT QUẢ của `t()`. -->
          <p class="su-hint">{{ downloadingLabel() }}</p>
        </div>
        <p v-else-if="updatePhase === 'installing'" class="su-hint" data-update-installing>{{ t('settings.update.installing') }}</p>
        <form v-else class="su-form" @submit.prevent="installUpdate()">
          <button type="submit" class="su-btn ui-btn ui-btn--lg" data-update-retry>{{ t('settings.update.retry_install') }}</button>
        </form>
        <p v-if="updateInstallError !== null" class="su-alert" role="alert" data-update-install-error>
          <!-- aura-allow-text: KẾT QUẢ của `tError()`. -->
          {{ tError(updateInstallError) }}
        </p>
        <form v-if="updateInstallError !== null" class="su-form" @submit.prevent="openUpdateReleasePage()">
          <button type="submit" class="su-btn ui-btn ui-btn--lg" data-update-open>{{ t('settings.update.open_page') }}</button>
        </form>
        <p v-if="updateOpenError !== null" class="su-alert" role="alert">
          <!-- aura-allow-text: KẾT QUẢ của `tError()`. -->
          {{ tError(updateOpenError) }}
        </p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.su-lead {
  margin: 0 0 var(--space-panel-block) 0;
  font-family: var(--face-ui-md-wrap);
  font-size: var(--font-ui-md-wrap);
  line-height: var(--leading-ui-md-wrap);
  color: var(--color-on-surface);
}

.su-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: calc(var(--space-unit) * 1);
  margin: 0 0 var(--space-panel-block) 0;
  font-family: var(--face-ui-md-wrap);
  font-size: var(--font-ui-md-wrap);
  line-height: var(--leading-ui-md-wrap);
  color: var(--color-on-surface);
}

.su-form {
  margin: 0;
}

.su-label,
.su-hint {
  margin: 0;
  color: var(--color-on-surface-variant);
}

.su-result {
  margin: 0;
}

.su-progress {
  align-self: stretch;
}

.su-bar {
  height: calc(var(--space-unit) * 1);
  background: var(--color-surface-sunken);
  overflow: hidden;
}

.su-bar i {
  display: block;
  height: 100%;
  background: var(--color-confirmed);
}

.su-alert {
  margin: 0 0 var(--space-panel-block) 0;
  padding-left: 12px; /* aura-allow-spacing: 2px left border sits inside the 14px inset */
  border-left: 2px solid var(--color-error);
  font-family: var(--face-ui-md-wrap);
  font-size: var(--font-ui-md-wrap);
  line-height: var(--leading-ui-md-wrap);
  color: var(--color-error);
}
</style>
