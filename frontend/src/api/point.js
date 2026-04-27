import request from './index'

export function getUserPoints() {
  return request({
    url: '/points',
    method: 'get'
  })
}

export function getPointTransactions(params) {
  return request({
    url: '/points/transactions',
    method: 'get',
    params
  })
}

export function getAllPoints(params) {
  return request({
    url: '/points/admin/all',
    method: 'get',
    params
  })
}
