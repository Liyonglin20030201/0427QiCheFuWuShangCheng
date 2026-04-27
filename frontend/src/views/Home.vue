<template>
  <div class="home-container">
    <div class="banner-section">
      <el-carousel height="350px" indicator-position="outside" type="card" :interval="4000">
        <el-carousel-item v-for="banner in banners" :key="banner.id">
          <div class="banner-item" :style="{ backgroundImage: `url(${banner.image_url})` }">
            <div class="banner-content">
              <h2>{{ banner.title }}</h2>
              <p>{{ banner.description }}</p>
              <el-button type="primary" v-if="banner.link_url" @click="handleBannerClick(banner)">
                立即查看
              </el-button>
            </div>
          </div>
        </el-carousel-item>
      </el-carousel>
    </div>

    <div class="category-section">
      <h3 class="section-title">服务分类</h3>
      <div class="category-list">
        <div
          v-for="category in categories"
          :key="category.id"
          class="category-item"
          @click="handleCategoryClick(category)"
        >
          <div class="category-icon" :style="{ background: category.color }">
            <el-icon><component :is="category.icon" /></el-icon>
          </div>
          <span class="category-name">{{ category.name }}</span>
        </div>
      </div>
    </div>

    <div class="recommend-section">
      <h3 class="section-title">热门推荐</h3>
      <el-row :gutter="20">
        <el-col :span="6" v-for="product in recommendProducts" :key="product.id">
          <el-card class="product-card" @click="goToProductDetail(product.id)">
            <div class="product-image">
              <img :src="product.image_url" :alt="product.name" />
            </div>
            <div class="product-info">
              <h4 class="product-name">{{ product.name }}</h4>
              <p class="product-desc">{{ product.description }}</p>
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
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getBanners, getCategories, getRecommendProducts } from '@/api/product'
import { useCartStore } from '@/store/cart'
import { useUserStore } from '@/store/user'

const router = useRouter()
const cartStore = useCartStore()
const userStore = useUserStore()

const banners = ref([])
const categories = ref([])
const recommendProducts = ref([])

const loadBanners = async () => {
  try {
    const res = await getBanners()
    banners.value = res.data
  } catch (error) {
    console.error('获取轮播图失败:', error)
  }
}

const loadCategories = async () => {
  try {
    const res = await getCategories()
    categories.value = res.data.map(cat => ({
      ...cat,
      icon: getCategoryIcon(cat.name),
      color: getCategoryColor(cat.name)
    }))
  } catch (error) {
    console.error('获取分类失败:', error)
  }
}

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

const getCategoryColor = (name) => {
  const colors = {
    '洗车美容': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    '维修保养': 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    '轮胎服务': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    '汽车装饰': 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    '汽车改装': 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    '救援服务': 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)'
  }
  return colors[name] || '#409eff'
}

const loadRecommendProducts = async () => {
  try {
    const res = await getRecommendProducts()
    recommendProducts.value = res.data
  } catch (error) {
    console.error('获取推荐商品失败:', error)
  }
}

const handleBannerClick = (banner) => {
  if (banner.link_url) {
    router.push(banner.link_url)
  }
}

const handleCategoryClick = (category) => {
  router.push(`/products?category=${category.id}`)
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
  loadBanners()
  loadCategories()
  loadRecommendProducts()
})
</script>

<style scoped>
.home-container {
  max-width: 1200px;
  margin: 0 auto;
}

.banner-section {
  margin-bottom: 30px;
}

.banner-item {
  height: 350px;
  background-size: cover;
  background-position: center;
  position: relative;
  display: flex;
  align-items: center;
}

.banner-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(to right, rgba(0, 0, 0, 0.5), transparent);
}

.banner-content {
  position: relative;
  z-index: 1;
  padding-left: 80px;
  color: #fff;
}

.banner-content h2 {
  font-size: 36px;
  margin-bottom: 15px;
}

.banner-content p {
  font-size: 18px;
  margin-bottom: 25px;
  opacity: 0.9;
}

.category-section {
  margin-bottom: 40px;
}

.section-title {
  font-size: 20px;
  font-weight: bold;
  margin-bottom: 20px;
  color: #333;
  padding-left: 10px;
  border-left: 4px solid #409eff;
}

.category-list {
  display: flex;
  gap: 30px;
  justify-content: center;
  flex-wrap: wrap;
}

.category-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: transform 0.3s;
}

.category-item:hover {
  transform: translateY(-5px);
}

.category-icon {
  width: 70px;
  height: 70px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
  color: #fff;
  font-size: 30px;
}

.category-name {
  font-size: 14px;
  color: #333;
}

.recommend-section {
  margin-bottom: 40px;
}

.product-card {
  cursor: pointer;
  transition: all 0.3s;
  margin-bottom: 20px;
}

.product-card:hover {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  transform: translateY(-5px);
}

.product-image {
  height: 200px;
  overflow: hidden;
  margin: -20px -20px 15px -20px;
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

.product-name {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-desc {
  font-size: 13px;
  color: #999;
  margin-bottom: 12px;
  height: 36px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.product-price {
  margin-bottom: 15px;
}

.current-price {
  font-size: 20px;
  font-weight: bold;
  color: #f56c6c;
}

.original-price {
  font-size: 14px;
  color: #999;
  text-decoration: line-through;
  margin-left: 10px;
}

.product-actions {
  text-align: right;
}
</style>
