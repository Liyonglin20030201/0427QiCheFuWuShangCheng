<template>
  <div class="banner-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>轮播图管理</span>
          <el-button type="primary" @click="showAddDialog = true">
            <el-icon><Plus /></el-icon>
            添加轮播图
          </el-button>
        </div>
      </template>

      <el-table :data="banners" v-loading="loading" style="width: 100%">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="image_url" label="图片" width="200">
          <template #default="scope">
            <el-image
              :src="scope.row.image_url"
              :preview-src-list="[scope.row.image_url]"
              fit="cover"
              style="width: 180px; height: 80px"
            />
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" width="200" />
        <el-table-column prop="description" label="描述" />
        <el-table-column prop="link_url" label="链接地址" width="200">
          <template #default="scope">
            <span v-if="scope.row.link_url">{{ scope.row.link_url }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="sort_order" label="排序" width="80" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-switch
              v-model="scope.row.status"
              :active-value="1"
              :inactive-value="0"
              @change="handleStatusChange(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="scope">
            <el-button type="primary" link @click="handleEdit(scope.row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container" v-if="total > 0">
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
      v-model="showAddDialog"
      :title="isEdit ? '编辑轮播图' : '添加轮播图'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="bannerFormRef"
        :model="bannerForm"
        :rules="bannerRules"
        label-width="100px"
      >
        <el-form-item label="标题" prop="title">
          <el-input v-model="bannerForm.title" placeholder="请输入轮播图标题（选填）" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="bannerForm.description"
            type="textarea"
            :rows="2"
            placeholder="请输入轮播图描述（选填）"
          />
        </el-form-item>
        <el-form-item label="图片地址" prop="image_url">
          <el-input v-model="bannerForm.image_url" placeholder="请输入图片URL">
            <template #append>
              <el-button @click="handlePreviewImage">
                <el-icon><View /></el-icon>
                预览
              </el-button>
            </template>
          </el-input>
          <div v-if="bannerForm.image_url" class="image-preview" style="margin-top: 10px">
            <el-image
              :src="bannerForm.image_url"
              :preview-src-list="[bannerForm.image_url]"
              fit="cover"
              style="width: 100%; height: 150px"
            />
          </div>
        </el-form-item>
        <el-form-item label="链接地址" prop="link_url">
          <el-input v-model="bannerForm.link_url" placeholder="请输入点击跳转的链接地址（选填）" />
          <div class="form-tip">例如：/products?category=1 或完整URL</div>
        </el-form-item>
        <el-form-item label="排序" prop="sort_order">
          <el-input-number v-model="bannerForm.sort_order" :min="0" :max="999" style="width: 150px" />
          <div class="form-tip">数值越小越靠前</div>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="bannerForm.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAllBanners, createBanner, updateBanner, deleteBanner, updateBannerStatus } from '@/api/admin'

const loading = ref(false)
const submitting = ref(false)
const banners = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const showAddDialog = ref(false)
const isEdit = ref(false)
const editId = ref(null)
const bannerFormRef = ref(null)

const bannerForm = reactive({
  title: '',
  description: '',
  image_url: '',
  link_url: '',
  sort_order: 0,
  status: 1
})

const bannerRules = {
  image_url: [
    { required: true, message: '请输入图片地址', trigger: 'blur' }
  ]
}

const loadBanners = async () => {
  loading.value = true
  try {
    const res = await getAllBanners({
      page: currentPage.value,
      page_size: pageSize.value
    })
    banners.value = res.data.list
    total.value = res.data.total
  } catch (error) {
    console.error('获取轮播图列表失败:', error)
    ElMessage.error('获取轮播图列表失败')
  } finally {
    loading.value = false
  }
}

const handlePageChange = () => {
  loadBanners()
}

const handleStatusChange = async (row) => {
  try {
    await updateBannerStatus(row.id, row.status)
    ElMessage.success(row.status === 1 ? '已启用' : '已禁用')
  } catch (error) {
    ElMessage.error('操作失败')
    row.status = row.status === 1 ? 0 : 1
  }
}

const handleEdit = (row) => {
  isEdit.value = true
  editId.value = row.id
  Object.assign(bannerForm, {
    title: row.title || '',
    description: row.description || '',
    image_url: row.image_url,
    link_url: row.link_url || '',
    sort_order: row.sort_order,
    status: row.status
  })
  showAddDialog.value = true
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定要删除该轮播图吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).catch(() => {
    return
  })

  try {
    await deleteBanner(row.id)
    ElMessage.success('删除成功')
    loadBanners()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

const handlePreviewImage = () => {
  if (!bannerForm.image_url) {
    ElMessage.warning('请先输入图片地址')
    return
  }
}

const handleSubmit = async () => {
  const valid = await bannerFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    if (isEdit.value) {
      await updateBanner(editId.value, bannerForm)
      ElMessage.success('修改成功')
    } else {
      await createBanner(bannerForm)
      ElMessage.success('添加成功')
    }
    showAddDialog.value = false
    resetForm()
    loadBanners()
  } catch (error) {
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  bannerFormRef.value?.resetFields()
  Object.assign(bannerForm, {
    title: '',
    description: '',
    image_url: '',
    link_url: '',
    sort_order: 0,
    status: 1
  })
  isEdit.value = false
  editId.value = null
}

onMounted(() => {
  loadBanners()
})
</script>

<style scoped>
.banner-container {
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.form-tip {
  font-size: 12px;
  color: #999;
  margin-top: 5px;
}
</style>
