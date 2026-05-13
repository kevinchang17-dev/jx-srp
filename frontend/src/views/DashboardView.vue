<script setup lang="ts">
import { computed } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { formatDateTime } from '@/utils/datetime'

const { displayName, user } = useAuth()

const now = computed(() => formatDateTime(new Date(), 'YYYY 年 MM 月 DD 日 HH:mm'))
</script>

<template>
  <div class="dashboard">
    <el-card class="welcome-card" shadow="never">
      <h2 class="welcome-title">歡迎，{{ displayName || '使用者' }}</h2>
      <p class="welcome-subtitle">{{ now }}</p>
      <p v-if="user?.email" class="welcome-email">登入帳號：{{ user.email || user.username }}</p>
    </el-card>

    <el-row :gutter="16" class="stats-row">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover">
          <div class="stat-label">今日待派工單</div>
          <div class="stat-value">--</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover">
          <div class="stat-label">本週完成</div>
          <div class="stat-value">--</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover">
          <div class="stat-label">客戶數</div>
          <div class="stat-value">--</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover">
          <div class="stat-label">待處理</div>
          <div class="stat-value">--</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card class="hint-card" shadow="never">
      <el-alert type="info" :closable="false" show-icon>
        <template #title>骨架尚未串接業務資料</template>
        各模組（M1~M10）將於後續迭代陸續加入。
      </el-alert>
    </el-card>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.welcome-title {
  margin: 0 0 8px;
  font-size: 22px;
}

.welcome-subtitle {
  margin: 0 0 4px;
  color: var(--el-text-color-secondary);
}

.welcome-email {
  margin: 0;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.stats-row {
  margin: 0;
}

.stat-label {
  color: var(--el-text-color-secondary);
  font-size: 14px;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: var(--el-color-primary);
}

.hint-card {
  border: 1px dashed var(--el-border-color);
}
</style>
