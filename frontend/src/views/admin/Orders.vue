<template>
  <div class="orders-container">
    <el-card>
      <template #header>
        <span>订单管理</span>
      </template>

      <div class="filter-section">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索订单号"
          style="width: 200px"
          clearable
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select v-model="filterStatus" placeholder="选择订单状态" clearable style="width: 150px; margin-left: 15px">
          <el-option label="待付款" :value="1" />
          <el-option label="待服务" :value="2" />
          <el-option label="服务中" :value="3" />
          <el-option label="已完成" :value="4" />
          <el-option label="已取消" :value="5" />
        </el-select>
        <el-button type="primary" style="margin-left: 15px" @click="handleSearch">
          搜索
        </el-button>
      </div>

      <el-table :data="orders" v-loading="loading" style="width: 100%; margin-top: 20px">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="order_no" label="订单号" width="200" />
        <el-table-column prop="username" label="用户" width="100" />
        <el-table-column prop="total_amount" label="订单金额" width="120">
          <template #default="scope">
            <span style="color: #f56c6c; font-weight: bold">¥{{ scope.row.total_amount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="pay_amount" label="实付金额" width="120">
          <template #default="scope">
            <span style="color: #f56c6c; font-weight: bold">¥{{ scope.row.pay_amount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="订单状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">{{ getStatusText(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button type="primary" link @click="handleView(scope.row)">详情</el-button>
            <el-button
              v-if="scope.row.status === 2"
              type="success"
              link
              @click="handleStartService(scope.row)"
            >
              开始服务
            </el-button>
            <el-button
              v-if="scope.row.status === 3"
              type="success"
              link
              @click="handleComplete(scope.row)"
            >
              完成服务
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next, total, jumper"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <el-dialog
      v-model="showDetailDialog"
      title="订单详情"
      width="800px"
    >
      <el-descriptions :column="2" border>
        <el-descriptions-item label="订单编号">{{ currentOrder.order_no }}</el-descriptions-item>
        <el-descriptions-item label="订单状态">
          <el-tag :type="getStatusType(currentOrder.status)">{{ getStatusText(currentOrder.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="用户">{{ currentOrder.username }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ currentOrder.phone }}</el-descriptions-item>
        <el-descriptions-item label="服务地址" :span="2">{{ currentOrder.address_info }}</el-descriptions-item>
        <el-descriptions-item label="服务时间">{{ currentOrder.service_time || '-' }}</el-descriptions-item>
        <el-descriptions-item label="订单备注">{{ currentOrder.remark || '无' }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ formatDate(currentOrder.created_at) }}</el-descriptions-item>
        <el-descriptions-item label="支付时间">{{ currentOrder.paid_at ? formatDate(currentOrder.paid_at) : '-' }}</el-descriptions-item>
      </el-descriptions>

      <el-divider content-position="left">商品信息</el-divider>
      <el-table :data="currentOrder.items" style="width: 100%">
        <el-table-column prop="name" label="商品名称" />
        <el-table-column prop="price" label="单价" width="100">
          <template #default="scope">
            ¥{{ scope.row.price }}
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="80" />
        <el-table-column label="小计" width="120">
          <template #default="scope">
            ¥{{ (scope.row.price * scope.row.quantity).toFixed(2) }}
          </template>
        </el-table-column>
      </el-table>

      <el-divider content-position="left">价格明细</el-divider>
      <div class="price-detail">
        <div class="price-row">
          <span>商品总价：</span>
          <span>¥{{ currentOrder.total_amount }}</span>
        </div>
        <div class="price-row" v-if="currentOrder.discount_amount > 0">
          <span>优惠金额：</span>
          <span style="color: #67c23a">-¥{{ currentOrder.discount_amount }}</span>
        </div>
        <div class="price-row total">
          <span>实付金额：</span>
          <span style="color: #f56c6c; font-size: 20px; font-weight: bold">¥{{ currentOrder.pay_amount }}</span>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAllOrders, updateOrder } from '@/api/admin'

const loading = ref(false)
const orders = ref([])

const searchKeyword = ref('')
const filterStatus = ref(null)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const showDetailDialog = ref(false)
const currentOrder = ref({
  items: []
})

const statusMap = {
  1: { text: '待付款', type: 'warning' },
  2: { text: '待服务', type: 'primary' },
  3: { text: '服务中', type: 'info' },
  4: { text: '已完成', type: 'success' },
  5: { text: '已取消', type: 'info' }
}

const getStatusText = (status) => statusMap[status]?.text || '未知'
const getStatusType = (status) => statusMap[status]?.type || 'info'

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const loadOrders = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      page_size: pageSize.value,
      keyword: searchKeyword.value || undefined,
      status: filterStatus.value !== null ? filterStatus.value : undefined
    }
    const res = await getAllOrders(params)
    orders.value = res.data.list
    total.value = res.data.total
  } catch (error) {
    console.error('获取订单列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  loadOrders()
}

const handlePageChange = () => {
  loadOrders()
}

const handleView = (row) => {
  currentOrder.value = row
  showDetailDialog.value = true
}

const handleStartService = async (row) => {
  await ElMessageBox.confirm('确定要开始服务吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).catch(() => {
    return
  })

  try {
    await updateOrder(row.id, { status: 3 })
    ElMessage.success('已开始服务')
    loadOrders()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

const handleComplete = async (row) => {
  await ElMessageBox.confirm('确定要完成服务吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).catch(() => {
    return
  })

  try {
    await updateOrder(row.id, { status: 4 })
    ElMessage.success('服务已完成')
    loadOrders()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

onMounted(() => {
  loadOrders()
})
</script>

<style scoped>
.orders-container {
}

.filter-section {
  display: flex;
  align-items: center;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.price-detail {
  padding: 10px 20px;
}

.price-row {
  display: flex;
  justify-content: flex-end;
  padding: 8px 0;
  font-size: 14px;
}

.price-row.total {
  font-size: 16px;
  font-weight: bold;
  padding-top: 15px;
  margin-top: 15px;
  border-top: 1px solid #eee;
}
</style>
