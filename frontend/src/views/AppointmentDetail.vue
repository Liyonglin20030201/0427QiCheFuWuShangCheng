<template>
  <div class="appointment-detail-container">
    <el-card v-loading="loading">
      <template #header>
        <div class="card-header">
          <span>预约详情</span>
          <el-button type="primary" size="small" @click="handleBack">
            <el-icon><ArrowLeft /></el-icon>
            返回预约列表
          </el-button>
        </div>
      </template>

      <div class="status-section">
        <el-steps :active="getStepActive()" align-center finish-status="success">
          <el-step title="待确认" :description="appointment.status >= 1 ? '已下单' : ''" />
          <el-step title="已确认" :description="appointment.status >= 2 ? '预约成功' : ''" />
          <el-step title="服务中" :description="appointment.status >= 3 ? '服务进行中' : ''" />
          <el-step title="已完成" :description="appointment.status >= 4 ? '服务完成' : ''" />
        </el-steps>
      </div>

      <el-divider />

      <el-row :gutter="20">
        <el-col :span="16">
          <el-card class="section-card">
            <template #header>
              <span>服务项目</span>
            </template>
            <div class="service-list">
              <div
                v-for="item in appointment.items"
                :key="item.id"
                class="service-item"
              >
                <div class="service-info">
                  <h4 class="service-name">{{ item.item_name }}</h4>
                </div>
                <div class="service-price">
                  <span class="price">¥{{ item.price }}</span>
                  <span class="quantity">x{{ item.quantity }}</span>
                  <span class="subtotal">小计：¥{{ item.total_price }}</span>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="8">
          <el-card class="section-card">
            <template #header>
              <span>预约信息</span>
            </template>
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="预约编号">
                <span class="appointment-no">{{ appointment.appointment_no }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="预约状态">
                <el-tag :type="getStatusType(appointment.status)">
                  {{ getStatusText(appointment.status) }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="服务日期">
                {{ appointment.service_date }}
              </el-descriptions-item>
              <el-descriptions-item label="服务时间">
                {{ appointment.service_time }}
              </el-descriptions-item>
              <el-descriptions-item label="服务技师">
                {{ appointment.technician_name || '系统自动分配' }}
              </el-descriptions-item>
              <el-descriptions-item label="创建时间">
                {{ formatDate(appointment.created_at) }}
              </el-descriptions-item>
              <el-descriptions-item v-if="appointment.remark" label="备注">
                {{ appointment.remark }}
              </el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>
      </el-row>

      <el-card class="section-card" style="margin-top: 20px">
        <template #header>
          <span>价格明细</span>
        </template>
        <div class="price-detail">
          <div class="price-row">
            <span>服务项目总价</span>
            <span>¥{{ appointment.total_amount }}</span>
          </div>
          <div class="price-row" v-if="appointment.discount_amount > 0">
            <span>优惠金额</span>
            <span class="discount">-¥{{ appointment.discount_amount }}</span>
          </div>
          <el-divider />
          <div class="price-row total-row">
            <span>预约金额</span>
            <span class="total-price">¥{{ appointment.pay_amount }}</span>
          </div>
        </div>
      </el-card>

      <div class="action-section">
        <el-button
          v-if="appointment.status === 1"
          type="primary"
          size="large"
          @click="handlePay"
        >
          去付款
        </el-button>
        <el-button
          v-if="appointment.status === 1 || appointment.status === 2"
          size="large"
          @click="handleCancel"
        >
          取消预约
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAppointmentById, cancelAppointment } from '@/api/appointment'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const appointment = ref({
  items: []
})

const statusMap = {
  1: { text: '待确认', type: 'warning' },
  2: { text: '已确认', type: 'primary' },
  3: { text: '服务中', type: 'info' },
  4: { text: '已完成', type: 'success' },
  5: { text: '已取消', type: 'info' }
}

const getStatusText = (status) => statusMap[status]?.text || '未知'
const getStatusType = (status) => statusMap[status]?.type || 'info'

const getStepActive = () => {
  const status = appointment.value.status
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

const loadAppointment = async () => {
  const id = route.params.id
  if (!id) {
    router.push('/my-appointments')
    return
  }

  loading.value = true
  try {
    const res = await getAppointmentById(id)
    appointment.value = res.data
  } catch (error) {
    ElMessage.error('获取预约详情失败')
  } finally {
    loading.value = false
  }
}

const handleBack = () => {
  router.push('/my-appointments')
}

const handlePay = () => {
  ElMessage.success('跳转到支付页面')
}

const handleCancel = async () => {
  try {
    await ElMessageBox.confirm('确定要取消该预约吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
  } catch {
    return
  }

  try {
    await cancelAppointment(appointment.value.id)
    ElMessage.success('预约已取消')
    loadAppointment()
  } catch (error) {
    ElMessage.error('取消预约失败')
  }
}

onMounted(() => {
  loadAppointment()
})
</script>

<style scoped>
.appointment-detail-container {
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.status-section {
  padding: 20px 0;
}

.section-card {
  margin-bottom: 0;
}

.appointment-no {
  font-family: 'Consolas', monospace;
  color: #409eff;
}

.service-list {
}

.service-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 0;
  border-bottom: 1px dashed #eee;
}

.service-item:last-child {
  border-bottom: none;
}

.service-name {
  font-size: 15px;
  font-weight: bold;
  margin-bottom: 5px;
}

.service-price {
  text-align: right;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.service-price .price {
  font-size: 16px;
  color: #f56c6c;
  font-weight: bold;
}

.service-price .quantity {
  color: #999;
}

.service-price .subtotal {
  color: #333;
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

.action-section {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}
</style>
