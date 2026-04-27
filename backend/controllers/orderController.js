const db = require('../config/database')

const generateOrderNo = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hour = String(now.getHours()).padStart(2, '0')
  const minute = String(now.getMinutes()).padStart(2, '0')
  const second = String(now.getSeconds()).padStart(2, '0')
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0')
  return `ORD${year}${month}${day}${hour}${minute}${second}${random}`
}

const createOrder = async (req, res) => {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const { address_id, service_time, remark, items } = req.body
    const userId = req.user.id

    if (!items || items.length === 0) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '请选择要购买的商品'
      })
    }

    let addressInfo = null
    let realName = null
    let phone = null

    if (address_id) {
      const [addresses] = await connection.execute(
        'SELECT * FROM user_addresses WHERE id = ? AND user_id = ?',
        [address_id, userId]
      )
      if (addresses.length > 0) {
        const addr = addresses[0]
        addressInfo = `${addr.province}${addr.city}${addr.district}${addr.detail}`
        realName = addr.real_name
        phone = addr.phone
      }
    }

    const orderNo = generateOrderNo()
    let totalAmount = 0

    const productIds = items.map(item => item.product_id)
    const [products] = await connection.execute(
      `SELECT * FROM products WHERE id IN (${productIds.map(() => '?').join(',')}) AND status = 1`,
      productIds
    )

    if (products.length !== items.length) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '部分商品已下架'
      })
    }

    const productMap = new Map(products.map(p => [p.id, p]))

    items.forEach(item => {
      const product = productMap.get(item.product_id)
      if (product) {
        totalAmount += product.price * item.quantity
      }
    })

    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
        order_no, user_id, total_amount, discount_amount, pay_amount, 
        status, service_time, address_info, real_name, phone, remark
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [orderNo, userId, totalAmount, 0, totalAmount, 1, service_time, addressInfo, realName, phone, remark]
    )

    const orderId = orderResult.insertId

    for (const item of items) {
      const product = productMap.get(item.product_id)
      await connection.execute(
        `INSERT INTO order_items (
          order_id, product_id, product_name, product_image, 
          price, quantity, total_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [orderId, item.product_id, product.name, product.image_url, product.price, item.quantity, product.price * item.quantity]
      )
    }

    const cartProductIds = items.map(item => item.product_id)
    await connection.execute(
      `DELETE FROM cart WHERE user_id = ? AND product_id IN (${cartProductIds.map(() => '?').join(',')})`,
      [userId, ...cartProductIds]
    )

    await connection.commit()

    res.status(201).json({
      success: true,
      message: '订单创建成功',
      data: {
        id: orderId,
        order_no: orderNo
      }
    })
  } catch (error) {
    await connection.rollback()
    console.error('Create order error:', error)
    res.status(500).json({
      success: false,
      message: '创建订单失败'
    })
  } finally {
    connection.release()
  }
}

const getOrderList = async (req, res) => {
  try {
    const { status, page = 1, page_size = 10 } = req.query
    const userId = req.user.id

    let sql = `SELECT o.*, u.username 
               FROM orders o 
               LEFT JOIN users u ON o.user_id = u.id 
               WHERE o.user_id = ?`
    const params = [userId]

    if (status) {
      sql += ' AND o.status = ?'
      params.push(status)
    }

    const [countResult] = await db.execute(
      sql.replace('SELECT o.*, u.username', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    const offset = (page - 1) * page_size
    sql += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?'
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
    console.error('Get order list error:', error)
    res.status(500).json({
      success: false,
      message: '获取订单列表失败'
    })
  }
}

const getOrderById = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const [orders] = await db.execute(
      `SELECT o.*, u.username 
       FROM orders o 
       LEFT JOIN users u ON o.user_id = u.id 
       WHERE o.id = ? AND o.user_id = ?`,
      [id, userId]
    )

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: '订单不存在'
      })
    }

    const [orderItems] = await db.execute(
      'SELECT * FROM order_items WHERE order_id = ?',
      [id]
    )

    const order = {
      ...orders[0],
      items: orderItems
    }

    res.json({
      success: true,
      data: order
    })
  } catch (error) {
    console.error('Get order by id error:', error)
    res.status(500).json({
      success: false,
      message: '获取订单详情失败'
    })
  }
}

const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body
    const userId = req.user.id

    const [orders] = await db.execute(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: '订单不存在'
      })
    }

    const validTransitions = {
      2: [4],
      4: []
    }

    const currentStatus = orders[0].status
    if (!validTransitions[currentStatus]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态转换'
      })
    }

    await db.execute(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, id]
    )

    res.json({
      success: true,
      message: '状态更新成功'
    })
  } catch (error) {
    console.error('Update order status error:', error)
    res.status(500).json({
      success: false,
      message: '更新订单状态失败'
    })
  }
}

const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const [orders] = await db.execute(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: '订单不存在'
      })
    }

    if (orders[0].status !== 1) {
      return res.status(400).json({
        success: false,
        message: '只有待付款的订单可以取消'
      })
    }

    await db.execute(
      'UPDATE orders SET status = 5 WHERE id = ?',
      [id]
    )

    res.json({
      success: true,
      message: '订单已取消'
    })
  } catch (error) {
    console.error('Cancel order error:', error)
    res.status(500).json({
      success: false,
      message: '取消订单失败'
    })
  }
}

module.exports = {
  createOrder,
  getOrderList,
  getOrderById,
  updateOrderStatus,
  cancelOrder
}
