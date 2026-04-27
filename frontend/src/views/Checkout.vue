<template>
  <div class="checkout-container">
    <el-card v-loading="loading">
      <template #header>
        <span>确认订单</span>
      </template>

      <el-divider content-position="left">
        <span class="divider-title">
          <el-icon><Location /></el-icon>
          选择服务地址
        </span>
      </el-divider>

      <div class="address-section">
        <el-radio-group v-model="selectedAddressId">
          <div class="address-list">
            <div
              v-for="address in addressList"
              :key="address.id"
              class="address-item"
              :class="{ 'active': selectedAddressId === address.id }"
            >
              <el-radio :value="address.id" />
              <div class="address-info">
                <div class="address-header">
                  <span class="name">{{ address.real_name }}</span>
                  <span class="phone">{{ address.phone }}</span>
                  <el-tag v-if="address.is_default" type="success" size="small">默认</el-tag>
                </div>
                <div class="address-detail">
                  {{ address.province }} {{ address.city }} {{ address.district }} {{ address.detail }}
                </div>
              </div>
            </div>
          </div>
        </el-radio-group>
        <el-button type="primary" link @click="showAddressDialog = true">
          <el-icon><Plus /></el-icon>
          添加新地址
        </el-button>
      </div>

      <el-divider content-position="left">
        <span class="divider-title">
          <el-icon><Clock /></el-icon>
          选择服务时间
        </span>
      </el-divider>

      <div class="time-section">
        <el-date-picker
          v-model="serviceDate"
          type="date"
          placeholder="选择服务日期"
          :disabled-date="disabledDate"
          style="width: 200px; margin-right: 20px"
        />
        <el-select v-model="serviceTime" placeholder="选择服务时段" style="width: 200px">
          <el-option label="09:00 - 10:00" value="09:00-10:00" />
          <el-option label="10:00 - 11:00" value="10:00-11:00" />
          <el-option label="11:00 - 12:00" value="11:00-12:00" />
          <el-option label="14:00 - 15:00" value="14:00-15:00" />
          <el-option label="15:00 - 16:00" value="15:00-16:00" />
          <el-option label="16:00 - 17:00" value="16:00-17:00" />
          <el-option label="17:00 - 18:00" value="17:00-18:00" />
        </el-select>
      </div>

      <el-divider content-position="left">
        <span class="divider-title">
          <el-icon><ShoppingCart /></el-icon>
          商品信息
        </span>
      </el-divider>

      <div class="product-section">
        <div
          v-for="item in selectedItems"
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
            <span class="subtotal">小计：¥{{ (item.price * item.quantity).toFixed(2) }}</span>
          </div>
        </div>
      </div>

      <el-divider content-position="left">
        <span class="divider-title">
          <el-icon><Edit /></el-icon>
          订单备注
        </span>
      </el-divider>

      <div class="remark-section">
        <el-input
          v-model="orderRemark"
          type="textarea"
          :rows="3"
          placeholder="选填，请输入订单备注（如：特殊需求、联系信息等）"
          maxlength="200"
          show-word-limit
        />
      </div>

      <div class="order-summary">
        <div class="summary-left">
          <span>共 {{ cartStore.selectedCount }} 件商品</span>
        </div>
        <div class="summary-right">
          <div class="summary-row">
            <span>商品总价：</span>
            <span>¥{{ cartStore.selectedTotalPrice.toFixed(2) }}</span>
          </div>
          <div class="summary-row">
            <span>运费：</span>
            <span>¥0.00</span>
          </div>
          <div class="summary-row total">
            <span>应付金额：</span>
            <span class="total-price">¥{{ cartStore.selectedTotalPrice.toFixed(2) }}</span>
          </div>
        </div>
      </div>

      <div class="submit-section">
        <el-button type="danger" size="large" :loading="submitting" @click="handleSubmit">
          提交订单
        </el-button>
      </div>
    </el-card>

    <el-dialog
      v-model="showAddressDialog"
      title="添加地址"
      width="500px"
    >
      <el-form
        ref="addressFormRef"
        :model="addressForm"
        :rules="addressRules"
        label-width="80px"
      >
        <el-form-item label="收货人" prop="real_name">
          <el-input v-model="addressForm.real_name" placeholder="请输入收货人姓名" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="addressForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="省份" prop="province">
          <el-input v-model="addressForm.province" placeholder="请输入省份" />
        </el-form-item>
        <el-form-item label="城市" prop="city">
          <el-input v-model="addressForm.city" placeholder="请输入城市" />
        </el-form-item>
        <el-form-item label="区县" prop="district">
          <el-input v-model="addressForm.district" placeholder="请输入区县" />
        </el-form-item>
        <el-form-item label="详细地址" prop="detail">
          <el-input
            v-model="addressForm.detail"
            type="textarea"
            :rows="2"
            placeholder="请输入详细地址"
          />
        </el-form-item>
        <el-form-item label="设为默认">
          <el-switch v-model="addressForm.is_default" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddressDialog = false">取消</el-button>
        <el-button type="primary" @click="saveAddress" :loading="addressLoading">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useCartStore } from '@/store/cart'
import { getAddressList, addAddress } from '@/api/user'
import { createOrder } from '@/api/order'
import { checkTimeSlotAvailability } from '@/api/admin'

const router = useRouter()
const cartStore = useCartStore()

const loading = ref(false)
const submitting = ref(false)
const addressLoading = ref(false)

const addressList = ref([])
const selectedAddressId = ref(null)
const serviceDate = ref(null)
const serviceTime = ref('')
const orderRemark = ref('')

const showAddressDialog = ref(false)
const addressFormRef = ref(null)
const addressForm = ref({
  real_name: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  detail: '',
  is_default: false
})

const selectedItems = computed(() => cartStore.selectedItems)

const addressRules = {
  real_name: [{ required: true, message: '请输入收货人姓名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  province: [{ required: true, message: '请输入省份', trigger: 'blur' }],
  city: [{ required: true, message: '请输入城市', trigger: 'blur' }],
  district: [{ required: true, message: '请输入区县', trigger: 'blur' }],
  detail: [{ required: true, message: '请输入详细地址', trigger: 'blur' }]
}

const disabledDate = (time) => {
  return time.getTime() < Date.now() - 8.64e7
}

const loadAddressList = async () => {
  loading.value = true
  try {
    const res = await getAddressList()
    addressList.value = res.data
    if (addressList.value.length > 0) {
      const defaultAddr = addressList.value.find(a => a.is_default)
      selectedAddressId.value = defaultAddr ? defaultAddr.id : addressList.value[0].id
    }
  } catch (error) {
    console.error('获取地址列表失败:', error)
  } finally {
    loading.value = false
  }
}

const saveAddress = async () => {
  const valid = await addressFormRef.value.validate().catch(() => false)
  if (!valid) return

  addressLoading.value = true
  try {
    await addAddress(addressForm.value)
    ElMessage.success('添加成功')
    showAddressDialog.value = false
    loadAddressList()
    resetAddressForm()
  } catch (error) {
    ElMessage.error('添加失败')
  } finally {
    addressLoading.value = false
  }
}

const resetAddressForm = () => {
  addressForm.value = {
    real_name: '',
    phone: '',
    province: '',
    city: '',
    district: '',
    detail: '',
    is_default: false
  }
}

const handleSubmit = async () => {
  if (!selectedAddressId.value) {
    ElMessage.warning('请选择服务地址')
    return
  }
  if (!serviceDate.value) {
    ElMessage.warning('请选择服务日期')
    return
  }
  if (!serviceTime.value) {
    ElMessage.warning('请选择服务时段')
    return
  }

  const selectedAddress = addressList.value.find(a => a.id === selectedAddressId.value)
  if (!selectedAddress) {
    ElMessage.warning('请选择有效的服务地址')
    return
  }

  const serviceDateTime = `${formatDate(serviceDate.value)} ${serviceTime.value}`

  try {
    const availabilityRes = await checkTimeSlotAvailability(serviceDateTime)
    if (!availabilityRes.data.available) {
      ElMessage.warning(`该时段名额已满！当前已预约 ${availabilityRes.data.current_count}/${availabilityRes.data.max_count}，请选择其他时间`)
      return
    }
  } catch (error) {
    console.error('检查时段名额失败:', error)
  }

  submitting.value = true
  try {
    const res = await createOrder({
      address_id: selectedAddressId.value,
      service_time: serviceDateTime,
      remark: orderRemark.value,
      items: selectedItems.value.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.price
      }))
    })
    ElMessage.success('订单提交成功')
    router.push(`/orders/${res.data.id}`)
  } catch (error) {
    ElMessage.error('订单提交失败')
  } finally {
    submitting.value = false
  }
}

const formatDate = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

onMounted(() => {
  if (selectedItems.value.length === 0) {
    ElMessage.warning('请先选择要结算的商品')
    router.push('/cart')
    return
  }
  loadAddressList()
})
</script>

<style scoped>
.checkout-container {
  max-width: 1200px;
  margin: 0 auto;
}

.divider-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 16px;
  font-weight: bold;
  color: #333;
}

.address-section {
}

.address-list {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin-bottom: 15px;
}

.address-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 15px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  cursor: pointer;
  width: calc(50% - 8px);
  transition: all 0.3s;
}

.address-item:hover {
  border-color: #409eff;
}

.address-item.active {
  border-color: #409eff;
  background: #ecf5ff;
}

.address-info {
  flex: 1;
}

.address-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 8px;
}

.name {
  font-weight: bold;
}

.phone {
  color: #666;
}

.address-detail {
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.time-section {
  display: flex;
  align-items: center;
}

.product-section {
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

.remark-section {
  margin-bottom: 20px;
}

.order-summary {
  background: #f5f5f5;
  padding: 20px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.summary-left {
  margin-bottom: 15px;
  color: #666;
}

.summary-right {
}

.summary-row {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 20px;
  padding: 8px 0;
  font-size: 14px;
}

.summary-row.total {
  font-size: 16px;
  font-weight: bold;
  padding-top: 15px;
  margin-top: 15px;
  border-top: 1px solid #ddd;
}

.total-price {
  color: #f56c6c;
  font-size: 24px;
}

.submit-section {
  display: flex;
  justify-content: flex-end;
}

.submit-section .el-button {
  padding: 15px 60px;
}
</style>
