<template>
  <div class="my-appointments-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>我的预约</span>
          <el-button type="primary" @click="goToAppointment">
            <el-icon><Plus /></el-icon>
            新增预约
          </el-button>
        </div>
      </template>

      <el-tabs v-model="activeTab" class="appointment-tabs" @tab-change="handleTabChange">
        <el-tab-pane label="全部" name="all" />
        <el-tab-pane label="待确认" name="1" />
        <el-tab-pane label="已确认" name="2" />
        <el-tab-pane label="服务中" name="3" />
        <el-tab-pane label="已完成" name="4" />
        <el-tab-pane label="已取消" name="5" />
      </el-tabs>

      <el-table
        v-loading="loading"
        :data="appointments"
        style="width: 100%"
        empty-text="暂无预约记录"
      >
        <el-table-column prop="appointment_no" label="预约编号" width="180">
          <template #default="scope">
            <span class="appointment-no">{{ scope.row.appointment_no }}</span>
          </template>
        </el-table-column>
        <el-table-column label="服务项目" min-width="200">
          <template #default="scope">
            <div class="service-items">
              <div v-for="item in scope.row.items" :key="item.id" class="service-item">
                {{ item.item_name }}
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="服务时间" width="200">
          <template #default="scope">
            <div class="service-time-info">
              <p class="date">{{ scope.row.service_date }}</p>
              <p class="time">{{ scope.row.service_time }}</p>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="技师" width="120">
          <template #default="scope">
            <span>{{ scope.row.technician_name || '自动分配' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="pay_amount" label="金额" width="100">
          <template #default="scope">
            <span class="amount">¥{{ scope.row.pay_amount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="scope">
            <el-button type="primary" link @click="viewDetail(scope.row.id)">
              详情
            </el-button>
            <el-button
              v-if="scope.row.status === 1 || scope.row.status === 2"
              type="danger"
              link
              @click="cancelAppointment(scope.row)"
            >
              取消
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-if="total > 0"
        class="pagination"
        background
        layout="prev, pager, next, total, jumper"
        :total="total"
        :page-size="pageSize"
        :current-page="currentPage"
        @current-change="handlePageChange"
      />
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAppointmentList, cancelAppointment as cancelAppointmentApi } from '@/api/appointment'

const router = useRouter()

const activeTab = ref('all')
const loading = ref(false)
const appointments = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

const statusMap = {
  1: { text: '待确认', type: 'warning' },
  2: { text: '已确认', type: 'primary' },
  3: { text: '服务中', type: 'info' },
  4: { text: '已完成', type: 'success' },
  5: { text: '已取消', type: 'info' }
}

const getStatusText = (status) => statusMap[status]?.text || '未知'
const getStatusType = (status) => statusMap[status]?.type || 'info'

const loadAppointments = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      page_size: pageSize.value
    }
    if (activeTab.value !== 'all') {
      params.status = parseInt(activeTab.value)
    }
    const res = await getAppointmentList(params)
    appointments.value = res.data.list
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('获取预约列表失败')
  } finally {
    loading.value = false
  }
}

const goToAppointment = () => {
  router.push('/appointment')
}

const viewDetail = (id) => {
  router.push(`/appointments/${id}`)
}

const cancelAppointment = async (apt) => {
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
    await cancelAppointmentApi(apt.id)
    ElMessage.success('预约已取消')
    loadAppointments()
  } catch (error) {
    ElMessage.error('取消预约失败')
  }
}

const handleTabChange = () => {
  currentPage.value = 1
  loadAppointments()
}

const handlePageChange = (page) => {
  currentPage.value = page
  loadAppointments()
}

onMounted(() => {
  loadAppointments()
})
</script>

<style scoped>
.my-appointments-container {
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.appointment-tabs {
  margin-bottom: 20px;
}

.appointment-no {
  font-family: 'Consolas', monospace;
  color: #409eff;
}

.service-items {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.service-item {
  font-size: 13px;
  color: #666;
}

.service-time-info {
  font-size: 13px;
}

.service-time-info .date {
  margin-bottom: 3px;
  color: #333;
}

.service-time-info .time {
  color: #666;
}

.amount {
  font-size: 16px;
  color: #f56c6c;
  font-weight: bold;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
