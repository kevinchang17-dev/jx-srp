<script setup lang="ts">
import { Expand, Fold, SwitchButton } from '@element-plus/icons-vue'
import { ElMessageBox } from 'element-plus'
import { useAuth } from '@/composables/useAuth'

defineProps<{
  collapsed: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-sidebar'): void
}>()

const { displayName, logout } = useAuth()

async function handleLogout() {
  try {
    await ElMessageBox.confirm('確定要登出嗎？', '提示', {
      confirmButtonText: '登出',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await logout()
  } catch {
    // 使用者取消
  }
}
</script>

<template>
  <div class="app-header">
    <el-button text :icon="collapsed ? Expand : Fold" @click="emit('toggle-sidebar')" />

    <div class="header-title">業務管理及客服派工系統</div>

    <div class="header-actions">
      <el-dropdown trigger="click">
        <span class="user-info">
          <el-avatar :size="32">{{ (displayName || '?').charAt(0) }}</el-avatar>
          <span class="user-name">{{ displayName || '使用者' }}</span>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item :icon="SwitchButton" @click="handleLogout">登出</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  gap: 16px;
}

.header-title {
  flex: 1;
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.header-actions {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
}

.user-info:hover {
  background-color: var(--el-fill-color-light);
}

.user-name {
  font-size: 14px;
}
</style>
