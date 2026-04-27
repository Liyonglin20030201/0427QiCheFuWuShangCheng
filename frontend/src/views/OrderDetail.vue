<template>
  <div class="order-detail-container">
    <el-card v-loading="loading">
      <template #header>
        <div class="card-header">
          <span>订单详情</span>
          <el-button type="primary" size="small" @click="handleBack">
            <el-icon><ArrowLeft /></el-icon>
            返回订单列表
          </el-button>
        </div>
      </template>

      <div class="order-status-section">
        <el-steps :active="getStepActive()" align-center>
          <el-step title="待付款" :description="order.status >= 1 ? '下单成功' : ''" />
          <el-step title="待服务" :description="order.status >= 2 ? '支付成功' : ''" />
          <el-step title="服务中" :description="order.status >= 3 ? '服务进行中' : ''" />
          <el-step title="已完成" :description="order.status >= 4 ? '服务完成' : ''" />
        </el-steps>
      </div>

      <el-divider />

      <el-row :gutter="20">
        <el-col :span="16">
          <el-card class="section-card">
            <template #header>
              <span>商品信息</span>
            </template>
            <div class="product-list">
              <div
                v-for="item in order.items"
                :key="item.id"
                class="product-item"
              >
                <div class="product-image" @click="goToProductDetail(item.product_id)">
                  <img :src="item.image_url" :alt="item.name" />
                </div>
                <div class="product-info" @click="goToProductDetail(item.product_id)">
                  <h4 class="product-name">{{ item.name }}</h4>
                  <p class="product-desc">{{ item.description }}</p>
                </div>
                <div class="product-price">
                  <span class="price">¥{{ item.price }}</span>
                  <span class="quantity">x{{ item.quantity }}</span>
                  <span class="subtotal">小计：¥{{ (item.price * item.quantity).toFixed(2) }}</span>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="8">
          <el-card class="section-card">
            <template #header>
              <span>订单信息</span>
            </template>
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="订单编号">{{ order.order_no }}</el-descriptions-item>
              <el-descriptions-item label="订单状态">
                <el-tag :type="getStatusType(order.status)">{{ getStatusText(order.status) }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="创建时间">{{ formatDate(order.created_at) }}</el-descriptions-item>
              <el-descriptions-item label="支付时间">{{ order.paid_at ? formatDate(order.paid_at) : '-' }}</el-descriptions-item>
              <el-descriptions-item label="完成时间">{{ order.completed_at ? formatDate(order.completed_at) : '-' }}</el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" style="margin-top: 20px">
        <el-col :span="12">
          <el-card class="section-card">
            <template #header>
              <span>服务地址</span>
            </template>
            <div class="address-info" v-if="order.address_info">
              <p>
                <strong>{{ order.real_name }}</strong>
                <span style="margin-left: 20px">{{ order.phone }}</span>
              </p>
              <p>{{ order.address_info }}</p>
            </div>
            <el-empty v-else description="暂无地址信息" :image-size="60" />
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card class="section-card">
            <template #header>
              <span>服务时间</span>
            </template>
            <div class="service-time" v-if="order.service_time">
              <p>{{ order.service_time }}</p>
              <p class="service-time-tip">请在约定时间内前往服务点</p>
            </div>
            <el-empty v-else description="暂无服务时间" :image-size="60" />
          </el-card>
        </el-col>
      </el-row>

      <el-card class="section-card" style="margin-top: 20px">
        <template #header>
          <span>价格明细</span>
        </template>
        <div class="price-detail">
          <div class="price-row">
            <span>商品总价</span>
            <span>¥{{ order.total_amount }}</span>
          </div>
          <div class="price-row" v-if="order.discount_amount > 0">
            <span>优惠金额</span>
            <span class="discount">-¥{{ order.discount_amount }}</span>
          </div>
          <el-divider />
          <div class="price-row total-row">
            <span>应付金额</span>
            <span class="total-price">¥{{ order.pay_amount }}</span>
          </div>
        </div>
      </el-card>

      <div class="order-actions">
        <el-button v-if="order.status === 1" type="primary" size="large" @click="handlePay">
          去付款
        </el-button>
        <el-button v-if="order.status === 1" size="large" @click="handleCancel">
          取消订单
        </el-button>
        <el-button v-if="order.status === 2" type="success" size="large" @click="handleComplete">
          确认完成
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getOrderById, cancelOrder, updateOrderStatus } from '@/api/order'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const order = ref({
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

const getStepActive = () => {
  const status = order.value.status
  if (status >= 4) return 3
  if (status >= 3) return 2
  if (status >= 2) return 1
  return 0
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const loadOrder = async () => {
  const id = route.params.id
  if (!id) return

  loading.value = true
  try {
    const res = await getOrderById(id)
    order.value = res.data
  } catch (error) {
    ElMessage.error('获取订单详情失败')
  } finally {
    loading.value = false
  }
}

const handleBack = () => {
  router.push('/orders')
}

const goToProductDetail = (productId) => {
  router.push(`/products/${productId}`)
}

const handlePay = () => {
  ElMessage.success('跳转到支付页面')
}

const handleCancel = async () => {
  await ElMessageBox.confirm('确定要取消该订单吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).catch(() => {
    return
  })

  try {
    await cancelOrder(order.value.id)
    ElMessage.success('订单已取消')
    loadOrder()
  } catch (error) {
    ElMessage.error('取消订单失败')
  }
}

const handleComplete = async () => {
  await ElMessageBox.confirm('确认订单已完成？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).catch(() => {
    return
  })

  try {
    await updateOrderStatus(order.value.id, { status: 4 })
    ElMessage.success('订单已完成')
    loadOrder()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

onMounted(() => {
  loadOrder()
})
</script>

<style scoped>
.order-detail-container {
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.order-status-section {
  padding: 20px 0;
}

.section-card {
  margin-bottom: 0;
}

.product-list {
}

.product-item {
  display: flex;
  align-items: center;
  padding: 15px 0;
  border-bottom: 1px dashed #eee;
}

.product-item:last-child {
  border-bottom: none;
}

.product-image {
  width: 80px;
  height: 80px;
  overflow: hidden;
  border-radius: 4px;
  cursor: pointer;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-info {
  flex: 1;
  margin-left: 15px;
  cursor: pointer;
}

.product-name {
  font-size: 15px;
  font-weight: bold;
  margin-bottom: 5px;
}

.product-desc {
  font-size: 13px;
  color: #999;
}

.product-price {
  text-align: right;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.product-price .price {
  font-size: 16px;
  color: #f56c6c;
  font-weight: bold;
}

.product-price .quantity {
  color: #999;
}

.product-price .subtotal {
  color: #333;
}

.address-info p {
  margin: 5px 0;
  font-size: 14px;
}

.service-time p {
  margin: 5px 0;
  font-size: 14px;
}

.service-time-tip {
  color: #999;
  font-size: 12px;
}

.price-detail {
  padding: 10px 0;
}

.price-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 14px;
}

.price-row .discount {
  color: #67c23a;
}

.total-row {
  font-size: 16px;
  font-weight: bold;
}

.total-price {
  color: #f56c6c;
  font-size: 20px;
}

.order-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}
</style>
