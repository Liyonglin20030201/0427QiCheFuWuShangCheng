import request from './index'

export function getDashboardStats() {
  return request({
    url: '/admin/dashboard',
    method: 'get'
  })
}

export function getAllProducts(params) {
  return request({
    url: '/admin/products',
    method: 'get',
    params
  })
}

export function createProduct(data) {
  return request({
    url: '/admin/products',
    method: 'post',
    data
  })
}

export function updateProduct(id, data) {
  return request({
    url: `/admin/products/${id}`,
    method: 'put',
    data
  })
}

export function deleteProduct(id) {
  return request({
    url: `/admin/products/${id}`,
    method: 'delete'
  })
}

export function updateProductStatus(id, status) {
  return request({
    url: `/admin/products/${id}/status`,
    method: 'put',
    data: { status }
  })
}

export function getAllOrders(params) {
  return request({
    url: '/admin/orders',
    method: 'get',
    params
  })
}

export function updateOrder(id, data) {
  return request({
    url: `/admin/orders/${id}`,
    method: 'put',
    data
  })
}

export function getAllUsers(params) {
  return request({
    url: '/admin/users',
    method: 'get',
    params
  })
}

export function updateUser(id, data) {
  return request({
    url: `/admin/users/${id}`,
    method: 'put',
    data
  })
}

export function deleteUser(id) {
  return request({
    url: `/admin/users/${id}`,
    method: 'delete'
  })
}

export function getAllBanners(params) {
  return request({
    url: '/admin/banners',
    method: 'get',
    params
  })
}

export function createBanner(data) {
  return request({
    url: '/admin/banners',
    method: 'post',
    data
  })
}

export function updateBanner(id, data) {
  return request({
    url: `/admin/banners/${id}`,
    method: 'put',
    data
  })
}

export function deleteBanner(id) {
  return request({
    url: `/admin/banners/${id}`,
    method: 'delete'
  })
}

export function updateBannerStatus(id, status) {
  return request({
    url: `/admin/banners/${id}/status`,
    method: 'put',
    data: { status }
  })
}

export function checkTimeSlotAvailability(serviceTime) {
  return request({
    url: '/orders/check-time-slot',
    method: 'get',
    params: { service_time: serviceTime }
  })
}
