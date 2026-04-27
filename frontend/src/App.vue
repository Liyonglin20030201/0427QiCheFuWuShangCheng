<template>
  <div id="app">
    <el-container>
      <el-header v-if="$route.path !== '/login' && $route.path !== '/register' && !$route.path.startsWith('/admin')">
        <div class="header-container">
          <div class="logo" @click="$router.push('/')">
            <el-icon><Car /></el-icon>
            <span>汽车服务商城</span>
          </div>
          <div class="search-bar">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索服务商品..."
              clearable
              @keyup.enter="handleSearch"
              style="width: 400px"
            >
              <template #append>
                <el-button @click="handleSearch">
                  <el-icon><Search /></el-icon>
                </el-button>
              </template>
            </el-input>
          </div>
          <div class="nav-right">
            <el-button text @click="$router.push('/appointment')">
              <el-icon><Calendar /></el-icon>
              <span>预约服务</span>
            </el-button>
            <el-button text @click="$router.push('/points')">
              <el-icon><Wallet /></el-icon>
              <span>我的积分</span>
            </el-button>
            <el-button text @click="$router.push('/cart')">
              <el-badge :value="cartCount" class="item">
                <el-icon><ShoppingCart /></el-icon>
              </el-badge>
              <span>购物车</span>
            </el-button>
            <el-button text @click="$router.push('/orders')">
              <el-icon><Document /></el-icon>
              <span>我的订单</span>
            </el-button>
            <template v-if="userInfo">
              <el-dropdown @click>
                <span class="user-name">
                  <el-icon><User /></el-icon>
                  {{ userInfo.username }}
                </span>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="$router.push('/profile')">个人中心</el-dropdown-item>
                    <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </template>
            <template v-else>
              <el-button type="primary" @click="$router.push('/login')">登录</el-button>
              <el-button @click="$router.push('/register')">注册</el-button>
            </template>
          </div>
        </div>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
      <el-footer v-if="$route.path !== '/login' && $route.path !== '/register' && !$route.path.startsWith('/admin')">
        <div class="footer-container">
          <p>© 2024 汽车服务商城 - 您的爱车管家</p>
          <p>服务热线：400-888-8888</p>
        </div>
      </el-footer>
    </el-container>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { useCartStore } from '@/store/cart'

const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()

const searchKeyword = ref('')

const userInfo = computed(() => userStore.userInfo)
const cartCount = computed(() => cartStore.totalCount)

const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push(`/products?keyword=${encodeURIComponent(searchKeyword.value)}`)
  }
}

const handleLogout = () => {
  userStore.logout()
  router.push('/login')
}

onMounted(() => {
  userStore.checkLogin()
  cartStore.fetchCart()
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

#app {
  min-height: 100vh;
}

.el-container {
  min-height: 100vh;
}

.el-header {
  background-color: #fff;
  border-bottom: 1px solid #eee;
  height: 70px;
  line-height: 70px;
  padding: 0;
}

.header-container {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 100%;
}

.logo {
  display: flex;
  align-items: center;
  font-size: 20px;
  font-weight: bold;
  color: #409eff;
  cursor: pointer;
}

.logo .el-icon {
  font-size: 28px;
  margin-right: 8px;
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 15px;
}

.user-name {
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 5px;
}

.el-footer {
  background-color: #333;
  color: #fff;
  height: 80px;
  line-height: 80px;
  text-align: center;
}

.footer-container {
  max-width: 1200px;
  margin: 0 auto;
}

.el-main {
  background-color: #f5f5f5;
  padding: 20px;
}
</style>
