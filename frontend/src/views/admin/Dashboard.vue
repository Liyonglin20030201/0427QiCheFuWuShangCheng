<template>
  <div class="dashboard-container">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
              <el-icon><Goods /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalProducts || 0 }}</div>
              <div class="stat-label">商品总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
              <el-icon><Document /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalOrders || 0 }}</div>
              <div class="stat-label">订单总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
              <el-icon><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalUsers || 0 }}</div>
              <div class="stat-label">用户总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
              <el-icon><Coin /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">¥{{ stats.totalRevenue || 0 }}</div>
              <div class="stat-label">总营收</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="16">
        <el-card>
          <template #header>
            <span>最新订单</span>
          </template>
          <el-table :data="recentOrders" v-loading="loading" style="width: 100%">
            <el-table-column prop="order_no" label="订单号" width="180" />
            <el-table-column prop="username" label="用户" width="100" />
            <el-table-column prop="total_amount" label="金额" width="120">
              <template #default="scope">
                <span style="color: #f56c6c; font-weight: bold">¥{{ scope.row.total_amount }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="scope">
                <el-tag :type="getStatusType(scope.row.status)">{{ getStatusText(scope.row.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="创建时间" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
          <template #header>
            <span>热门商品</span>
          </template>
          <el-table :data="hotProducts" v-loading="loading" style="width: 100%">
            <el-table-column prop="name" label="商品名称" />
            <el-table-column prop="sales_count" label="销量" width="80" />
            <el-table-column prop="price" label="价格" width="100">
              <template #default="scope">
                <span style="color: #f56c6c">¥{{ scope.row.price }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="24">
        <el-card>
          <template #header>
            <span>订单状态统计</span>
          </template>
          <el-row :gutter="20">
            <el-col :span="4">
              <div class="status-stat">
                <div class="status-count" style="color: #e6a23c">{{ stats.pendingOrders || 0 }}</div>
                <div class="status-label">待付款</div>
              </div>
            </el-col>
            <el-col :span="4">
              <div class="status-stat">
                <div class="status-count" style="color: #409eff">{{ stats.paidOrders || 0 }}</div>
                <div class="status-label">待服务</div>
              </div>
            </el-col>
            <el-col :span="4">
              <div class="status-stat">
                <div class="status-count" style="color: #909399">{{ stats.servingOrders || 0 }}</div>
                <div class="status-label">服务中</div>
              </div>
            </el-col>
            <el-col :span="4">
              <div class="status-stat">
                <div class="status-count" style="color: #67c23a">{{ stats.completedOrders || 0 }}</div>
                <div class="status-label">已完成</div>
              </div>
            </el-col>
            <el-col :span="4">
              <div class="status-stat">
                <div class="status-count" style="color: #909399">{{ stats.cancelledOrders || 0 }}</div>
                <div class="status-label">已取消</div>
              </div>
            </el-col>
          </el-row>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getDashboardStats, getAllOrders, getAllProducts } from '@/api/admin'

const loading = ref(false)
const stats = ref({})
const recentOrders = ref([])
const hotProducts = ref([])

const statusMap = {
  1: { text: '待付款', type: 'warning' },
  2: { text: '待服务', type: 'primary' },
  3: { text: '服务中', type: 'info' },
  4: { text: '已完成', type: 'success' },
  5: { text: '已取消', type: 'info' }
}

const getStatusText = (status) => statusMap[status]?.text || '未知'
const getStatusType = (status) => statusMap[status]?.type || 'info'

const loadDashboard = async () => {
  loading.value = true
  try {
    const statsRes = await getDashboardStats()
    stats.value = statsRes.data

    const ordersRes = await getAllOrders({ page: 1, page_size: 10 })
    recentOrders.value = ordersRes.data.list

    const productsRes = await getAllProducts({ page: 1, page_size: 5, sort_by: 'sales_desc' })
    hotProducts.value = productsRes.data.list
  } catch (error) {
    console.error('获取数据概览失败:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadDashboard()
})
</script>

<style scoped>
.dashboard-container {
}

.stat-card {
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 15px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 28px;
}

.stat-info {
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #333;
}

.stat-label {
  font-size: 14px;
  color: #999;
  margin-top: 5px;
}

.status-stat {
  text-align: center;
  padding: 20px 0;
}

.status-count {
  font-size: 32px;
  font-weight: bold;
}

.status-label {
  font-size: 14px;
  color: #999;
  margin-top: 5px;
}
</style>
