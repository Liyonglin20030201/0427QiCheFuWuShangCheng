<template>
  <div class="orders-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>我的订单</span>
          <div class="filter-tabs">
            <el-tabs v-model="activeTab" @tab-change="handleTabChange">
              <el-tab-pane label="全部订单" name="all" />
              <el-tab-pane label="待付款" name="pending" />
              <el-tab-pane label="待服务" name="paid" />
              <el-tab-pane label="已完成" name="completed" />
              <el-tab-pane label="已取消" name="cancelled" />
            </el-tabs>
          </div>
        </div>
      </template>

      <el-empty v-if="orders.length === 0 && !loading" description="暂无订单" />

      <div v-else v-loading="loading">
        <div
          v-for="order in orders"
          :key="order.id"
          class="order-item"
          @click="goToOrderDetail(order.id)"
        >
          <div class="order-header">
            <div class="order-info">
              <span class="order-time">
                <el-icon><Clock /></el-icon>
                {{ formatDate(order.created_at) }}
              </span>
              <span class="order-number">订单号：{{ order.order_no }}</span>
            </div>
            <div class="order-status">
              <el-tag :type="getStatusType(order.status)">{{ getStatusText(order.status) }}</el-tag>
            </div>
          </div>
          <div class="order-content">
            <div class="order-products">
              <div
                v-for="item in order.items"
                :key="item.id"
                class="product-item"
              >
                <div class="product-image">
                  <img :src="item.image_url" :alt="item.name" />
                </div>
                <div class="product-info">
                  <h4 class="product-name">{{ item.name }}</h4>
                  <p class="product-desc">{{ item.description }}</p>
                </div>
                <div class="product-price">
                  <span class="price">¥{{ item.price }}</span>
                  <span class="quantity">x{{ item.quantity }}</span>
                </div>
              </div>
            </div>
            <div class="order-summary">
              <div class="total-info">
                <span>共 {{ order.items.length }} 件商品</span>
                <span class="total-price">
                  订单金额：<strong>¥{{ order.total_amount }}</strong>
                </span>
              </div>
              <div class="order-actions">
                <el-button
                  v-if="order.status === 1"
                  type="primary"
                  size="small"
                  @click.stop="handlePay(order)"
                >
                  去付款
                </el-button>
                <el-button
                  v-if="order.status === 1"
                  size="small"
                  @click.stop="handleCancel(order.id)"
                >
                  取消订单
                </el-button>
                <el-button
                  v-if="order.status === 2"
                  type="success"
                  size="small"
                  @click.stop="handleComplete(order.id)"
                >
                  确认完成
                </el-button>
              </div>
            </div>
          </div>
          <div class="order-footer">
            <span v-if="order.service_time">
              服务时间：{{ order.service_time }}
            </span>
            <span v-if="order.address_info">
              服务地址：{{ order.address_info }}
            </span>
          </div>
        </div>

        <div class="pagination-container">
          <el-pagination
            v-model:current-page="currentPage"
            :page-size="pageSize"
            :total="total"
            layout="prev, pager, next, total"
            @current-change="handlePageChange"
          />
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getOrderList, cancelOrder, updateOrderStatus } from '@/api/order'

const router = useRouter()

const loading = ref(false)
const orders = ref([])
const activeTab = ref('all')
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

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
      page_size: pageSize.value
    }
    if (activeTab.value !== 'all') {
      params.status = getStatusValue(activeTab.value)
    }
    const res = await getOrderList(params)
    orders.value = res.data.list
    total.value = res.data.total
  } catch (error) {
    console.error('获取订单列表失败:', error)
  } finally {
    loading.value = false
  }
}

const getStatusValue = (tab) => {
  const map = {
    pending: 1,
    paid: 2,
    completed: 4,
    cancelled: 5
  }
  return map[tab]
}

const handleTabChange = () => {
  currentPage.value = 1
  loadOrders()
}

const handlePageChange = () => {
  loadOrders()
}

const goToOrderDetail = (id) => {
  router.push(`/orders/${id}`)
}

const handlePay = (order) => {
  ElMessage.success('跳转到支付页面')
}

const handleCancel = async (orderId) => {
  await ElMessageBox.confirm('确定要取消该订单吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).catch(() => {
    return
  })

  try {
    await cancelOrder(orderId)
    ElMessage.success('订单已取消')
    loadOrders()
  } catch (error) {
    ElMessage.error('取消订单失败')
  }
}

const handleComplete = async (orderId) => {
  await ElMessageBox.confirm('确认订单已完成？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).catch(() => {
    return
  })

  try {
    await updateOrderStatus(orderId, { status: 4 })
    ElMessage.success('订单已完成')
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
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-tabs {
  margin-right: -15px;
}

.order-item {
  border: 1px solid #eee;
  margin-bottom: 20px;
  border-radius: 4px;
  cursor: pointer;
  transition: box-shadow 0.3s;
}

.order-item:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: #f5f5f5;
}

.order-info {
  display: flex;
  gap: 20px;
  font-size: 14px;
  color: #666;
}

.order-time {
  display: flex;
  align-items: center;
  gap: 5px;
}

.order-number {
  color: #333;
}

.order-content {
  padding: 15px 20px;
}

.order-products {
  margin-bottom: 15px;
}

.product-item {
  display: flex;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px dashed #eee;
}

.product-item:last-child {
  border-bottom: none;
}

.product-image {
  width: 60px;
  height: 60px;
  overflow: hidden;
  border-radius: 4px;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-info {
  flex: 1;
  margin-left: 15px;
}

.product-name {
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 5px;
}

.product-desc {
  font-size: 12px;
  color: #999;
}

.product-price {
  text-align: right;
}

.product-price .price {
  font-size: 16px;
  color: #f56c6c;
  font-weight: bold;
}

.product-price .quantity {
  margin-left: 10px;
  color: #999;
}

.order-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 15px;
  border-top: 1px solid #eee;
}

.total-info {
  display: flex;
  align-items: center;
  gap: 30px;
  color: #666;
}

.total-price {
  font-size: 14px;
}

.total-price strong {
  font-size: 20px;
  color: #f56c6c;
}

.order-footer {
  padding: 10px 20px;
  background: #fafafa;
  font-size: 13px;
  color: #999;
  display: flex;
  gap: 30px;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}
</style>
