const db = require('../config/database')
const { addPoints } = require('./pointController')

const claimCoupon = async (req, res) => {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const { coupon_id } = req.body
    const userId = req.user.id

    if (!coupon_id) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '请选择要领取的优惠券'
      })
    }

    const [coupons] = await connection.execute(
      `SELECT * FROM coupons 
       WHERE id = ? AND status = 1 
       AND valid_start <= NOW() 
       AND valid_end >= NOW()`,
      [coupon_id]
    )

    if (coupons.length === 0) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '优惠券不存在或已过期'
      })
    }

    const coupon = coupons[0]

    if (coupon.claimed_count >= coupon.quantity) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '优惠券已被领完'
      })
    }

    const [userCoupons] = await connection.execute(
      'SELECT COUNT(*) as count FROM user_coupons WHERE user_id = ? AND coupon_id = ?',
      [userId, coupon_id]
    )

    if (userCoupons[0].count >= coupon.per_user_limit) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '您已领取过该优惠券'
      })
    }

    await connection.execute(
      `INSERT INTO user_coupons (
        user_id, coupon_id, coupon_name, type, discount_type, 
        discount_amount, discount_rate, min_spend, max_discount, 
        valid_start, valid_end, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        userId, coupon.id, coupon.name, coupon.type, coupon.discount_type,
        coupon.discount_amount, coupon.discount_rate, coupon.min_spend, coupon.max_discount,
        coupon.valid_start, coupon.valid_end
      ]
    )

    await connection.execute(
      'UPDATE coupons SET claimed_count = claimed_count + 1 WHERE id = ?',
      [coupon_id]
    )

    await connection.commit()

    res.status(201).json({
      success: true,
      message: '领取成功'
    })
  } catch (error) {
    await connection.rollback()
    console.error('Claim coupon error:', error)
    res.status(500).json({
      success: false,
      message: '领取优惠券失败'
    })
  } finally {
    connection.release()
  }
}

const getUserCoupons = async (req, res) => {
  try {
    const { status } = req.query
    const userId = req.user.id

    let sql = `SELECT * FROM user_coupons WHERE user_id = ?`
    const params = [userId]

    if (status !== undefined) {
      sql += ' AND status = ?'
      params.push(parseInt(status))
    }

    sql += ' ORDER BY valid_end ASC'

    const [coupons] = await db.execute(sql, params)

    const now = new Date()
    coupons.forEach(coupon => {
      if (coupon.status === 1 && new Date(coupon.valid_end) < now) {
        coupon.status = 3
      }
    })

    res.json({
      success: true,
      data: coupons
    })
  } catch (error) {
    console.error('Get user coupons error:', error)
    res.status(500).json({
      success: false,
      message: '获取用户优惠券失败'
    })
  }
}

const getAvailableCoupons = async (req, res) => {
  try {
    const { total_amount, product_ids } = req.query
    const userId = req.user.id

    const now = new Date()
    const [userCoupons] = await db.execute(
      `SELECT * FROM user_coupons 
       WHERE user_id = ? AND status = 1 
       AND valid_start <= ? AND valid_end >= ?`,
      [userId, now, now]
    )

    const availableCoupons = userCoupons.filter(coupon => {
      if (coupon.min_spend > 0 && total_amount < coupon.min_spend) {
        return false
      }
      return true
    })

    availableCoupons.forEach(coupon => {
      let discount = 0
      if (coupon.discount_type === 1) {
        discount = coupon.discount_amount
      } else if (coupon.discount_type === 2) {
        discount = total_amount * (1 - coupon.discount_rate)
        if (coupon.max_discount && discount > coupon.max_discount) {
          discount = coupon.max_discount
        }
      }
      coupon.discount = Math.floor(discount * 100) / 100
    })

    availableCoupons.sort((a, b) => b.discount - a.discount)

    res.json({
      success: true,
      data: availableCoupons
    })
  } catch (error) {
    console.error('Get available coupons error:', error)
    res.status(500).json({
      success: false,
      message: '获取可用优惠券失败'
    })
  }
}

const useCoupon = async (userId, userCouponId, totalAmount, orderId, connection = null) => {
  const execute = connection ? connection.execute.bind(connection) : db.execute.bind(db)

  try {
    const [userCoupons] = await execute(
      'SELECT * FROM user_coupons WHERE id = ? AND user_id = ? AND status = 1 FOR UPDATE',
      [userCouponId, userId]
    )

    if (userCoupons.length === 0) {
      return {
        success: false,
        message: '优惠券不存在或已使用'
      }
    }

    const userCoupon = userCoupons[0]

    if (userCoupon.min_spend > 0 && totalAmount < userCoupon.min_spend) {
      return {
        success: false,
        message: '订单金额不满足使用条件'
      }
    }

    const now = new Date()
    if (new Date(userCoupon.valid_start) > now || new Date(userCoupon.valid_end) < now) {
      return {
        success: false,
        message: '优惠券不在有效期内'
      }
    }

    let discount = 0
    if (userCoupon.discount_type === 1) {
      discount = userCoupon.discount_amount
    } else if (userCoupon.discount_type === 2) {
      discount = totalAmount * (1 - userCoupon.discount_rate)
      if (userCoupon.max_discount && discount > userCoupon.max_discount) {
        discount = userCoupon.max_discount
      }
    }

    await execute(
      `UPDATE user_coupons 
       SET status = 2, used_order_id = ?, used_at = NOW() 
       WHERE id = ?`,
      [orderId, userCouponId]
    )

    await execute(
      `UPDATE coupons SET used_count = used_count + 1 WHERE id = ?`,
      [userCoupon.coupon_id]
    )

    await execute(
      `INSERT INTO order_coupon_usage (
        order_id, user_coupon_id, coupon_id, coupon_name, 
        discount_amount, original_amount
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [orderId, userCouponId, userCoupon.coupon_id, userCoupon.coupon_name, discount, totalAmount]
    )

    return {
      success: true,
      discount: Math.floor(discount * 100) / 100
    }
  } catch (error) {
    console.error('Use coupon error:', error)
    throw error
  }
}

const returnCoupon = async (userCouponId, connection = null) => {
  const execute = connection ? connection.execute.bind(connection) : db.execute.bind(db)

  try {
    const [userCoupons] = await execute(
      'SELECT * FROM user_coupons WHERE id = ? AND status = 2',
      [userCouponId]
    )

    if (userCoupons.length === 0) {
      return {
        success: true
      }
    }

    await execute(
      `UPDATE user_coupons 
       SET status = 1, used_order_id = NULL, used_at = NULL 
       WHERE id = ?`,
      [userCouponId]
    )

    await execute(
      `UPDATE coupons SET used_count = used_count - 1 WHERE id = ?`,
      [userCoupons[0].coupon_id]
    )

    await execute(
      'DELETE FROM order_coupon_usage WHERE user_coupon_id = ?',
      [userCouponId]
    )

    return {
      success: true
    }
  } catch (error) {
    console.error('Return coupon error:', error)
    throw error
  }
}

const getAllCoupons = async (req, res) => {
  try {
    const { type, status, page = 1, page_size = 10 } = req.query

    let sql = 'SELECT * FROM coupons WHERE 1=1'
    const params = []

    if (type) {
      sql += ' AND type = ?'
      params.push(parseInt(type))
    }
    if (status) {
      sql += ' AND status = ?'
      params.push(parseInt(status))
    }

    const [countResult] = await db.execute(
      sql.replace('SELECT *', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    const offset = (page - 1) * page_size
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
    params.push(parseInt(page_size), offset)

    const [coupons] = await db.execute(sql, params)

    res.json({
      success: true,
      data: {
        list: coupons,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get all coupons error:', error)
    res.status(500).json({
      success: false,
      message: '获取优惠券列表失败'
    })
  }
}

const createCoupon = async (req, res) => {
  try {
    const {
      name, type, discount_type, discount_amount, discount_rate,
      min_spend, max_discount, quantity, per_user_limit,
      valid_start, valid_end, applicable_type, applicable_ids,
      is_auto_receive, description
    } = req.body

    if (!name || !type || !discount_type) {
      return res.status(400).json({
        success: false,
        message: '请填写完整信息'
      })
    }

    if (discount_type === 1 && !discount_amount) {
      return res.status(400).json({
        success: false,
        message: '请输入减免金额'
      })
    }

    if (discount_type === 2 && !discount_rate) {
      return res.status(400).json({
        success: false,
        message: '请输入折扣率'
      })
    }

    const couponNo = `CPN${Date.now()}`

    const [result] = await db.execute(
      `INSERT INTO coupons (
        coupon_no, name, type, discount_type, discount_amount, discount_rate,
        min_spend, max_discount, quantity, claimed_count, used_count, per_user_limit,
        valid_start, valid_end, applicable_type, applicable_ids,
        is_auto_receive, description, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        couponNo, name, parseInt(type), parseInt(discount_type),
        discount_amount || null, discount_rate || null,
        min_spend || 0, max_discount || null, quantity || 1000,
        per_user_limit || 1, valid_start, valid_end,
        applicable_type || 0, applicable_ids ? JSON.stringify(applicable_ids) : null,
        is_auto_receive || 0, description || ''
      ]
    )

    res.status(201).json({
      success: true,
      message: '创建成功',
      data: {
        id: result.insertId
      }
    })
  } catch (error) {
    console.error('Create coupon error:', error)
    res.status(500).json({
      success: false,
      message: '创建优惠券失败'
    })
  }
}

const updateCoupon = async (req, res) => {
  try {
    const { id } = req.params
    const {
      name, type, discount_type, discount_amount, discount_rate,
      min_spend, max_discount, quantity, per_user_limit,
      valid_start, valid_end, applicable_type, applicable_ids,
      is_auto_receive, description, status
    } = req.body

    const updateFields = []
    const updateValues = []

    if (name !== undefined) {
      updateFields.push('name = ?')
      updateValues.push(name)
    }
    if (type !== undefined) {
      updateFields.push('type = ?')
      updateValues.push(parseInt(type))
    }
    if (discount_type !== undefined) {
      updateFields.push('discount_type = ?')
      updateValues.push(parseInt(discount_type))
    }
    if (discount_amount !== undefined) {
      updateFields.push('discount_amount = ?')
      updateValues.push(discount_amount)
    }
    if (discount_rate !== undefined) {
      updateFields.push('discount_rate = ?')
      updateValues.push(discount_rate)
    }
    if (min_spend !== undefined) {
      updateFields.push('min_spend = ?')
      updateValues.push(min_spend)
    }
    if (max_discount !== undefined) {
      updateFields.push('max_discount = ?')
      updateValues.push(max_discount)
    }
    if (quantity !== undefined) {
      updateFields.push('quantity = ?')
      updateValues.push(quantity)
    }
    if (per_user_limit !== undefined) {
      updateFields.push('per_user_limit = ?')
      updateValues.push(per_user_limit)
    }
    if (valid_start !== undefined) {
      updateFields.push('valid_start = ?')
      updateValues.push(valid_start)
    }
    if (valid_end !== undefined) {
      updateFields.push('valid_end = ?')
      updateValues.push(valid_end)
    }
    if (applicable_type !== undefined) {
      updateFields.push('applicable_type = ?')
      updateValues.push(applicable_type)
    }
    if (applicable_ids !== undefined) {
      updateFields.push('applicable_ids = ?')
      updateValues.push(applicable_ids ? JSON.stringify(applicable_ids) : null)
    }
    if (is_auto_receive !== undefined) {
      updateFields.push('is_auto_receive = ?')
      updateValues.push(is_auto_receive)
    }
    if (description !== undefined) {
      updateFields.push('description = ?')
      updateValues.push(description)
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
      `UPDATE coupons SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '优惠券不存在'
      })
    }

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update coupon error:', error)
    res.status(500).json({
      success: false,
      message: '更新优惠券失败'
    })
  }
}

const deleteCoupon = async (req, res) => {
  try {
    const { id } = req.params

    const [result] = await db.execute(
      'DELETE FROM coupons WHERE id = ?',
      [id]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '优惠券不存在'
      })
    }

    res.json({
      success: true,
      message: '删除成功'
    })
  } catch (error) {
    console.error('Delete coupon error:', error)
    res.status(500).json({
      success: false,
      message: '删除优惠券失败'
    })
  }
}

const handleNewUserRegistration = async (userId, connection = null) => {
  const execute = connection ? connection.execute.bind(connection) : db.execute.bind(db)

  try {
    const [coupons] = await execute(
      `SELECT * FROM coupons 
       WHERE is_auto_receive = 1 AND status = 1 
       AND valid_start <= NOW() 
       AND valid_end >= NOW()
       AND claimed_count < quantity`
    )

    for (const coupon of coupons) {
      const [existing] = await execute(
        'SELECT COUNT(*) as count FROM user_coupons WHERE user_id = ? AND coupon_id = ?',
        [userId, coupon.id]
      )

      if (existing[0].count < coupon.per_user_limit) {
        await execute(
          `INSERT INTO user_coupons (
            user_id, coupon_id, coupon_name, type, discount_type, 
            discount_amount, discount_rate, min_spend, max_discount, 
            valid_start, valid_end, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            userId, coupon.id, coupon.name, coupon.type, coupon.discount_type,
            coupon.discount_amount, coupon.discount_rate, coupon.min_spend, coupon.max_discount,
            coupon.valid_start, coupon.valid_end
          ]
        )

        await execute(
          'UPDATE coupons SET claimed_count = claimed_count + 1 WHERE id = ?',
          [coupon.id]
        )
      }
    }

    return {
      success: true
    }
  } catch (error) {
    console.error('Handle new user registration error:', error)
    throw error
  }
}

module.exports = {
  claimCoupon,
  getUserCoupons,
  getAvailableCoupons,
  useCoupon,
  returnCoupon,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  handleNewUserRegistration
}
