import request from './index'

export function getBanners() {
  return request({
    url: '/products/banners',
    method: 'get'
  })
}

export function getCategories() {
  return request({
    url: '/products/categories',
    method: 'get'
  })
}

export function getProducts(params) {
  return request({
    url: '/products',
    method: 'get',
    params
  })
}

export function getProductById(id) {
  return request({
    url: `/products/${id}`,
    method: 'get'
  })
}

export function getRecommendProducts() {
  return request({
    url: '/products/recommend',
    method: 'get'
  })
}
