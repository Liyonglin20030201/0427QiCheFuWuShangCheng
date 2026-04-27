<template>
  <div class="appointment-container">
    <el-card>
      <template #header>
        <span class="header-title">维修保养预约看板</span>
      </template>

      <el-steps :active="currentStep" align-center finish-status="success" class="appointment-steps">
        <el-step title="选择服务" :description="currentStep >= 0 ? '已选择' : '未选择'" />
        <el-step title="选择技师" :description="currentStep >= 1 ? '已选择' : '未选择'" />
        <el-step title="选择时间" :description="currentStep >= 2 ? '已选择' : '未选择'" />
        <el-step title="确认预约" :description="currentStep >= 3 ? '已完成' : '待确认'" />
      </el-steps>

      <div class="step-content">
        <div v-if="currentStep === 0" class="step-1">
          <h3 class="step-title">请选择服务项目</h3>
          <el-tabs v-model="activeCategory" class="category-tabs">
            <el-tab-pane
              v-for="(items, category) in groupedItems"
              :key="category"
              :label="getCategoryLabel(category)"
              :name="category"
            >
              <el-row :gutter="20">
                <el-col :span="8" v-for="item in items" :key="item.id">
                  <el-card
                    class="service-card"
                    :class="{ 'is-selected': isItemSelected(item.id) }"
                    @click="toggleItem(item)"
                  >
                    <div class="card-header">
                      <img :src="item.image_url" :alt="item.name" class="service-image" />
                      <el-checkbox
                        :model-value="isItemSelected(item.id)"
                        :disabled="false"
                      />
                    </div>
                    <div class="card-body">
                      <h4 class="service-name">{{ item.name }}</h4>
                      <p class="service-desc">{{ item.description }}</p>
                      <div class="service-meta">
                        <span class="duration">时长：{{ item.duration }}分钟</span>
                        <span class="price">¥{{ item.price }}</span>
                      </div>
                      <div v-if="item.original_price" class="original-price">
                        原价：¥{{ item.original_price }}
                      </div>
                    </div>
                  </el-card>
                </el-col>
              </el-row>
            </el-tab-pane>
          </el-tabs>
        </div>

        <div v-else-if="currentStep === 1" class="step-2">
          <h3 class="step-title">请选择技师（可选）</h3>
          <el-row :gutter="20">
            <el-col :span="6" v-for="tech in technicians" :key="tech.id">
              <el-card
                class="technician-card"
                :class="{ 'is-selected': selectedTechnician?.id === tech.id }"
                @click="selectTechnician(tech)"
              >
                <el-avatar :size="80" :src="tech.avatar" class="tech-avatar">
                  {{ tech.name.charAt(0) }}
                </el-avatar>
                <h4 class="tech-name">{{ tech.name }}</h4>
                <div class="tech-rating">
                  <el-rate v-model="tech.rating" disabled :max="5" />
                  <span class="rating-text">{{ tech.rating }}分</span>
                </div>
                <p class="tech-specialty">专长：{{ tech.specialty }}</p>
                <p class="tech-order-count">服务次数：{{ tech.order_count }}次</p>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card
                class="technician-card no-preference-card"
                :class="{ 'is-selected': selectedTechnician === null }"
                @click="selectTechnician(null)"
              >
                <div class="no-preference-icon">
                  <el-icon :size="60"><Promotion /></el-icon>
                </div>
                <h4 class="tech-name">不指定技师</h4>
                <p class="tech-desc">系统自动分配空闲技师</p>
              </el-card>
            </el-col>
          </el-row>
        </div>

        <div v-else-if="currentStep === 2" class="step-3">
          <h3 class="step-title">请选择服务日期和时间</h3>
          
          <div class="date-selection">
            <el-date-picker
              v-model="selectedDate"
              type="date"
              placeholder="选择服务日期"
              :disabled-date="disabledDate"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              style="width: 250px"
              size="large"
              @change="onDateChange"
            />
            <span class="date-hint">请选择未来7天内的日期</span>
          </div>

          <div class="time-selection" v-if="selectedDate">
            <h4 class="time-title">可用时段</h4>
            <div class="time-slots" v-loading="loadingTimeSlots">
              <div
                v-for="slot in timeSlots"
                :key="slot.time_slot"
                class="time-slot-item"
                :class="{
                  'is-available': slot.available,
                  'is-selected': selectedTimeSlot === slot.time_slot
                }"
                @click="selectTimeSlot(slot)"
              >
                <span class="slot-time">{{ slot.time_slot }}</span>
                <span v-if="slot.available" class="slot-status available">
                  可预约 (剩余{{ slot.remaining }}/3)
                </span>
                <span v-else class="slot-status unavailable">
                  已满
                </span>
              </div>
            </div>
          </div>
        </div>

        <div v-else-if="currentStep === 3" class="step-4">
          <h3 class="step-title">确认预约信息</h3>
          
          <el-descriptions :column="2" border class="summary-desc">
            <el-descriptions-item label="服务项目">
              <div class="selected-items-summary">
                <div v-for="item in selectedItems" :key="item.id" class="summary-item">
                  <span class="item-name">{{ item.name }}</span>
                  <span class="item-price">¥{{ item.price }}</span>
                </div>
              </div>
            </el-descriptions-item>
            <el-descriptions-item label="服务技师">
              {{ selectedTechnician ? selectedTechnician.name : '系统自动分配' }}
            </el-descriptions-item>
            <el-descriptions-item label="服务日期">
              {{ selectedDate }}
            </el-descriptions-item>
            <el-descriptions-item label="服务时间">
              {{ selectedTimeSlot }}
            </el-descriptions-item>
          </el-descriptions>

          <el-card class="price-summary-card">
            <template #header>
              <span>价格明细</span>
            </template>
            <div class="price-row">
              <span>服务项目总价</span>
              <span>¥{{ totalAmount.toFixed(2) }}</span>
            </div>
            <el-divider />
            <div class="price-row total">
              <span>预约金额</span>
              <span class="total-price">¥{{ totalAmount.toFixed(2) }}</span>
            </div>
          </el-card>

          <div class="remark-section">
            <el-input
              v-model="remark"
              type="textarea"
              :rows="3"
              placeholder="选填，请输入预约备注（如：特殊需求、联系信息等）"
              maxlength="200"
              show-word-limit
            />
          </div>
        </div>
      </div>

      <div class="step-actions">
        <el-button v-if="currentStep > 0" size="large" @click="prevStep">
          上一步
        </el-button>
        <el-button
          v-if="currentStep < 3"
          type="primary"
          size="large"
          :disabled="!canGoNext()"
          @click="nextStep"
        >
          下一步
        </el-button>
        <el-button
          v-if="currentStep === 3"
          type="primary"
          size="large"
          :loading="submitting"
          @click="submitAppointment"
        >
          提交预约
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getTechnicians,
  getAppointmentItems,
  getAvailableTimeSlots,
  createAppointment
} from '@/api/appointment'

const router = useRouter()

const currentStep = ref(0)
const activeCategory = ref('保养')

const loadingTimeSlots = ref(false)
const submitting = ref(false)

const appointmentItems = ref([])
const technicians = ref([])
const timeSlots = ref([])

const selectedItems = ref([])
const selectedTechnician = ref(null)
const selectedDate = ref('')
const selectedTimeSlot = ref('')
const remark = ref('')

const groupedItems = computed(() => {
  const groups = {}
  appointmentItems.value.forEach(item => {
    const category = item.category || '其他'
    if (!groups[category]) {
      groups[category] = []
    }
    groups[category].push(item)
  })
  return groups
})

const totalAmount = computed(() => {
  return selectedItems.value.reduce((sum, item) => sum + item.price, 0)
})

const categoryLabels = {
  '保养': '保养服务',
  '维修': '维修服务',
  '轮胎': '轮胎服务',
  '美容': '美容服务',
  '其他': '其他服务'
}

const getCategoryLabel = (category) => {
  return categoryLabels[category] || category
}

const disabledDate = (time) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const maxDate = new Date(today)
  maxDate.setDate(maxDate.getDate() + 7)
  
  return time.getTime() < today.getTime() || time.getTime() > maxDate.getTime()
}

const isItemSelected = (itemId) => {
  return selectedItems.value.some(item => item.id === itemId)
}

const toggleItem = (item) => {
  const index = selectedItems.value.findIndex(i => i.id === item.id)
  if (index > -1) {
    selectedItems.value.splice(index, 1)
  } else {
    selectedItems.value.push(item)
  }
}

const selectTechnician = (tech) => {
  selectedTechnician.value = tech
}

const onDateChange = async () => {
  selectedTimeSlot.value = ''
  if (selectedDate.value) {
    await loadTimeSlots()
  }
}

const loadTimeSlots = async () => {
  loadingTimeSlots.value = true
  try {
    const params = {
      date: selectedDate.value
    }
    if (selectedTechnician.value) {
      params.technician_id = selectedTechnician.value.id
    }
    const res = await getAvailableTimeSlots(params)
    timeSlots.value = res.data
  } catch (error) {
    ElMessage.error('获取时段信息失败')
  } finally {
    loadingTimeSlots.value = false
  }
}

const selectTimeSlot = (slot) => {
  if (!slot.available) return
  selectedTimeSlot.value = slot.time_slot
}

const canGoNext = () => {
  if (currentStep.value === 0) {
    return selectedItems.value.length > 0
  }
  if (currentStep.value === 1) {
    return true
  }
  if (currentStep.value === 2) {
    return selectedDate.value && selectedTimeSlot.value
  }
  return true
}

const nextStep = async () => {
  if (currentStep.value === 1 && selectedDate.value) {
    await loadTimeSlots()
  }
  currentStep.value++
}

const prevStep = () => {
  currentStep.value--
}

const submitAppointment = async () => {
  try {
    await ElMessageBox.confirm('确认提交预约？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'info'
    })
  } catch {
    return
  }

  submitting.value = true
  try {
    const res = await createAppointment({
      service_date: selectedDate.value,
      service_time: selectedTimeSlot.value,
      technician_id: selectedTechnician.value?.id || null,
      items: selectedItems.value.map(item => ({
        item_id: item.id,
        quantity: 1
      })),
      remark: remark.value
    })

    ElMessage.success('预约成功！')
    router.push(`/appointments/${res.data.id}`)
  } catch (error) {
    ElMessage.error('预约失败，请重试')
  } finally {
    submitting.value = false
  }
}

const loadData = async () => {
  try {
    const [itemsRes, techRes] = await Promise.all([
      getAppointmentItems({ page_size: 100 }),
      getTechnicians({ page_size: 100 })
    ])
    appointmentItems.value = itemsRes.data.list
    technicians.value = techRes.data.list
  } catch (error) {
    console.error('Load data error:', error)
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.appointment-container {
  max-width: 1200px;
  margin: 0 auto;
}

.header-title {
  font-size: 18px;
  font-weight: bold;
}

.appointment-steps {
  margin-bottom: 40px;
  padding: 20px 0;
}

.step-title {
  font-size: 18px;
  margin-bottom: 20px;
  color: #333;
}

.step-content {
  min-height: 400px;
}

.category-tabs {
  margin-top: 20px;
}

.service-card {
  margin-bottom: 20px;
  cursor: pointer;
  transition: all 0.3s;
}

.service-card:hover {
  border-color: #409eff;
}

.service-card.is-selected {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 10px;
}

.service-image {
  width: 100%;
  height: 120px;
  object-fit: cover;
  border-radius: 4px;
}

.service-name {
  font-size: 15px;
  font-weight: bold;
  margin-bottom: 5px;
}

.service-desc {
  font-size: 13px;
  color: #999;
  margin-bottom: 10px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.service-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.duration {
  font-size: 13px;
  color: #666;
}

.price {
  font-size: 18px;
  color: #f56c6c;
  font-weight: bold;
}

.original-price {
  font-size: 12px;
  color: #999;
  text-decoration: line-through;
  margin-top: 5px;
}

.technician-card {
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  padding: 20px;
}

.technician-card:hover {
  border-color: #409eff;
}

.technician-card.is-selected {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.tech-avatar {
  margin-bottom: 15px;
}

.tech-name {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 10px;
}

.tech-rating {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 10px;
}

.rating-text {
  font-size: 14px;
  color: #666;
}

.tech-specialty,
.tech-order-count {
  font-size: 13px;
  color: #999;
  margin-bottom: 5px;
}

.no-preference-card {
  height: 240px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.no-preference-icon {
  color: #409eff;
  margin-bottom: 15px;
}

.tech-desc {
  font-size: 13px;
  color: #999;
}

.date-selection {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 30px;
}

.date-hint {
  font-size: 13px;
  color: #999;
}

.time-title {
  font-size: 16px;
  margin-bottom: 15px;
  color: #333;
}

.time-slots {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
}

.time-slot-item {
  padding: 15px 25px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
  min-width: 140px;
}

.time-slot-item.is-available:hover {
  border-color: #409eff;
}

.time-slot-item.is-selected {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.slot-time {
  display: block;
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 5px;
}

.slot-status {
  font-size: 12px;
}

.slot-status.available {
  color: #67c23a;
}

.slot-status.unavailable {
  color: #999;
}

.summary-desc {
  margin-bottom: 20px;
}

.selected-items-summary {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  padding: 5px 0;
}

.item-name {
  font-size: 14px;
}

.item-price {
  font-size: 14px;
  color: #f56c6c;
}

.price-summary-card {
  margin-bottom: 20px;
}

.price-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  font-size: 14px;
}

.price-row.total {
  font-size: 18px;
  font-weight: bold;
}

.total-price {
  color: #f56c6c;
}

.remark-section {
  margin-bottom: 20px;
}

.step-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  padding-top: 20px;
  border-top: 1px solid #eee;
  margin-top: 30px;
}
</style>
