<template>
  <div class="profile-container">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card>
          <template #header>
            <span>个人中心</span>
          </template>
          <el-menu :default-active="activeMenu" @select="handleMenuSelect">
            <el-menu-item index="info">
              <el-icon><User /></el-icon>
              <span>基本信息</span>
            </el-menu-item>
            <el-menu-item index="address">
              <el-icon><Location /></el-icon>
              <span>收货地址</span>
            </el-menu-item>
            <el-menu-item index="password">
              <el-icon><Lock /></el-icon>
              <span>修改密码</span>
            </el-menu-item>
          </el-menu>
        </el-card>
      </el-col>
      <el-col :span="18">
        <el-card v-show="activeMenu === 'info'">
          <template #header>
            <span>基本信息</span>
          </template>
          <el-form
            ref="infoFormRef"
            :model="infoForm"
            :rules="infoRules"
            label-width="100px"
          >
            <el-form-item label="用户名" prop="username">
              <el-input v-model="infoForm.username" disabled />
            </el-form-item>
            <el-form-item label="手机号" prop="phone">
              <el-input v-model="infoForm.phone" placeholder="请输入手机号" />
            </el-form-item>
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="infoForm.email" placeholder="请输入邮箱" />
            </el-form-item>
            <el-form-item label="昵称" prop="nickname">
              <el-input v-model="infoForm.nickname" placeholder="请输入昵称" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="updateInfo" :loading="infoLoading">
                保存修改
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <el-card v-show="activeMenu === 'address'">
          <template #header>
            <div class="card-header">
              <span>收货地址</span>
              <el-button type="primary" size="small" @click="showAddDialog = true">
                添加地址
              </el-button>
            </div>
          </template>
          <el-empty v-if="addressList.length === 0" description="暂无收货地址" />
          <el-divider v-else />
          <div v-for="address in addressList" :key="address.id" class="address-item">
            <div class="address-info">
              <span class="name">{{ address.real_name }}</span>
              <span class="phone">{{ address.phone }}</span>
              <el-tag v-if="address.is_default" type="success" size="small">默认</el-tag>
            </div>
            <div class="address-detail">
              {{ address.province }} {{ address.city }} {{ address.district }} {{ address.detail }}
            </div>
            <div class="address-actions">
              <el-button text type="primary" @click="editAddress(address)">
                <el-icon><Edit /></el-icon>
                编辑
              </el-button>
              <el-button text type="danger" @click="deleteAddress(address.id)">
                <el-icon><Delete /></el-icon>
                删除
              </el-button>
            </div>
          </div>
        </el-card>

        <el-card v-show="activeMenu === 'password'">
          <template #header>
            <span>修改密码</span>
          </template>
          <el-form
            ref="passwordFormRef"
            :model="passwordForm"
            :rules="passwordRules"
            label-width="120px"
          >
            <el-form-item label="原密码" prop="oldPassword">
              <el-input v-model="passwordForm.oldPassword" type="password" show-password />
            </el-form-item>
            <el-form-item label="新密码" prop="newPassword">
              <el-input v-model="passwordForm.newPassword" type="password" show-password />
            </el-form-item>
            <el-form-item label="确认新密码" prop="confirmPassword">
              <el-input v-model="passwordForm.confirmPassword" type="password" show-password />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="updatePassword" :loading="passwordLoading">
                确认修改
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog
      v-model="showAddDialog"
      :title="isEdit ? '编辑地址' : '添加地址'"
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
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="saveAddress" :loading="addressLoading">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/store/user'
import {
  updateUserInfo,
  changePassword,
  getAddressList,
  addAddress,
  updateAddress,
  deleteAddress as deleteAddressApi
} from '@/api/user'

const userStore = useUserStore()
const activeMenu = ref('info')

const infoFormRef = ref(null)
const passwordFormRef = ref(null)
const addressFormRef = ref(null)

const infoLoading = ref(false)
const passwordLoading = ref(false)
const addressLoading = ref(false)

const showAddDialog = ref(false)
const isEdit = ref(false)
const editId = ref(null)
const addressList = ref([])

const userInfo = computed(() => userStore.userInfo)

const infoForm = reactive({
  username: '',
  phone: '',
  email: '',
  nickname: ''
})

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const addressForm = reactive({
  real_name: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  detail: '',
  is_default: false
})

const infoRules = {
  phone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }]
}

const validateConfirmPassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const passwordRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度为 6-20 个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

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

const handleMenuSelect = (index) => {
  activeMenu.value = index
}

const loadUserInfo = () => {
  if (userInfo.value) {
    infoForm.username = userInfo.value.username || ''
    infoForm.phone = userInfo.value.phone || ''
    infoForm.email = userInfo.value.email || ''
    infoForm.nickname = userInfo.value.nickname || ''
  }
}

const loadAddressList = async () => {
  try {
    const res = await getAddressList()
    addressList.value = res.data
  } catch (error) {
    console.error('获取地址列表失败:', error)
  }
}

const updateInfo = async () => {
  const valid = await infoFormRef.value.validate().catch(() => false)
  if (!valid) return

  infoLoading.value = true
  try {
    await updateUserInfo({
      phone: infoForm.phone,
      email: infoForm.email,
      nickname: infoForm.nickname
    })
    userStore.updateUserInfo({
      ...userInfo.value,
      phone: infoForm.phone,
      email: infoForm.email,
      nickname: infoForm.nickname
    })
    ElMessage.success('保存成功')
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    infoLoading.value = false
  }
}

const updatePassword = async () => {
  const valid = await passwordFormRef.value.validate().catch(() => false)
  if (!valid) return

  passwordLoading.value = true
  try {
    await changePassword({
      old_password: passwordForm.oldPassword,
      new_password: passwordForm.newPassword
    })
    ElMessage.success('密码修改成功')
    passwordFormRef.value.resetFields()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '密码修改失败')
  } finally {
    passwordLoading.value = false
  }
}

const editAddress = (address) => {
  isEdit.value = true
  editId.value = address.id
  addressForm.real_name = address.real_name
  addressForm.phone = address.phone
  addressForm.province = address.province
  addressForm.city = address.city
  addressForm.district = address.district
  addressForm.detail = address.detail
  addressForm.is_default = address.is_default
  showAddDialog.value = true
}

const saveAddress = async () => {
  const valid = await addressFormRef.value.validate().catch(() => false)
  if (!valid) return

  addressLoading.value = true
  try {
    if (isEdit.value) {
      await updateAddress(editId.value, addressForm)
      ElMessage.success('修改成功')
    } else {
      await addAddress(addressForm)
      ElMessage.success('添加成功')
    }
    showAddDialog.value = false
    resetAddressForm()
    loadAddressList()
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    addressLoading.value = false
  }
}

const deleteAddress = async (id) => {
  await ElMessageBox.confirm('确定要删除该地址吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).catch(() => {})

  try {
    await deleteAddressApi(id)
    ElMessage.success('删除成功')
    loadAddressList()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

const resetAddressForm = () => {
  addressForm.real_name = ''
  addressForm.phone = ''
  addressForm.province = ''
  addressForm.city = ''
  addressForm.district = ''
  addressForm.detail = ''
  addressForm.is_default = false
  isEdit.value = false
  editId.value = null
}

onMounted(() => {
  loadUserInfo()
  loadAddressList()
})
</script>

<style scoped>
.profile-container {
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.address-item {
  padding: 15px 0;
  border-bottom: 1px solid #eee;
}

.address-item:last-child {
  border-bottom: none;
}

.address-info {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 10px;
}

.name {
  font-weight: bold;
  font-size: 16px;
}

.phone {
  color: #666;
}

.address-detail {
  color: #666;
  margin-bottom: 10px;
}

.address-actions {
  display: flex;
  gap: 10px;
}
</style>
