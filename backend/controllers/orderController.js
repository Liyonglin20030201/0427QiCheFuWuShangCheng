const db = require('../config/database')
const { usePoints, addPoints, returnPoints } = require('./pointController')
const { useCoupon, returnCoupon } = require('./couponController')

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

    const { address_id, service_time, remark, items, points_to_use, user_coupon_id } = req.body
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

    let pointsDiscount = 0
    let pointsUsed = 0
    if (points_to_use && points_to_use > 0) {
      const pointsPerYuan = 100
      const maxPointsByAmount = Math.floor(totalAmount * 0.1 * pointsPerYuan)
      const maxPointsToUse = Math.min(points_to_use, maxPointsByAmount)
      if (maxPointsToUse > 0) {
        const pointsResult = await usePoints(userId, maxPointsToUse, `订单${orderNo}积分抵扣`, 'order', null, connection)
        if (pointsResult.success) {
          pointsDiscount = maxPointsToUse / pointsPerYuan
          pointsUsed = maxPointsToUse
        }
      }
    }

    let couponDiscount = 0
    let couponId = null
    const now = new Date()

    if (user_coupon_id) {
      const couponResult = await useCoupon(userId, user_coupon_id, totalAmount - pointsDiscount, null, connection)
      if (couponResult.success) {
        couponDiscount = couponResult.discount
        couponId = user_coupon_id
      }
    } else {
      const [userCoupons] = await connection.execute(
        `SELECT * FROM user_coupons 
         WHERE user_id = ? AND status = 1 
         AND valid_start <= ? AND valid_end >= ?`,
        [userId, now, now]
      )

      let bestCoupon = null
      let bestDiscount = 0

      for (const userCoupon of userCoupons) {
        if (userCoupon.min_spend > 0 && (totalAmount - pointsDiscount) < userCoupon.min_spend) {
          continue
        }

        let discount = 0
        if (userCoupon.discount_type === 1) {
          discount = userCoupon.discount_amount
        } else if (userCoupon.discount_type === 2) {
          discount = (totalAmount - pointsDiscount) * (1 - userCoupon.discount_rate)
          if (userCoupon.max_discount && discount > userCoupon.max_discount) {
            discount = userCoupon.max_discount
          }
        }

        discount = Math.floor(discount * 100) / 100

        if (discount > bestDiscount) {
          bestDiscount = discount
          bestCoupon = userCoupon
        }
      }

      if (bestCoupon && bestDiscount > 0) {
        const couponResult = await useCoupon(userId, bestCoupon.id, totalAmount - pointsDiscount, null, connection)
        if (couponResult.success) {
          couponDiscount = couponResult.discount
          couponId = bestCoupon.id
        }
      }
    }

    const totalDiscount = pointsDiscount + couponDiscount
    const payAmount = Math.max(0, totalAmount - totalDiscount)

    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
        order_no, user_id, total_amount, discount_amount, pay_amount, 
        status, service_time, address_info, real_name, phone, remark,
        points_earned, points_used, points_discount, coupon_id, coupon_discount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderNo, userId, totalAmount, totalDiscount, payAmount, 
        1, service_time, addressInfo, realName, phone, remark,
        0, pointsUsed, pointsDiscount, couponId, couponDiscount
      ]
    )

    const orderId = orderResult.insertId

    if (user_coupon_id) {
      await connection.execute(
        'UPDATE order_coupon_usage SET order_id = ? WHERE user_coupon_id = ?',
        [orderId, user_coupon_id]
      )
    }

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

    await connection.execute(
      `INSERT INTO order_status_logs (
        order_id, old_status, new_status, operator_type, operator_id, remark
      ) VALUES (?, NULL, 1, 1, ?, '创建订单')`,
      [orderId, userId]
    )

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
        order_no: orderNo,
        total_amount: totalAmount,
        discount_amount: totalDiscount,
        pay_amount: payAmount,
        points_used: pointsUsed,
        points_discount: pointsDiscount,
        coupon_discount: couponDiscount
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
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const { id } = req.params
    const userId = req.user.id

    const [orders] = await connection.execute(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (orders.length === 0) {
      await connection.rollback()
      return res.status(404).json({
        success: false,
        message: '订单不存在'
      })
    }

    if (orders[0].status !== 1) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '只有待付款的订单可以取消'
      })
    }

    const order = orders[0]

    if (order.points_used > 0) {
      await returnPoints(userId, order.points_used, `订单${order.order_no}取消，退回积分`, 'order', id, connection)
    }

    if (order.coupon_id) {
      await returnCoupon(order.coupon_id, connection)
    }

    await connection.execute(
      'UPDATE orders SET status = 5, cancelled_at = NOW() WHERE id = ?',
      [id]
    )

    await connection.execute(
      `INSERT INTO order_status_logs (
        order_id, old_status, new_status, operator_type, operator_id, remark
      ) VALUES (?, 1, 5, 1, ?, '取消订单')`,
      [id, userId]
    )

    await connection.commit()

    res.json({
      success: true,
      message: '订单已取消'
    })
  } catch (error) {
    await connection.rollback()
    console.error('Cancel order error:', error)
    res.status(500).json({
      success: false,
      message: '取消订单失败'
    })
  } finally {
    connection.release()
  }
}

const getOrderPhotos = async (req, res) => {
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

    const [photos] = await db.execute(
      'SELECT * FROM order_service_photos WHERE order_id = ? ORDER BY sort_order ASC, created_at ASC',
      [id]
    )

    res.json({
      success: true,
      data: photos
    })
  } catch (error) {
    console.error('Get order photos error:', error)
    res.status(500).json({
      success: false,
      message: '获取订单照片失败'
    })
  }
}

const uploadOrderPhoto = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id
    const { photo_url, description } = req.body

    if (!photo_url) {
      return res.status(400).json({
        success: false,
        message: '请提供照片URL'
      })
    }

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

    const [result] = await db.execute(
      `INSERT INTO order_service_photos (
        order_id, photo_url, description, uploader_type, uploader_id
      ) VALUES (?, ?, ?, 1, ?)`,
      [id, photo_url, description || '', userId]
    )

    res.json({
      success: true,
      message: '上传成功',
      data: {
        id: result.insertId,
        photo_url,
        description
      }
    })
  } catch (error) {
    console.error('Upload order photo error:', error)
    res.status(500).json({
      success: false,
      message: '上传照片失败'
    })
  }
}

module.exports = {
  createOrder,
  getOrderList,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
  getOrderPhotos,
  uploadOrderPhoto
}
