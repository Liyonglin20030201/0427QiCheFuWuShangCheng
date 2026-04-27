import request from './index'

export function claimCoupon(data) {
  return request({
    url: '/coupons/claim',
    method: 'post',
    data
  })
}

export function getUserCoupons(params) {
  return request({
    url: '/coupons/my',
    method: 'get',
    params
  })
}

export function getAvailableCoupons(params) {
  return request({
    url: '/coupons/available',
    method: 'get',
    params
  })
}

export function getAllCoupons(params) {
  return request({
    url: '/coupons/admin/all',
    method: 'get',
    params
  })
}

export function createCoupon(data) {
  return request({
    url: '/coupons/admin',
    method: 'post',
    data
  })
}

export function updateCoupon(id, data) {
  return request({
    url: `/coupons/admin/${id}`,
    method: 'put',
    data
  })
}

export function deleteCoupon(id) {
  return request({
    url: `/coupons/admin/${id}`,
    method: 'delete'
  })
}
