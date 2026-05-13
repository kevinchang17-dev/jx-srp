<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { House } from '@element-plus/icons-vue'

defineProps<{
  collapsed: boolean
}>()

const route = useRoute()
const activeMenu = computed(() => (route.name as string) || 'dashboard')
</script>

<template>
  <div class="app-sidebar">
    <div class="brand">
      <span v-if="!collapsed">JX SRP</span>
      <span v-else>JX</span>
    </div>

    <el-menu
      :default-active="activeMenu"
      :collapse="collapsed"
      background-color="#001529"
      text-color="#b4bcc8"
      active-text-color="#ffffff"
      router
    >
      <el-menu-item index="dashboard" :route="{ name: 'dashboard' }">
        <el-icon><House /></el-icon>
        <template #title>首頁</template>
      </el-menu-item>

      <!-- M1~M10 各模組將陸續加入 -->
    </el-menu>
  </div>
</template>

<style scoped>
.app-sidebar {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #001529;
}

.brand {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 18px;
  font-weight: 700;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

:deep(.el-menu) {
  border-right: none;
}

:deep(.el-menu--collapse) {
  width: 64px;
}
</style>
