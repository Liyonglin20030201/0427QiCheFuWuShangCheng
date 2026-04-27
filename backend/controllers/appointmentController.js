const db = require('../config/database')

const generateAppointmentNo = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hour = String(now.getHours()).padStart(2, '0')
  const minute = String(now.getMinutes()).padStart(2, '0')
  const second = String(now.getSeconds()).padStart(2, '0')
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0')
  return `APT${year}${month}${day}${hour}${minute}${second}${random}`
}

const getTechnicians = async (req, res) => {
  try {
    const { specialty, page = 1, page_size = 20 } = req.query

    let sql = 'SELECT * FROM technicians WHERE status = 1'
    const params = []

    if (specialty) {
      sql += ' AND specialty LIKE ?'
      params.push(`%${specialty}%`)
    }

    sql += ' ORDER BY sort_order ASC, rating DESC, order_count DESC'

    const [countResult] = await db.execute(
      sql.replace('SELECT *', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    const offset = (page - 1) * page_size
    sql += ' LIMIT ? OFFSET ?'
    params.push(parseInt(page_size), offset)

    const [technicians] = await db.execute(sql, params)

    res.json({
      success: true,
      data: {
        list: technicians,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get technicians error:', error)
    res.status(500).json({
      success: false,
      message: '获取技师列表失败'
    })
  }
}

const getTechnicianById = async (req, res) => {
  try {
    const { id } = req.params

    const [technicians] = await db.execute(
      'SELECT * FROM technicians WHERE id = ?',
      [id]
    )

    if (technicians.length === 0) {
      return res.status(404).json({
        success: false,
        message: '技师不存在'
      })
    }

    res.json({
      success: true,
      data: technicians[0]
    })
  } catch (error) {
    console.error('Get technician by id error:', error)
    res.status(500).json({
      success: false,
      message: '获取技师信息失败'
    })
  }
}

const getAppointmentItems = async (req, res) => {
  try {
    const { category, page = 1, page_size = 20 } = req.query

    let sql = 'SELECT * FROM appointment_items WHERE status = 1'
    const params = []

    if (category) {
      sql += ' AND category = ?'
      params.push(category)
    }

    sql += ' ORDER BY sort_order ASC, id DESC'

    const [countResult] = await db.execute(
      sql.replace('SELECT *', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    const offset = (page - 1) * page_size
    sql += ' LIMIT ? OFFSET ?'
    params.push(parseInt(page_size), offset)

    const [items] = await db.execute(sql, params)

    res.json({
      success: true,
      data: {
        list: items,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get appointment items error:', error)
    res.status(500).json({
      success: false,
      message: '获取服务项目列表失败'
    })
  }
}

const getAppointmentItemById = async (req, res) => {
  try {
    const { id } = req.params

    const [items] = await db.execute(
      'SELECT * FROM appointment_items WHERE id = ?',
      [id]
    )

    if (items.length === 0) {
      return res.status(404).json({
        success: false,
        message: '服务项目不存在'
      })
    }

    res.json({
      success: true,
      data: items[0]
    })
  } catch (error) {
    console.error('Get appointment item by id error:', error)
    res.status(500).json({
      success: false,
      message: '获取服务项目信息失败'
    })
  }
}

const getAvailableTimeSlots = async (req, res) => {
  try {
    const { date, technician_id } = req.query

    if (!date) {
      return res.status(400).json({
        success: false,
        message: '请选择日期'
      })
    }

    const timeSlots = [
      '09:00-10:00',
      '10:00-11:00',
      '11:00-12:00',
      '14:00-15:00',
      '15:00-16:00',
      '16:00-17:00',
      '17:00-18:00',
      '18:00-19:00'
    ]

    const maxOrdersPerSlot = 3

    let bookedSlots = {}

    if (technician_id) {
      const [appointments] = await db.execute(
        `SELECT service_time, COUNT(*) as count 
         FROM appointments 
         WHERE service_date = ? AND technician_id = ? AND status IN (1, 2, 3)
         GROUP BY service_time`,
        [date, technician_id]
      )

      appointments.forEach(apt => {
        bookedSlots[apt.service_time] = apt.count
      })
    } else {
      const [appointments] = await db.execute(
        `SELECT service_time, COUNT(*) as count 
         FROM appointments 
         WHERE service_date = ? AND status IN (1, 2, 3)
         GROUP BY service_time`,
        [date]
      )

      appointments.forEach(apt => {
        bookedSlots[apt.service_time] = apt.count
      })
    }

    const result = timeSlots.map(slot => {
      const bookedCount = bookedSlots[slot] || 0
      const available = bookedCount < maxOrdersPerSlot
      const remaining = maxOrdersPerSlot - bookedCount

      return {
        time_slot: slot,
        available,
        booked_count: bookedCount,
        max_count: maxOrdersPerSlot,
        remaining
      }
    })

    res.json({
      success: true,
      data: result
    })
  } catch (error) {
    console.error('Get available time slots error:', error)
    res.status(500).json({
      success: false,
      message: '获取可用时段失败'
    })
  }
}

const createAppointment = async (req, res) => {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const { service_date, service_time, technician_id, items, remark } = req.body
    const userId = req.user.id

    if (!items || items.length === 0) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '请选择服务项目'
      })
    }

    if (!service_date || !service_time) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '请选择服务日期和时段'
      })
    }

    const itemIds = items.map(item => item.item_id)
    const [serviceItems] = await connection.execute(
      `SELECT * FROM appointment_items WHERE id IN (${itemIds.map(() => '?').join(',')}) AND status = 1`,
      itemIds
    )

    if (serviceItems.length !== items.length) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '部分服务项目已下架'
      })
    }

    const itemMap = new Map(serviceItems.map(item => [item.id, item]))

    let totalAmount = 0
    const selectedItems = []

    for (const item of items) {
      const serviceItem = itemMap.get(item.item_id)
      if (serviceItem) {
        const quantity = item.quantity || 1
        const itemTotal = serviceItem.price * quantity
        totalAmount += itemTotal
        selectedItems.push({
          ...serviceItem,
          quantity,
          itemTotal
        })
      }
    }

    const maxOrdersPerSlot = 3
    let bookedCount = 0

    if (technician_id) {
      const [countResult] = await connection.execute(
        `SELECT COUNT(*) as count 
         FROM appointments 
         WHERE service_date = ? AND service_time = ? AND technician_id = ? AND status IN (1, 2, 3)
         FOR UPDATE`,
        [service_date, service_time, technician_id]
      )
      bookedCount = countResult[0].count
    } else {
      const [countResult] = await connection.execute(
        `SELECT COUNT(*) as count 
         FROM appointments 
         WHERE service_date = ? AND service_time = ? AND status IN (1, 2, 3)
         FOR UPDATE`,
        [service_date, service_time]
      )
      bookedCount = countResult[0].count
    }

    if (bookedCount >= maxOrdersPerSlot) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: `该时段名额已满（当前已有${bookedCount}个预约，每个时段最多${maxOrdersPerSlot}个预约），请选择其他时段`
      })
    }

    const appointmentNo = generateAppointmentNo()

    const [appointmentResult] = await connection.execute(
      `INSERT INTO appointments (
        appointment_no, user_id, technician_id, service_date, service_time,
        total_amount, discount_amount, pay_amount, status, remark
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        appointmentNo, userId, technician_id || null, service_date, service_time,
        totalAmount, 0, totalAmount, 1, remark || ''
      ]
    )

    const appointmentId = appointmentResult.insertId

    for (const item of selectedItems) {
      await connection.execute(
        `INSERT INTO appointment_items_link (
          appointment_id, item_id, item_name, price, quantity, total_price
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [appointmentId, item.id, item.name, item.price, item.quantity, item.itemTotal]
      )
    }

    await connection.commit()

    res.status(201).json({
      success: true,
      message: '预约成功',
      data: {
        id: appointmentId,
        appointment_no: appointmentNo
      }
    })
  } catch (error) {
    await connection.rollback()
    console.error('Create appointment error:', error)
    res.status(500).json({
      success: false,
      message: '创建预约失败'
    })
  } finally {
    connection.release()
  }
}

const getAppointmentList = async (req, res) => {
  try {
    const { status, page = 1, page_size = 10 } = req.query
    const userId = req.user.id

    let sql = `SELECT a.*, t.name as technician_name, t.avatar as technician_avatar
               FROM appointments a 
               LEFT JOIN technicians t ON a.technician_id = t.id 
               WHERE a.user_id = ?`
    const params = [userId]

    if (status) {
      sql += ' AND a.status = ?'
      params.push(status)
    }

    const [countResult] = await db.execute(
      sql.replace('SELECT a.*, t.name as technician_name, t.avatar as technician_avatar', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    const offset = (page - 1) * page_size
    sql += ' ORDER BY a.created_at DESC LIMIT ? OFFSET ?'
    params.push(parseInt(page_size), offset)

    const [appointments] = await db.execute(sql, params)

    const appointmentIds = appointments.map(a => a.id)
    let appointmentItems = []
    if (appointmentIds.length > 0) {
      [appointmentItems] = await db.execute(
        `SELECT * FROM appointment_items_link WHERE appointment_id IN (${appointmentIds.map(() => '?').join(',')})`,
        appointmentIds
      )
    }

    const itemMap = new Map()
    appointmentItems.forEach(item => {
      if (!itemMap.has(item.appointment_id)) {
        itemMap.set(item.appointment_id, [])
      }
      itemMap.get(item.appointment_id).push(item)
    })

    const appointmentsWithItems = appointments.map(apt => ({
      ...apt,
      items: itemMap.get(apt.id) || []
    }))

    res.json({
      success: true,
      data: {
        list: appointmentsWithItems,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get appointment list error:', error)
    res.status(500).json({
      success: false,
      message: '获取预约列表失败'
    })
  }
}

const getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const [appointments] = await db.execute(
      `SELECT a.*, t.name as technician_name, t.avatar as technician_avatar, t.specialty as technician_specialty
       FROM appointments a 
       LEFT JOIN technicians t ON a.technician_id = t.id 
       WHERE a.id = ? AND a.user_id = ?`,
      [id, userId]
    )

    if (appointments.length === 0) {
      return res.status(404).json({
        success: false,
        message: '预约不存在'
      })
    }

    const [items] = await db.execute(
      'SELECT * FROM appointment_items_link WHERE appointment_id = ?',
      [id]
    )

    const appointment = {
      ...appointments[0],
      items
    }

    res.json({
      success: true,
      data: appointment
    })
  } catch (error) {
    console.error('Get appointment by id error:', error)
    res.status(500).json({
      success: false,
      message: '获取预约详情失败'
    })
  }
}

const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const [appointments] = await db.execute(
      'SELECT * FROM appointments WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (appointments.length === 0) {
      return res.status(404).json({
        success: false,
        message: '预约不存在'
      })
    }

    if (appointments[0].status !== 1 && appointments[0].status !== 2) {
      return res.status(400).json({
        success: false,
        message: '只有待确认或已确认的预约可以取消'
      })
    }

    await db.execute(
      'UPDATE appointments SET status = 5, cancelled_at = NOW() WHERE id = ?',
      [id]
    )

    res.json({
      success: true,
      message: '预约已取消'
    })
  } catch (error) {
    console.error('Cancel appointment error:', error)
    res.status(500).json({
      success: false,
      message: '取消预约失败'
    })
  }
}

const getAllAppointments = async (req, res) => {
  try {
    const { status, user_id, page = 1, page_size = 10 } = req.query

    let sql = `SELECT a.*, u.username, u.phone as user_phone, 
               t.name as technician_name, t.avatar as technician_avatar
               FROM appointments a 
               LEFT JOIN users u ON a.user_id = u.id 
               LEFT JOIN technicians t ON a.technician_id = t.id 
               WHERE 1=1`
    const params = []

    if (status) {
      sql += ' AND a.status = ?'
      params.push(status)
    }
    if (user_id) {
      sql += ' AND a.user_id = ?'
      params.push(user_id)
    }

    const [countResult] = await db.execute(
      sql.replace('SELECT a.*, u.username, u.phone as user_phone, t.name as technician_name, t.avatar as technician_avatar', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    const offset = (page - 1) * page_size
    sql += ' ORDER BY a.created_at DESC LIMIT ? OFFSET ?'
    params.push(parseInt(page_size), offset)

    const [appointments] = await db.execute(sql, params)

    const appointmentIds = appointments.map(a => a.id)
    let appointmentItems = []
    if (appointmentIds.length > 0) {
      [appointmentItems] = await db.execute(
        `SELECT * FROM appointment_items_link WHERE appointment_id IN (${appointmentIds.map(() => '?').join(',')})`,
        appointmentIds
      )
    }

    const itemMap = new Map()
    appointmentItems.forEach(item => {
      if (!itemMap.has(item.appointment_id)) {
        itemMap.set(item.appointment_id, [])
      }
      itemMap.get(item.appointment_id).push(item)
    })

    const appointmentsWithItems = appointments.map(apt => ({
      ...apt,
      items: itemMap.get(apt.id) || []
    }))

    res.json({
      success: true,
      data: {
        list: appointmentsWithItems,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get all appointments error:', error)
    res.status(500).json({
      success: false,
      message: '获取预约列表失败'
    })
  }
}

const updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const [appointments] = await db.execute(
      'SELECT * FROM appointments WHERE id = ?',
      [id]
    )

    if (appointments.length === 0) {
      return res.status(404).json({
        success: false,
        message: '预约不存在'
      })
    }

    const validTransitions = {
      1: [2, 5],
      2: [3, 5],
      3: [4],
      4: [],
      5: []
    }

    const currentStatus = appointments[0].status
    if (!validTransitions[currentStatus]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态转换'
      })
    }

    const updateFields = ['status = ?']
    const updateValues = [status]

    if (status === 4) {
      updateFields.push('completed_at = NOW()')
    }
    if (status === 5) {
      updateFields.push('cancelled_at = NOW()')
    }

    updateValues.push(id)

    await db.execute(
      `UPDATE appointments SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    res.json({
      success: true,
      message: '状态更新成功'
    })
  } catch (error) {
    console.error('Update appointment status error:', error)
    res.status(500).json({
      success: false,
      message: '更新预约状态失败'
    })
  }
}

const createTechnician = async (req, res) => {
  try {
    const { name, phone, avatar, specialty, description, sort_order } = req.body

    if (!name) {
      return res.status(400).json({
        success: false,
        message: '请输入技师姓名'
      })
    }

    const [result] = await db.execute(
      `INSERT INTO technicians (name, phone, avatar, specialty, description, sort_order, status) 
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [
        name, phone || null, avatar || null,
        specialty || null, description || null, sort_order || 0
      ]
    )

    res.status(201).json({
      success: true,
      message: '添加成功',
      data: {
        id: result.insertId
      }
    })
  } catch (error) {
    console.error('Create technician error:', error)
    res.status(500).json({
      success: false,
      message: '添加技师失败'
    })
  }
}

const updateTechnician = async (req, res) => {
  try {
    const { id } = req.params
    const { name, phone, avatar, specialty, description, sort_order, status } = req.body

    const updateFields = []
    const updateValues = []

    if (name !== undefined) {
      updateFields.push('name = ?')
      updateValues.push(name)
    }
    if (phone !== undefined) {
      updateFields.push('phone = ?')
      updateValues.push(phone)
    }
    if (avatar !== undefined) {
      updateFields.push('avatar = ?')
      updateValues.push(avatar)
    }
    if (specialty !== undefined) {
      updateFields.push('specialty = ?')
      updateValues.push(specialty)
    }
    if (description !== undefined) {
      updateFields.push('description = ?')
      updateValues.push(description)
    }
    if (sort_order !== undefined) {
      updateFields.push('sort_order = ?')
      updateValues.push(sort_order)
    }
    if (status !== undefined) {
      updateFields.push('status = ?')
      updateValues.push(status)
    }

    if (updateFields.length === 0) {
      return res.json({
        success: true,
        message: '没有需要更新的内容'
      })
    }

    updateValues.push(id)

    const [result] = await db.execute(
      `UPDATE technicians SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '技师不存在'
      })
    }

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update technician error:', error)
    res.status(500).json({
      success: false,
      message: '更新技师失败'
    })
  }
}

const deleteTechnician = async (req, res) => {
  try {
    const { id } = req.params

    const [activeAppointments] = await db.execute(
      'SELECT COUNT(*) as count FROM appointments WHERE technician_id = ? AND status IN (1, 2, 3)',
      [id]
    )

    if (activeAppointments[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: '该技师有待处理的预约，无法删除'
      })
    }

    const [result] = await db.execute(
      'DELETE FROM technicians WHERE id = ?',
      [id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '技师不存在'
      })
    }

    res.json({
      success: true,
      message: '删除成功'
    })
  } catch (error) {
    console.error('Delete technician error:', error)
    res.status(500).json({
      success: false,
      message: '删除技师失败'
    })
  }
}

const createAppointmentItem = async (req, res) => {
  try {
    const { name, category, description, price, original_price, duration, image_url, sort_order } = req.body

    if (!name || !price) {
      return res.status(400).json({
        success: false,
        message: '请输入服务项目名称和价格'
      })
    }

    const [result] = await db.execute(
      `INSERT INTO appointment_items (name, category, description, price, original_price, duration, image_url, sort_order, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        name, category || null, description || null,
        price, original_price || null, duration || 60,
        image_url || null, sort_order || 0
      ]
    )

    res.status(201).json({
      success: true,
      message: '添加成功',
      data: {
        id: result.insertId
      }
    })
  } catch (error) {
    console.error('Create appointment item error:', error)
    res.status(500).json({
      success: false,
      message: '添加服务项目失败'
    })
  }
}

const updateAppointmentItem = async (req, res) => {
  try {
    const { id } = req.params
    const { name, category, description, price, original_price, duration, image_url, sort_order, status } = req.body

    const updateFields = []
    const updateValues = []

    if (name !== undefined) {
      updateFields.push('name = ?')
      updateValues.push(name)
    }
    if (category !== undefined) {
      updateFields.push('category = ?')
      updateValues.push(category)
    }
    if (description !== undefined) {
      updateFields.push('description = ?')
      updateValues.push(description)
    }
    if (price !== undefined) {
      updateFields.push('price = ?')
      updateValues.push(price)
    }
    if (original_price !== undefined) {
      updateFields.push('original_price = ?')
      updateValues.push(original_price)
    }
    if (duration !== undefined) {
      updateFields.push('duration = ?')
      updateValues.push(duration)
    }
    if (image_url !== undefined) {
      updateFields.push('image_url = ?')
      updateValues.push(image_url)
    }
    if (sort_order !== undefined) {
      updateFields.push('sort_order = ?')
      updateValues.push(sort_order)
    }
    if (status !== undefined) {
      updateFields.push('status = ?')
      updateValues.push(status)
    }

    if (updateFields.length === 0) {
      return res.json({
        success: true,
        message: '没有需要更新的内容'
      })
    }

    updateValues.push(id)

    const [result] = await db.execute(
      `UPDATE appointment_items SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '服务项目不存在'
      })
    }

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update appointment item error:', error)
    res.status(500).json({
      success: false,
      message: '更新服务项目失败'
    })
  }
}

const deleteAppointmentItem = async (req, res) => {
  try {
    const { id } = req.params

    const [result] = await db.execute(
      'DELETE FROM appointment_items WHERE id = ?',
      [id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '服务项目不存在'
      })
    }

    res.json({
      success: true,
      message: '删除成功'
    })
  } catch (error) {
    console.error('Delete appointment item error:', error)
    res.status(500).json({
      success: false,
      message: '删除服务项目失败'
    })
  }
}

module.exports = {
  getTechnicians,
  getTechnicianById,
  createTechnician,
  updateTechnician,
  deleteTechnician,
  getAppointmentItems,
  getAppointmentItemById,
  createAppointmentItem,
  updateAppointmentItem,
  deleteAppointmentItem,
  getAvailableTimeSlots,
  createAppointment,
  getAppointmentList,
  getAppointmentById,
  cancelAppointment,
  getAllAppointments,
  updateAppointmentStatus
}
