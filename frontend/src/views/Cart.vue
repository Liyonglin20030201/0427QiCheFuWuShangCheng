<template>
  <div class="cart-container">
    <el-card v-loading="loading">
      <template #header>
        <div class="card-header">
          <span>购物车</span>
          <span class="item-count">共 {{ cartStore.totalCount }} 件商品</span>
        </div>
      </template>

      <el-empty v-if="cartStore.cartList.length === 0" description="购物车是空的，快去选购吧">
        <el-button type="primary" @click="$router.push('/products')">去逛逛</el-button>
      </el-empty>

      <div v-else>
        <div class="cart-table-header">
          <el-checkbox
            v-model="isAllSelected"
            :indeterminate="isIndeterminate"
            @change="handleSelectAll"
          >
            全选
          </el-checkbox>
          <span class="col-name">商品信息</span>
          <span class="col-price">单价</span>
          <span class="col-quantity">数量</span>
          <span class="col-subtotal">小计</span>
          <span class="col-action">操作</span>
        </div>

        <div class="cart-items">
          <div
            v-for="item in cartStore.cartList"
            :key="item.id"
            class="cart-item"
            :class="{ 'item-selected': item.selected }"
          >
            <div class="col-checkbox">
              <el-checkbox v-model="item.selected" @change="handleSelectionChange">
              </el-checkbox>
            </div>
            <div class="col-name">
              <div class="product-image" @click="goToProductDetail(item.product_id)">
                <img :src="item.image_url" :alt="item.name" />
              </div>
              <div class="product-info" @click="goToProductDetail(item.product_id)">
                <h4 class="product-name">{{ item.name }}</h4>
                <p class="product-desc">{{ item.description }}</p>
              </div>
            </div>
            <div class="col-price">
              <span class="price">¥{{ item.price }}</span>
            </div>
            <div class="col-quantity">
              <el-input-number
                v-model="item.quantity"
                :min="1"
                :max="99"
                size="small"
                @change="handleQuantityChange(item.id, item.quantity)"
              />
            </div>
            <div class="col-subtotal">
              <span class="subtotal">¥{{ (item.price * item.quantity).toFixed(2) }}</span>
            </div>
            <div class="col-action">
              <el-button text type="danger" @click="handleDeleteItem(item.id)">
                删除
              </el-button>
            </div>
          </div>
        </div>

        <div class="cart-footer">
          <div class="footer-left">
            <el-button text type="danger" @click="handleClearSelected">
              删除选中
            </el-button>
            <el-button text @click="handleClearCart">
              清空购物车
            </el-button>
          </div>
          <div class="footer-right">
            <div class="total-info">
              <span>已选 <span class="highlight">{{ cartStore.selectedCount }}</span> 件商品</span>
              <span>合计：</span>
              <span class="total-price">¥{{ cartStore.selectedTotalPrice.toFixed(2) }}</span>
            </div>
            <el-button
              type="danger"
              size="large"
              :disabled="cartStore.selectedItems.length === 0"
              @click="handleCheckout"
            >
              去结算
            </el-button>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useCartStore } from '@/store/cart'

const router = useRouter()
const cartStore = useCartStore()

const loading = ref(false)

const isAllSelected = computed({
  get: () => cartStore.cartList.length > 0 && cartStore.cartList.every(item => item.selected),
  set: (value) => cartStore.toggleAllSelection(value)
})

const isIndeterminate = computed(() => {
  const selectedCount = cartStore.cartList.filter(item => item.selected).length
  return selectedCount > 0 && selectedCount < cartStore.cartList.length
})

const handleSelectAll = (val) => {
  cartStore.toggleAllSelection(val)
}

const handleSelectionChange = () => {
}

const handleQuantityChange = (id, quantity) => {
  cartStore.updateQuantity(id, quantity)
}

const handleDeleteItem = (id) => {
  ElMessageBox.confirm('确定要删除该商品吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    cartStore.removeItem(id)
  }).catch(() => {})
}

const handleClearSelected = () => {
  const selectedIds = cartStore.selectedItems.map(item => item.id)
  if (selectedIds.length === 0) {
    ElMessage.warning('请先选择要删除的商品')
    return
  }
  ElMessageBox.confirm(`确定要删除选中的 ${selectedIds.length} 件商品吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    for (const id of selectedIds) {
      await cartStore.removeItem(id)
    }
  }).catch(() => {})
}

const handleClearCart = () => {
  ElMessageBox.confirm('确定要清空购物车吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    cartStore.clearAll()
  }).catch(() => {})
}

const goToProductDetail = (productId) => {
  router.push(`/products/${productId}`)
}

const handleCheckout = () => {
  if (cartStore.selectedItems.length === 0) {
    ElMessage.warning('请选择要结算的商品')
    return
  }
  router.push('/checkout')
}

onMounted(() => {
  cartStore.fetchCart()
})
</script>

<style scoped>
.cart-container {
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.item-count {
  color: #999;
  font-size: 14px;
}

.cart-table-header {
  display: flex;
  align-items: center;
  padding: 15px 0;
  background: #f5f5f5;
  font-weight: bold;
  text-align: center;
}

.cart-table-header .col-name {
  text-align: left;
}

.cart-table-header > span,
.cart-table-header > label {
  flex: 1;
}

.col-checkbox {
  width: 50px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.col-name {
  flex: 3;
  text-align: left;
}

.col-price,
.col-quantity,
.col-subtotal,
.col-action {
  flex: 1;
  text-align: center;
}

.cart-items {
  border-top: 1px solid #eee;
}

.cart-item {
  display: flex;
  align-items: center;
  padding: 20px 0;
  border-bottom: 1px solid #eee;
  transition: background 0.3s;
}

.cart-item:hover {
  background: #fafafa;
}

.item-selected {
  background: #ecf5ff;
}

.product-image {
  width: 80px;
  height: 80px;
  overflow: hidden;
  border-radius: 4px;
  cursor: pointer;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.product-info {
  margin-left: 15px;
  cursor: pointer;
}

.product-name {
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 5px;
}

.product-desc {
  font-size: 12px;
  color: #999;
}

.price {
  font-size: 16px;
  color: #f56c6c;
  font-weight: bold;
}

.subtotal {
  font-size: 16px;
  color: #f56c6c;
  font-weight: bold;
}

.cart-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
  border-top: 1px solid #eee;
  margin-top: 10px;
}

.footer-left {
  display: flex;
  gap: 15px;
}

.footer-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.total-info {
  display: flex;
  align-items: center;
  gap: 20px;
  font-size: 14px;
}

.highlight {
  color: #f56c6c;
  font-weight: bold;
  font-size: 16px;
}

.total-price {
  font-size: 24px;
  font-weight: bold;
  color: #f56c6c;
}
</style>
