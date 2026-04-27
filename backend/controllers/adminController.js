const db = require('../config/database')

const getDashboardStats = async (req, res) => {
  try {
    const [productStats] = await db.execute(
      'SELECT COUNT(*) as total FROM products'
    )
    const [orderStats] = await db.execute(
      'SELECT COUNT(*) as total, SUM(pay_amount) as revenue FROM orders WHERE status IN (2, 3, 4)'
    )
    const [userStats] = await db.execute(
      'SELECT COUNT(*) as total FROM users WHERE is_admin = 0'
    )
    const [statusStats] = await db.execute(
      'SELECT status, COUNT(*) as count FROM orders GROUP BY status'
    )

    const statusMap = {
      1: 'pendingOrders',
      2: 'paidOrders',
      3: 'servingOrders',
      4: 'completedOrders',
      5: 'cancelledOrders'
    }

    const stats = {
      totalProducts: productStats[0].total,
      totalOrders: orderStats[0].total,
      totalUsers: userStats[0].total,
      totalRevenue: orderStats[0].revenue || 0
    }

    statusStats.forEach(item => {
      const key = statusMap[item.status]
      if (key) {
        stats[key] = item.count
      }
    })

    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('Get dashboard stats error:', error)
    res.status(500).json({
      success: false,
      message: '获取统计数据失败'
    })
  }
}

const getAllProducts = async (req, res) => {
  try {
    const { category_id, keyword, status, sort_by, page = 1, page_size = 10 } = req.query

    let sql = 'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE 1=1'
    const params = []

    if (category_id) {
      sql += ' AND p.category_id = ?'
      params.push(category_id)
    }

    if (keyword) {
      sql += ' AND (p.name LIKE ? OR p.description LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    if (status !== undefined) {
      sql += ' AND p.status = ?'
      params.push(status)
    }

    const [countResult] = await db.execute(
      sql.replace('SELECT p.*, c.name as category_name', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    if (sort_by === 'sales_desc') {
      sql += ' ORDER BY p.sales_count DESC'
    } else {
      sql += ' ORDER BY p.created_at DESC'
    }

    const offset = (page - 1) * page_size
    sql += ' LIMIT ? OFFSET ?'
    params.push(parseInt(page_size), offset)

    const [products] = await db.execute(sql, params)

    res.json({
      success: true,
      data: {
        list: products,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get all products error:', error)
    res.status(500).json({
      success: false,
      message: '获取商品列表失败'
    })
  }
}

const createProduct = async (req, res) => {
  try {
    const {
      name, category_id, price, original_price, stock_quantity,
      image_url, description, detail_content, status, sort_order, is_recommend
    } = req.body

    if (!name || !category_id || !price || !image_url) {
      return res.status(400).json({
        success: false,
        message: '请填写必填字段'
      })
    }

    const [result] = await db.execute(
      `INSERT INTO products (
        name, category_id, price, original_price, stock_quantity,
        image_url, description, detail_content, status, sort_order, is_recommend
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name, category_id, price, original_price || null, stock_quantity || 999,
        image_url, description || '', detail_content || '', status !== undefined ? status : 1,
        sort_order || 0, is_recommend || 0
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
    console.error('Create product error:', error)
    res.status(500).json({
      success: false,
      message: '添加商品失败'
    })
  }
}

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params
    const {
      name, category_id, price, original_price, stock_quantity,
      image_url, description, detail_content, status, sort_order, is_recommend
    } = req.body

    const updateFields = []
    const updateValues = []

    if (name !== undefined) {
      updateFields.push('name = ?')
      updateValues.push(name)
    }
    if (category_id !== undefined) {
      updateFields.push('category_id = ?')
      updateValues.push(category_id)
    }
    if (price !== undefined) {
      updateFields.push('price = ?')
      updateValues.push(price)
    }
    if (original_price !== undefined) {
      updateFields.push('original_price = ?')
      updateValues.push(original_price)
    }
    if (stock_quantity !== undefined) {
      updateFields.push('stock_quantity = ?')
      updateValues.push(stock_quantity)
    }
    if (image_url !== undefined) {
      updateFields.push('image_url = ?')
      updateValues.push(image_url)
    }
    if (description !== undefined) {
      updateFields.push('description = ?')
      updateValues.push(description)
    }
    if (detail_content !== undefined) {
      updateFields.push('detail_content = ?')
      updateValues.push(detail_content)
    }
    if (status !== undefined) {
      updateFields.push('status = ?')
      updateValues.push(status)
    }
    if (sort_order !== undefined) {
      updateFields.push('sort_order = ?')
      updateValues.push(sort_order)
    }
    if (is_recommend !== undefined) {
      updateFields.push('is_recommend = ?')
      updateValues.push(is_recommend)
    }

    if (updateFields.length === 0) {
      return res.json({
        success: true,
        message: '没有需要更新的内容'
      })
    }

    updateValues.push(id)

    const [result] = await db.execute(
      `UPDATE products SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '商品不存在'
      })
    }

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update product error:', error)
    res.status(500).json({
      success: false,
      message: '更新商品失败'
    })
  }
}

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params

    const [result] = await db.execute(
      'DELETE FROM products WHERE id = ?',
      [id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '商品不存在'
      })
    }

    res.json({
      success: true,
      message: '删除成功'
    })
  } catch (error) {
    console.error('Delete product error:', error)
    res.status(500).json({
      success: false,
      message: '删除商品失败'
    })
  }
}

const updateProductStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const [result] = await db.execute(
      'UPDATE products SET status = ? WHERE id = ?',
      [status, id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '商品不存在'
      })
    }

    res.json({
      success: true,
      message: '状态更新成功'
    })
  } catch (error) {
    console.error('Update product status error:', error)
    res.status(500).json({
      success: false,
      message: '更新商品状态失败'
    })
  }
}

const getAllOrders = async (req, res) => {
  try {
    const { keyword, status, page = 1, page_size = 10 } = req.query

    let sql = `SELECT o.*, u.username, u.phone as user_phone 
               FROM orders o 
               LEFT JOIN users u ON o.user_id = u.id 
               WHERE 1=1`
    const params = []

    if (keyword) {
      sql += ' AND (o.order_no LIKE ? OR u.username LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    if (status !== undefined && status !== null) {
      sql += ' AND o.status = ?'
      params.push(status)
    }

    const [countResult] = await db.execute(
      sql.replace('SELECT o.*, u.username, u.phone as user_phone', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    sql += ' ORDER BY o.created_at DESC'

    const offset = (page - 1) * page_size
    sql += ' LIMIT ? OFFSET ?'
    params.push(parseInt(page_size), offset)

    const [orders] = await db.execute(sql, params)

    const orderIds = orders.map(o => o.id)
    let orderItems = []
    if (orderIds.length > 0) {
      [orderItems] = await db.execute(
        `SELECT * FROM order_items WHERE order_id IN (${orderIds.map(() => '?').join(',')})`,
        orderIds
      )
    }

    const itemMap = new Map()
    orderItems.forEach(item => {
      if (!itemMap.has(item.order_id)) {
        itemMap.set(item.order_id, [])
      }
      itemMap.get(item.order_id).push(item)
    })

    const ordersWithItems = orders.map(order => ({
      ...order,
      items: itemMap.get(order.id) || []
    }))

    res.json({
      success: true,
      data: {
        list: ordersWithItems,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get all orders error:', error)
    res.status(500).json({
      success: false,
      message: '获取订单列表失败'
    })
  }
}

const updateOrder = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const [result] = await db.execute(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '订单不存在'
      })
    }

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update order error:', error)
    res.status(500).json({
      success: false,
      message: '更新订单失败'
    })
  }
}

const getAllUsers = async (req, res) => {
  try {
    const { keyword, status, page = 1, page_size = 10 } = req.query

    let sql = 'SELECT id, username, nickname, phone, email, is_admin, status, avatar, created_at FROM users WHERE 1=1'
    const params = []

    if (keyword) {
      sql += ' AND (username LIKE ? OR phone LIKE ? OR email LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
    }

    if (status !== undefined && status !== null) {
      sql += ' AND status = ?'
      params.push(status)
    }

    const [countResult] = await db.execute(
      sql.replace('SELECT id, username, nickname, phone, email, is_admin, status, avatar, created_at', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    sql += ' ORDER BY created_at DESC'

    const offset = (page - 1) * page_size
    sql += ' LIMIT ? OFFSET ?'
    params.push(parseInt(page_size), offset)

    const [users] = await db.execute(sql, params)

    res.json({
      success: true,
      data: {
        list: users,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get all users error:', error)
    res.status(500).json({
      success: false,
      message: '获取用户列表失败'
    })
  }
}

const updateUser = async (req, res) => {
  try {
    const { id } = req.params
    const { nickname, phone, email, is_admin, status, avatar } = req.body

    const updateFields = []
    const updateValues = []

    if (nickname !== undefined) {
      updateFields.push('nickname = ?')
      updateValues.push(nickname)
    }
    if (phone !== undefined) {
      updateFields.push('phone = ?')
      updateValues.push(phone)
    }
    if (email !== undefined) {
      updateFields.push('email = ?')
      updateValues.push(email)
    }
    if (is_admin !== undefined) {
      updateFields.push('is_admin = ?')
      updateValues.push(is_admin)
    }
    if (status !== undefined) {
      updateFields.push('status = ?')
      updateValues.push(status)
    }
    if (avatar !== undefined) {
      updateFields.push('avatar = ?')
      updateValues.push(avatar)
    }

    if (updateFields.length === 0) {
      return res.json({
        success: true,
        message: '没有需要更新的内容'
      })
    }

    updateValues.push(id)

    const [result] = await db.execute(
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      })
    }

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update user error:', error)
    res.status(500).json({
      success: false,
      message: '更新用户失败'
    })
  }
}

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params

    const [users] = await db.execute(
      'SELECT is_admin FROM users WHERE id = ?',
      [id]
    )

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      })
    }

    if (users[0].is_admin === 1) {
      return res.status(400).json({
        success: false,
        message: '不能删除管理员账户'
      })
    }

    const [result] = await db.execute(
      'DELETE FROM users WHERE id = ?',
      [id]
    )

    res.json({
      success: true,
      message: '删除成功'
    })
  } catch (error) {
    console.error('Delete user error:', error)
    res.status(500).json({
      success: false,
      message: '删除用户失败'
    })
  }
}

const getAllBanners = async (req, res) => {
  try {
    const { page = 1, page_size = 10 } = req.query

    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM banners'
    )
    const total = countResult[0].total

    const offset = (page - 1) * page_size
    const [banners] = await db.execute(
      'SELECT * FROM banners ORDER BY sort_order ASC, created_at DESC LIMIT ? OFFSET ?',
      [parseInt(page_size), offset]
    )

    res.json({
      success: true,
      data: {
        list: banners,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get all banners error:', error)
    res.status(500).json({
      success: false,
      message: '获取轮播图列表失败'
    })
  }
}

const createBanner = async (req, res) => {
  try {
    const { title, description, image_url, link_url, sort_order, status } = req.body

    if (!image_url) {
      return res.status(400).json({
        success: false,
        message: '请输入图片地址'
      })
    }

    const [result] = await db.execute(
      `INSERT INTO banners (title, description, image_url, link_url, sort_order, status) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        title || '',
        description || '',
        image_url,
        link_url || '',
        sort_order !== undefined ? sort_order : 0,
        status !== undefined ? status : 1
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
    console.error('Create banner error:', error)
    res.status(500).json({
      success: false,
      message: '添加轮播图失败'
    })
  }
}

const updateBanner = async (req, res) => {
  try {
    const { id } = req.params
    const { title, description, image_url, link_url, sort_order, status } = req.body

    const updateFields = []
    const updateValues = []

    if (title !== undefined) {
      updateFields.push('title = ?')
      updateValues.push(title)
    }
    if (description !== undefined) {
      updateFields.push('description = ?')
      updateValues.push(description)
    }
    if (image_url !== undefined) {
      updateFields.push('image_url = ?')
      updateValues.push(image_url)
    }
    if (link_url !== undefined) {
      updateFields.push('link_url = ?')
      updateValues.push(link_url)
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
      `UPDATE banners SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '轮播图不存在'
      })
    }

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update banner error:', error)
    res.status(500).json({
      success: false,
      message: '更新轮播图失败'
    })
  }
}

const deleteBanner = async (req, res) => {
  try {
    const { id } = req.params

    const [result] = await db.execute(
      'DELETE FROM banners WHERE id = ?',
      [id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '轮播图不存在'
      })
    }

    res.json({
      success: true,
      message: '删除成功'
    })
  } catch (error) {
    console.error('Delete banner error:', error)
    res.status(500).json({
      success: false,
      message: '删除轮播图失败'
    })
  }
}

const updateBannerStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const [result] = await db.execute(
      'UPDATE banners SET status = ? WHERE id = ?',
      [status, id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '轮播图不存在'
      })
    }

    res.json({
      success: true,
      message: '状态更新成功'
    })
  } catch (error) {
    console.error('Update banner status error:', error)
    res.status(500).json({
      success: false,
      message: '更新轮播图状态失败'
    })
  }
}

const checkTimeSlotAvailability = async (req, res) => {
  try {
    const { service_time } = req.query

    if (!service_time) {
      return res.status(400).json({
        success: false,
        message: '请选择服务时间'
      })
    }

    const maxOrdersPerSlot = 3

    const [orders] = await db.execute(
      'SELECT COUNT(*) as count FROM orders WHERE service_time = ? AND status IN (2, 3)',
      [service_time]
    )

    const currentCount = orders[0].count
    const available = currentCount < maxOrdersPerSlot

    res.json({
      success: true,
      data: {
        available,
        current_count: currentCount,
        max_count: maxOrdersPerSlot,
        remaining: maxOrdersPerSlot - currentCount
      }
    })
  } catch (error) {
    console.error('Check time slot availability error:', error)
    res.status(500).json({
      success: false,
      message: '检查时段名额失败'
    })
  }
}

module.exports = {
  getDashboardStats,
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  updateProductStatus,
  getAllOrders,
  updateOrder,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  updateBannerStatus,
  checkTimeSlotAvailability
}
