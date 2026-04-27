<template>
  <div class="products-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>商品管理</span>
          <el-button type="primary" @click="showAddDialog = true">
            <el-icon><Plus /></el-icon>
            添加商品
          </el-button>
        </div>
      </template>

      <div class="filter-section">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索商品名称"
          style="width: 200px"
          clearable
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select v-model="filterCategory" placeholder="选择分类" clearable style="width: 150px; margin-left: 15px">
          <el-option
            v-for="category in categories"
            :key="category.id"
            :label="category.name"
            :value="category.id"
          />
        </el-select>
        <el-select v-model="filterStatus" placeholder="选择状态" clearable style="width: 120px; margin-left: 15px">
          <el-option label="在售" :value="1" />
          <el-option label="下架" :value="0" />
        </el-select>
        <el-button type="primary" style="margin-left: 15px" @click="handleSearch">
          搜索
        </el-button>
      </div>

      <el-table :data="products" v-loading="loading" style="width: 100%; margin-top: 20px">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="image_url" label="图片" width="100">
          <template #default="scope">
            <el-image
              :src="scope.row.image_url"
              :preview-src-list="[scope.row.image_url]"
              fit="cover"
              style="width: 60px; height: 60px"
            />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="商品名称" />
        <el-table-column prop="category_name" label="分类" width="120" />
        <el-table-column prop="price" label="价格" width="100">
          <template #default="scope">
            <span style="color: #f56c6c; font-weight: bold">¥{{ scope.row.price }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="original_price" label="原价" width="100">
          <template #default="scope">
            <span v-if="scope.row.original_price" style="text-decoration: line-through; color: #999">
              ¥{{ scope.row.original_price }}
            </span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="sales_count" label="销量" width="80" />
        <el-table-column prop="stock_quantity" label="库存" width="80" />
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
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button type="primary" link @click="handleEdit(scope.row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(scope.row)">删除</el-button>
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
      v-model="showAddDialog"
      :title="isEdit ? '编辑商品' : '添加商品'"
      width="700px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="productFormRef"
        :model="productForm"
        :rules="productRules"
        label-width="100px"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="商品名称" prop="name">
              <el-input v-model="productForm.name" placeholder="请输入商品名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="商品分类" prop="category_id">
              <el-select v-model="productForm.category_id" placeholder="请选择分类" style="width: 100%">
                <el-option
                  v-for="category in categories"
                  :key="category.id"
                  :label="category.name"
                  :value="category.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="售价" prop="price">
              <el-input-number v-model="productForm.price" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="原价" prop="original_price">
              <el-input-number v-model="productForm.original_price" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="库存" prop="stock_quantity">
              <el-input-number v-model="productForm.stock_quantity" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="商品图片" prop="image_url">
          <el-input v-model="productForm.image_url" placeholder="请输入图片URL" />
        </el-form-item>
        <el-form-item label="商品描述" prop="description">
          <el-input
            v-model="productForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入商品描述"
          />
        </el-form-item>
        <el-form-item label="商品详情" prop="detail_content">
          <el-input
            v-model="productForm.detail_content"
            type="textarea"
            :rows="5"
            placeholder="请输入商品详情"
          />
        </el-form-item>
        <el-form-item label="商品状态">
          <el-radio-group v-model="productForm.status">
            <el-radio :value="1">上架</el-radio>
            <el-radio :value="0">下架</el-radio>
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
import {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  updateProductStatus
} from '@/api/admin'
import { getCategories } from '@/api/product'

const loading = ref(false)
const submitting = ref(false)
const products = ref([])
const categories = ref([])

const searchKeyword = ref('')
const filterCategory = ref(null)
const filterStatus = ref(null)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const showAddDialog = ref(false)
const isEdit = ref(false)
const editId = ref(null)
const productFormRef = ref(null)

const productForm = reactive({
  name: '',
  category_id: null,
  price: 0,
  original_price: null,
  stock_quantity: 999,
  image_url: '',
  description: '',
  detail_content: '',
  status: 1
})

const productRules = {
  name: [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  category_id: [{ required: true, message: '请选择商品分类', trigger: 'change' }],
  price: [{ required: true, message: '请输入售价', trigger: 'blur' }],
  image_url: [{ required: true, message: '请输入商品图片', trigger: 'blur' }]
}

const loadCategories = async () => {
  try {
    const res = await getCategories()
    categories.value = res.data
  } catch (error) {
    console.error('获取分类失败:', error)
  }
}

const loadProducts = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      page_size: pageSize.value,
      keyword: searchKeyword.value || undefined,
      category_id: filterCategory.value || undefined,
      status: filterStatus.value !== null ? filterStatus.value : undefined
    }
    const res = await getAllProducts(params)
    products.value = res.data.list.map(item => ({
      ...item,
      category_name: categories.value.find(c => c.id === item.category_id)?.name || ''
    }))
    total.value = res.data.total
  } catch (error) {
    console.error('获取商品列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  loadProducts()
}

const handlePageChange = () => {
  loadProducts()
}

const handleStatusChange = async (row) => {
  try {
    await updateProductStatus(row.id, row.status)
    ElMessage.success(row.status === 1 ? '商品已上架' : '商品已下架')
  } catch (error) {
    ElMessage.error('操作失败')
    row.status = row.status === 1 ? 0 : 1
  }
}

const handleEdit = (row) => {
  isEdit.value = true
  editId.value = row.id
  Object.assign(productForm, {
    name: row.name,
    category_id: row.category_id,
    price: row.price,
    original_price: row.original_price,
    stock_quantity: row.stock_quantity,
    image_url: row.image_url,
    description: row.description,
    detail_content: row.detail_content,
    status: row.status
  })
  showAddDialog.value = true
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定要删除该商品吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).catch(() => {
    return
  })

  try {
    await deleteProduct(row.id)
    ElMessage.success('删除成功')
    loadProducts()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

const handleSubmit = async () => {
  const valid = await productFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    if (isEdit.value) {
      await updateProduct(editId.value, productForm)
      ElMessage.success('修改成功')
    } else {
      await createProduct(productForm)
      ElMessage.success('添加成功')
    }
    showAddDialog.value = false
    resetForm()
    loadProducts()
  } catch (error) {
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  productFormRef.value?.resetFields()
  Object.assign(productForm, {
    name: '',
    category_id: null,
    price: 0,
    original_price: null,
    stock_quantity: 999,
    image_url: '',
    description: '',
    detail_content: '',
    status: 1
  })
  isEdit.value = false
  editId.value = null
}

onMounted(() => {
  loadCategories()
  loadProducts()
})
</script>

<style scoped>
.products-container {
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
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
</style>
