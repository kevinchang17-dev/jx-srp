<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

function goHome() {
  router.push({ name: 'dashboard' })
}
</script>

<template>
  <div class="not-found">
    <el-result icon="warning" title="404" sub-title="抱歉，找不到您要的頁面">
      <template #extra>
        <el-button type="primary" @click="goHome">返回首頁</el-button>
      </template>
    </el-result>
  </div>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
