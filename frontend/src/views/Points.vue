<template>
  <div class="points-container">
    <el-card class="points-summary-card">
      <div class="points-summary">
        <div class="points-item">
          <span class="points-label">可用积分</span>
          <span class="points-value">{{ userPoints.usable_points || 0 }}</span>
        </div>
        <div class="points-item">
          <span class="points-label">累计积分</span>
          <span class="points-value total">{{ userPoints.total_points || 0 }}</span>
        </div>
        <div class="points-item">
          <span class="points-label">冻结积分</span>
          <span class="points-value frozen">{{ userPoints.frozen_points || 0 }}</span>
        </div>
      </div>
      <div class="points-tip">
        <el-icon><InfoFilled /></el-icon>
        积分规则：消费1元获得1积分，100积分可抵扣1元，单次最高抵扣订单金额的10%
      </div>
    </el-card>

    <el-card class="transactions-card">
      <template #header>
        <div class="card-header">
          <span>积分明细</span>
          <el-tabs v-model="activeTab" class="filter-tabs">
            <el-tab-pane label="全部" name="all" />
            <el-tab-pane label="收入" name="income" />
            <el-tab-pane label="支出" name="expense" />
          </el-tabs>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="transactions"
        style="width: 100%"
        empty-text="暂无积分记录"
      >
        <el-table-column prop="created_at" label="时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="200">
          <template #default="scope">
            <span>{{ getTransactionDescription(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="points" label="积分变动" width="120">
          <template #default="scope">
            <span :class="scope.row.points > 0 ? 'income' : 'expense'">
              {{ scope.row.points > 0 ? '+' : '' }}{{ scope.row.points }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="balance" label="余额" width="120">
          <template #default="scope">
            <span>{{ scope.row.balance }}</span>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-if="total > 0"
        class="pagination"
        background
        layout="prev, pager, next, total"
        :total="total"
        :page-size="pageSize"
        :current-page="currentPage"
        @current-change="handlePageChange"
      />
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getUserPoints, getPointTransactions } from '@/api/point'

const loading = ref(false)
const userPoints = ref({})
const transactions = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)
const activeTab = ref('all')

const transactionTypeMap = {
  1: { label: '消费获取', icon: 'Wallet' },
  2: { label: '消费抵扣', icon: 'Discount' },
  3: { label: '签到奖励', icon: 'Calendar' },
  4: { label: '活动奖励', icon: 'Present' },
  5: { label: '退款退回', icon: 'Back' },
  6: { label: '过期扣除', icon: 'Close' }
}

const getTransactionDescription = (row) => {
  const typeInfo = transactionTypeMap[row.transaction_type]
  if (typeInfo) {
    return row.description || typeInfo.label
  }
  return row.description || '积分变动'
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const loadUserPoints = async () => {
  try {
    const res = await getUserPoints()
    userPoints.value = res.data
  } catch (error) {
    console.error('获取用户积分失败:', error)
  }
}

const loadTransactions = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      page_size: pageSize.value
    }
    if (activeTab.value === 'income') {
      params.type = 1
    } else if (activeTab.value === 'expense') {
      params.type = 2
    }
    const res = await getPointTransactions(params)
    transactions.value = res.data.list
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('获取积分记录失败')
  } finally {
    loading.value = false
  }
}

const handlePageChange = (page) => {
  currentPage.value = page
  loadTransactions()
}

watch(activeTab, () => {
  currentPage.value = 1
  loadTransactions()
})

onMounted(() => {
  loadUserPoints()
  loadTransactions()
})
</script>

<style scoped>
.points-container {
  max-width: 1200px;
  margin: 0 auto;
}

.points-summary-card {
  margin-bottom: 20px;
}

.points-summary {
  display: flex;
  justify-content: space-around;
  padding: 20px 0;
}

.points-item {
  text-align: center;
}

.points-label {
  display: block;
  font-size: 14px;
  color: #666;
  margin-bottom: 10px;
}

.points-value {
  font-size: 36px;
  font-weight: bold;
  color: #409eff;
}

.points-value.total {
  color: #67c23a;
}

.points-value.frozen {
  color: #e6a23c;
}

.points-tip {
  padding: 15px;
  background-color: #ecf5ff;
  border-radius: 4px;
  font-size: 13px;
  color: #606266;
  display: flex;
  align-items: center;
  gap: 8px;
}

.transactions-card {
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-tabs {
  margin-bottom: 0;
}

.filter-tabs :deep(.el-tabs__header) {
  margin-bottom: 0;
}

.filter-tabs :deep(.el-tabs__nav-wrap::after) {
  display: none;
}

.filter-tabs :deep(.el-tabs__item) {
  height: 30px;
  line-height: 30px;
  font-size: 13px;
}

.income {
  color: #67c23a;
  font-weight: bold;
}

.expense {
  color: #f56c6c;
  font-weight: bold;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
