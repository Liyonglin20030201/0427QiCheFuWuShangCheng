<template>
  <div class="products-container">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card>
          <template #header>
            <span>商品分类</span>
          </template>
          <el-menu
            :default-active="selectedCategory"
            @select="handleCategorySelect"
          >
            <el-menu-item index="">
              <el-icon><Goods /></el-icon>
              <span>全部商品</span>
            </el-menu-item>
            <el-menu-item
              v-for="category in categories"
              :key="category.id"
              :index="String(category.id)"
            >
              <el-icon><component :is="category.icon" /></el-icon>
              <span>{{ category.name }}</span>
            </el-menu-item>
          </el-menu>
        </el-card>
      </el-col>
      <el-col :span="18">
        <el-card>
          <template #header>
            <div class="filter-header">
              <span>商品列表</span>
              <div class="filter-actions">
                <el-input
                  v-model="searchKeyword"
                  placeholder="搜索商品"
                  style="width: 200px"
                  clearable
                  @clear="handleSearch"
                  @keyup.enter="handleSearch"
                >
                  <template #append>
                    <el-button @click="handleSearch">
                      <el-icon><Search /></el-icon>
                    </el-button>
                  </template>
                </el-input>
                <el-select v-model="sortBy" placeholder="排序" style="width: 120px; margin-left: 10px" @change="handleSort">
                  <el-option label="默认排序" value="" />
                  <el-option label="价格从低到高" value="price_asc" />
                  <el-option label="价格从高到低" value="price_desc" />
                  <el-option label="销量最高" value="sales_desc" />
                </el-select>
              </div>
            </div>
          </template>

          <el-empty v-if="products.length === 0 && !loading" description="暂无商品" />

          <div v-else class="products-grid">
            <el-card
              v-for="product in products"
              :key="product.id"
              class="product-card"
              @click="goToProductDetail(product.id)"
              v-loading="loading"
            >
              <div class="product-image">
                <img :src="product.image_url" :alt="product.name" />
                <el-tag v-if="product.status === 2" type="warning" size="small" class="status-tag">
                  即将下架
                </el-tag>
              </div>
              <div class="product-info">
                <h4 class="product-name">{{ product.name }}</h4>
                <p class="product-desc">{{ product.description }}</p>
                <div class="product-meta">
                  <span class="sales">销量: {{ product.sales_count }}</span>
                </div>
                <div class="product-price">
                  <span class="current-price">¥{{ product.price }}</span>
                  <span class="original-price" v-if="product.original_price">
                    ¥{{ product.original_price }}
                  </span>
                </div>
                <div class="product-actions">
                  <el-button type="primary" size="small" @click.stop="addToCart(product)">
                    <el-icon><ShoppingCart /></el-icon>
                    加入购物车
                  </el-button>
                </div>
              </div>
            </el-card>
          </div>

          <div class="pagination-container" v-if="total > 0">
            <el-pagination
              v-model:current-page="currentPage"
              :page-size="pageSize"
              :total="total"
              layout="prev, pager, next, total"
              @current-change="handlePageChange"
            />
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getProducts, getCategories } from '@/api/product'
import { useCartStore } from '@/store/cart'
import { useUserStore } from '@/store/user'

const router = useRouter()
const route = useRoute()
const cartStore = useCartStore()
const userStore = useUserStore()

const loading = ref(false)
const products = ref([])
const categories = ref([])
const selectedCategory = ref('')
const searchKeyword = ref('')
const sortBy = ref('')
const currentPage = ref(1)
const pageSize = ref(12)
const total = ref(0)

const queryParams = computed(() => {
  const params = {
    page: currentPage.value,
    page_size: pageSize.value
  }
  
  if (selectedCategory.value) {
    params.category_id = selectedCategory.value
  }
  if (searchKeyword.value && searchKeyword.value.trim()) {
    params.keyword = searchKeyword.value.trim()
  }
  if (sortBy.value) {
    params.sort_by = sortBy.value
  }
  
  return params
})

const getCategoryIcon = (name) => {
  const icons = {
    '洗车美容': 'Brush',
    '维修保养': 'Tools',
    '轮胎服务': 'Finished',
    '汽车装饰': 'MagicStick',
    '汽车改装': 'Setting',
    '救援服务': 'Service'
  }
  return icons[name] || 'Goods'
}

const loadCategories = async () => {
  try {
    const res = await getCategories()
    categories.value = res.data.map(cat => ({
      ...cat,
      icon: getCategoryIcon(cat.name)
    }))
  } catch (error) {
    console.error('获取分类失败:', error)
  }
}

const loadProducts = async () => {
  loading.value = true
  try {
    const res = await getProducts(queryParams.value)
    products.value = res.data.list
    total.value = res.data.total
  } catch (error) {
    console.error('获取商品列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleCategorySelect = (index) => {
  selectedCategory.value = index
  currentPage.value = 1
  loadProducts()
}

const handleSearch = () => {
  currentPage.value = 1
  loadProducts()
}

const handleSort = () => {
  currentPage.value = 1
  loadProducts()
}

const handlePageChange = () => {
  loadProducts()
}

const goToProductDetail = (id) => {
  router.push(`/products/${id}`)
}

const addToCart = (product) => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }
  cartStore.addProduct(product, 1)
}

onMounted(() => {
  const category = route.query.category
  const keyword = route.query.keyword
  if (category) {
    selectedCategory.value = String(category)
  }
  if (keyword) {
    searchKeyword.value = decodeURIComponent(keyword)
  }
  loadCategories()
  loadProducts()
})
</script>

<style scoped>
.products-container {
  max-width: 1200px;
  margin: 0 auto;
}

.filter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-actions {
  display: flex;
  align-items: center;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

.product-card {
  cursor: pointer;
  transition: all 0.3s;
}

.product-card:hover {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  transform: translateY(-5px);
}

.product-image {
  height: 180px;
  overflow: hidden;
  margin: -20px -20px 15px -20px;
  position: relative;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.product-card:hover .product-image img {
  transform: scale(1.05);
}

.status-tag {
  position: absolute;
  top: 10px;
  right: 10px;
}

.product-name {
  font-size: 15px;
  font-weight: bold;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-desc {
  font-size: 12px;
  color: #999;
  margin-bottom: 10px;
  height: 32px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.product-meta {
  margin-bottom: 10px;
}

.sales {
  font-size: 12px;
  color: #999;
}

.product-price {
  margin-bottom: 12px;
}

.current-price {
  font-size: 18px;
  font-weight: bold;
  color: #f56c6c;
}

.original-price {
  font-size: 12px;
  color: #999;
  text-decoration: line-through;
  margin-left: 8px;
}

.product-actions {
  text-align: right;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}
</style>
