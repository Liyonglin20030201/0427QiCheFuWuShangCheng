import request from './index'

export function getCartList() {
  return request({
    url: '/cart',
    method: 'get'
  })
}

export function addToCart(data) {
  return request({
    url: '/cart',
    method: 'post',
    data
  })
}

export function updateCartItem(id, data) {
  return request({
    url: `/cart/${id}`,
    method: 'put',
    data
  })
}

export function deleteCartItem(id) {
  return request({
    url: `/cart/${id}`,
    method: 'delete'
  })
}

export function clearCart() {
  return request({
    url: '/cart',
    method: 'delete'
  })
}
