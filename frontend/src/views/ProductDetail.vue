<template>
  <div class="product-detail-container">
    <el-card v-loading="loading">
      <el-row :gutter="30">
        <el-col :span="10">
          <el-image
            class="product-image"
            :src="product.image_url"
            :preview-src-list="[product.image_url]"
            fit="cover"
          />
        </el-col>
        <el-col :span="14">
          <div class="product-info">
            <h1 class="product-name">{{ product.name }}</h1>
            <p class="product-desc">{{ product.description }}</p>
            <div class="product-price-section">
              <span class="current-price">¥{{ product.price }}</span>
              <span class="original-price" v-if="product.original_price">
                ¥{{ product.original_price }}
              </span>
              <el-tag v-if="product.original_price && product.price < product.original_price" type="danger" effect="dark">
                限时优惠
              </el-tag>
            </div>
            <div class="product-meta">
              <div class="meta-item">
                <span class="label">分类：</span>
                <span class="value">{{ categoryName }}</span>
              </div>
              <div class="meta-item">
                <span class="label">销量：</span>
                <span class="value">{{ product.sales_count }} 件</span>
              </div>
              <div class="meta-item">
                <span class="label">状态：</span>
                <span class="value">
                  <el-tag :type="product.status === 1 ? 'success' : 'warning'">
                    {{ product.status === 1 ? '在售' : '即将下架' }}
                  </el-tag>
                </span>
              </div>
            </div>
            <el-divider />
            <div class="quantity-section">
              <span class="label">购买数量：</span>
              <el-input-number
                v-model="quantity"
                :min="1"
                :max="99"
                size="large"
              />
              <span class="stock-info" v-if="product.stock_quantity">
                库存 {{ product.stock_quantity }} 件
              </span>
            </div>
            <div class="action-section">
              <el-button type="primary" size="large" @click="handleAddToCart">
                <el-icon><ShoppingCart /></el-icon>
                加入购物车
              </el-button>
              <el-button type="danger" size="large" @click="handleBuyNow">
                <el-icon><Coin /></el-icon>
                立即购买
              </el-button>
            </div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <el-card class="detail-card" style="margin-top: 20px">
      <template #header>
        <span>商品详情</span>
      </template>
      <div class="detail-content" v-html="product.detail_content || product.description">
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getProductById, getCategories } from '@/api/product'
import { useCartStore } from '@/store/cart'
import { useUserStore } from '@/store/user'

const route = useRoute()
const router = useRouter()
const cartStore = useCartStore()
const userStore = useUserStore()

const loading = ref(false)
const product = ref({})
const categories = ref([])
const quantity = ref(1)

const categoryName = computed(() => {
  const cat = categories.value.find(c => c.id === product.value.category_id)
  return cat?.name || ''
})

const loadProduct = async () => {
  const id = route.params.id
  if (!id) return

  loading.value = true
  try {
    const res = await getProductById(id)
    product.value = res.data
  } catch (error) {
    ElMessage.error('获取商品详情失败')
  } finally {
    loading.value = false
  }
}

const loadCategories = async () => {
  try {
    const res = await getCategories()
    categories.value = res.data
  } catch (error) {
    console.error('获取分类失败:', error)
  }
}

const handleAddToCart = () => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }
  cartStore.addProduct(product.value, quantity.value)
}

const handleBuyNow = async () => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  try {
    await cartStore.addProduct(product.value, quantity.value)
    router.push('/cart')
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

onMounted(() => {
  loadCategories()
  loadProduct()
})
</script>

<style scoped>
.product-detail-container {
  max-width: 1200px;
  margin: 0 auto;
}

.product-image {
  width: 100%;
  height: 400px;
  border-radius: 8px;
}

.product-info {
  padding: 10px 0;
}

.product-name {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 15px;
  color: #333;
}

.product-desc {
  font-size: 14px;
  color: #666;
  margin-bottom: 20px;
  line-height: 1.6;
}

.product-price-section {
  background: #f5f5f5;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
}

.current-price {
  font-size: 32px;
  font-weight: bold;
  color: #f56c6c;
}

.original-price {
  font-size: 16px;
  color: #999;
  text-decoration: line-through;
}

.product-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 30px;
}

.meta-item {
  display: flex;
  align-items: center;
}

.meta-item .label {
  color: #999;
}

.meta-item .value {
  color: #333;
}

.quantity-section {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
}

.quantity-section .label {
  color: #666;
}

.stock-info {
  color: #999;
  font-size: 14px;
}

.action-section {
  display: flex;
  gap: 15px;
}

.action-section .el-button {
  padding: 12px 40px;
}

.detail-card {
  margin-top: 20px;
}

.detail-content {
  line-height: 1.8;
  color: #333;
  font-size: 14px;
}
</style>
