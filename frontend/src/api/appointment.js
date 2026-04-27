import request from './index'

export function getTechnicians(params) {
  return request({
    url: '/appointments/technicians',
    method: 'get',
    params
  })
}

export function getTechnicianById(id) {
  return request({
    url: `/appointments/technicians/${id}`,
    method: 'get'
  })
}

export function createTechnician(data) {
  return request({
    url: '/appointments/admin/technicians',
    method: 'post',
    data
  })
}

export function updateTechnician(id, data) {
  return request({
    url: `/appointments/admin/technicians/${id}`,
    method: 'put',
    data
  })
}

export function deleteTechnician(id) {
  return request({
    url: `/appointments/admin/technicians/${id}`,
    method: 'delete'
  })
}

export function getAppointmentItems(params) {
  return request({
    url: '/appointments/items',
    method: 'get',
    params
  })
}

export function getAppointmentItemById(id) {
  return request({
    url: `/appointments/items/${id}`,
    method: 'get'
  })
}

export function createAppointmentItem(data) {
  return request({
    url: '/appointments/admin/items',
    method: 'post',
    data
  })
}

export function updateAppointmentItem(id, data) {
  return request({
    url: `/appointments/admin/items/${id}`,
    method: 'put',
    data
  })
}

export function deleteAppointmentItem(id) {
  return request({
    url: `/appointments/admin/items/${id}`,
    method: 'delete'
  })
}

export function getAvailableTimeSlots(params) {
  return request({
    url: '/appointments/time-slots',
    method: 'get',
    params
  })
}

export function createAppointment(data) {
  return request({
    url: '/appointments',
    method: 'post',
    data
  })
}

export function getAppointmentList(params) {
  return request({
    url: '/appointments',
    method: 'get',
    params
  })
}

export function getAppointmentById(id) {
  return request({
    url: `/appointments/${id}`,
    method: 'get'
  })
}

export function cancelAppointment(id) {
  return request({
    url: `/appointments/${id}/cancel`,
    method: 'post'
  })
}

export function getAllAppointments(params) {
  return request({
    url: '/appointments/admin/all',
    method: 'get',
    params
  })
}

export function updateAppointmentStatus(id, data) {
  return request({
    url: `/appointments/admin/${id}/status`,
    method: 'put',
    data
  })
}
