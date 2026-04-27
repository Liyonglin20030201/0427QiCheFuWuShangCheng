import request from './index'

export function createOrder(data) {
  return request({
    url: '/orders',
    method: 'post',
    data
  })
}

export function getOrderList(params) {
  return request({
    url: '/orders',
    method: 'get',
    params
  })
}

export function getOrderById(id) {
  return request({
    url: `/orders/${id}`,
    method: 'get'
  })
}

export function updateOrderStatus(id, data) {
  return request({
    url: `/orders/${id}/status`,
    method: 'put',
    data
  })
}

export function cancelOrder(id) {
  return request({
    url: `/orders/${id}/cancel`,
    method: 'post'
  })
}

export function getOrderPhotos(id) {
  return request({
    url: `/orders/${id}/photos`,
    method: 'get'
  })
}

export function uploadOrderPhoto(id, data) {
  return request({
    url: `/orders/${id}/photos`,
    method: 'post',
    data
  })
}
