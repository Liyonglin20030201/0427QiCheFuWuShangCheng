import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import {
  getCartList,
  addToCart,
  updateCartItem,
  deleteCartItem,
  clearCart
} from '@/api/cart'

export const useCartStore = defineStore('cart', () => {
  const cartList = ref([])

  const totalCount = computed(() => {
    return cartList.value.reduce((sum, item) => sum + item.quantity, 0)
  })

  const totalPrice = computed(() => {
    return cartList.value.reduce((sum, item) => sum + item.quantity * item.price, 0)
  })

  const selectedItems = computed(() => {
    return cartList.value.filter(item => item.selected)
  })

  const selectedTotalPrice = computed(() => {
    return selectedItems.value.reduce((sum, item) => sum + item.quantity * item.price, 0)
  })

  const selectedCount = computed(() => {
    return selectedItems.value.reduce((sum, item) => sum + item.quantity, 0)
  })

  async function fetchCart() {
    try {
      const res = await getCartList()
      cartList.value = res.data.map(item => ({
        ...item,
        selected: true
      }))
    } catch (error) {
      console.error('获取购物车失败:', error)
    }
  }

  async function addProduct(product, quantity = 1) {
    try {
      const existingItem = cartList.value.find(item => item.product_id === product.id)
      if (existingItem) {
        await updateQuantity(existingItem.id, existingItem.quantity + quantity)
      } else {
        const res = await addToCart({
          product_id: product.id,
          quantity
        })
        cartList.value.push({
          ...res.data,
          selected: true
        })
      }
      ElMessage.success('已添加到购物车')
    } catch (error) {
      ElMessage.error('添加购物车失败')
    }
  }

  async function updateQuantity(id, quantity) {
    if (quantity < 1) {
      await removeItem(id)
      return
    }
    try {
      await updateCartItem(id, { quantity })
      const item = cartList.value.find(item => item.id === id)
      if (item) {
        item.quantity = quantity
      }
    } catch (error) {
      ElMessage.error('更新数量失败')
    }
  }

  async function removeItem(id) {
    try {
      await deleteCartItem(id)
      const index = cartList.value.findIndex(item => item.id === id)
      if (index > -1) {
        cartList.value.splice(index, 1)
      }
      ElMessage.success('已移除商品')
    } catch (error) {
      ElMessage.error('移除商品失败')
    }
  }

  async function clearAll() {
    try {
      await clearCart()
      cartList.value = []
    } catch (error) {
      ElMessage.error('清空购物车失败')
    }
  }

  function toggleSelection(id) {
    const item = cartList.value.find(item => item.id === id)
    if (item) {
      item.selected = !item.selected
    }
  }

  function toggleAllSelection(selected) {
    cartList.value.forEach(item => {
      item.selected = selected
    })
  }

  function getSelectedItems() {
    return selectedItems.value
  }

  return {
    cartList,
    totalCount,
    totalPrice,
    selectedItems,
    selectedTotalPrice,
    selectedCount,
    fetchCart,
    addProduct,
    updateQuantity,
    removeItem,
    clearAll,
    toggleSelection,
    toggleAllSelection,
    getSelectedItems
  }
})
