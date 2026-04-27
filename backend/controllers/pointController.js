const db = require('../config/database')

const POINTS_PER_YUAN = 1

const getUserPoints = async (req, res) => {
  try {
    const userId = req.user.id

    const [points] = await db.execute(
      'SELECT * FROM user_points WHERE user_id = ?',
      [userId]
    )

    if (points.length === 0) {
      return res.json({
        success: true,
        data: {
          user_id: userId,
          total_points: 0,
          usable_points: 0,
          frozen_points: 0
        }
      })
    }

    res.json({
      success: true,
      data: points[0]
    })
  } catch (error) {
    console.error('Get user points error:', error)
    res.status(500).json({
      success: false,
      message: '获取用户积分失败'
    })
  }
}

const getPointTransactions = async (req, res) => {
  try {
    const { type, page = 1, page_size = 10 } = req.query
    const userId = req.user.id

    let sql = 'SELECT * FROM point_transactions WHERE user_id = ?'
    const params = [userId]

    if (type) {
      sql += ' AND transaction_type = ?'
      params.push(parseInt(type))
    }

    const [countResult] = await db.execute(
      sql.replace('SELECT *', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

    const offset = (page - 1) * page_size
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
    params.push(parseInt(page_size), offset)

    const [transactions] = await db.execute(sql, params)

    res.json({
      success: true,
      data: {
        list: transactions,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get point transactions error:', error)
    res.status(500).json({
      success: false,
      message: '获取积分记录失败'
    })
  }
}

const addPoints = async (userId, points, description, relatedType = null, relatedId = null, connection = null) => {
  const execute = connection ? connection.execute.bind(connection) : db.execute.bind(db)

  try {
    const [existing] = await execute(
      'SELECT * FROM user_points WHERE user_id = ? FOR UPDATE',
      [userId]
    )

    if (existing.length === 0) {
      await execute(
        `INSERT INTO user_points (user_id, total_points, usable_points, frozen_points) 
         VALUES (?, ?, ?, 0)`,
        [userId, points, points]
      )
    } else {
      await execute(
        `UPDATE user_points 
         SET total_points = total_points + ?, 
             usable_points = usable_points + ? 
         WHERE user_id = ?`,
        [points, points, userId]
      )
    }

    const [pointsAfter] = await execute(
      'SELECT usable_points FROM user_points WHERE user_id = ?',
      [userId]
    )

    await execute(
      `INSERT INTO point_transactions 
       (user_id, transaction_type, points, balance, related_type, related_id, description) 
       VALUES (?, 1, ?, ?, ?, ?, ?)`,
      [userId, points, pointsAfter[0].usable_points, relatedType, relatedId, description]
    )

    return true
  } catch (error) {
    console.error('Add points error:', error)
    throw error
  }
}

const usePoints = async (userId, points, description, relatedType = null, relatedId = null, connection = null) => {
  const execute = connection ? connection.execute.bind(connection) : db.execute.bind(db)

  try {
    const [existing] = await execute(
      'SELECT * FROM user_points WHERE user_id = ? FOR UPDATE',
      [userId]
    )

    if (existing.length === 0 || existing[0].usable_points < points) {
      return {
        success: false,
        message: '积分不足'
      }
    }

    await execute(
      `UPDATE user_points 
       SET usable_points = usable_points - ? 
       WHERE user_id = ?`,
      [points, userId]
    )

    const [pointsAfter] = await execute(
      'SELECT usable_points FROM user_points WHERE user_id = ?',
      [userId]
    )

    await execute(
      `INSERT INTO point_transactions 
       (user_id, transaction_type, points, balance, related_type, related_id, description) 
       VALUES (?, 2, -?, ?, ?, ?, ?)`,
      [userId, points, pointsAfter[0].usable_points, relatedType, relatedId, description]
    )

    return {
      success: true
    }
  } catch (error) {
    console.error('Use points error:', error)
    throw error
  }
}

const returnPoints = async (userId, points, description, relatedType = null, relatedId = null, connection = null) => {
  const execute = connection ? connection.execute.bind(connection) : db.execute.bind(db)

  try {
    const [existing] = await execute(
      'SELECT * FROM user_points WHERE user_id = ? FOR UPDATE',
      [userId]
    )

    if (existing.length === 0) {
      await execute(
        `INSERT INTO user_points (user_id, total_points, usable_points, frozen_points) 
         VALUES (?, 0, ?, 0)`,
        [userId, points]
      )
    } else {
      await execute(
        `UPDATE user_points 
         SET usable_points = usable_points + ? 
         WHERE user_id = ?`,
        [points, userId]
      )
    }

    const [pointsAfter] = await execute(
      'SELECT usable_points FROM user_points WHERE user_id = ?',
      [userId]
    )

    await execute(
      `INSERT INTO point_transactions 
       (user_id, transaction_type, points, balance, related_type, related_id, description) 
       VALUES (?, 5, ?, ?, ?, ?, ?)`,
      [userId, points, pointsAfter[0].usable_points, relatedType, relatedId, description]
    )

    return {
      success: true
    }
  } catch (error) {
    console.error('Return points error:', error)
    throw error
  }
}

const calculatePointsToUse = (totalAmount, pointsToUse, minSpend = 0, maxRatio = 0.1, pointsPerYuan = 100) => {
  if (totalAmount < minSpend) {
    return {
      usable: 0,
      discount: 0
    }
  }

  const maxPointsByAmount = Math.floor(totalAmount * maxRatio * pointsPerYuan)
  const maxPointsToUse = Math.min(pointsToUse, maxPointsByAmount)
  const discount = maxPointsToUse / pointsPerYuan

  return {
    usable: maxPointsToUse,
    discount: Math.floor(discount * 100) / 100
  }
}

const getAllPoints = async (req, res) => {
  try {
    const { page = 1, page_size = 10 } = req.query

    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM user_points'
    )
    const total = countResult[0].total

    const offset = (page - 1) * page_size
    const [points] = await db.execute(
      `SELECT up.*, u.username, u.phone 
       FROM user_points up 
       LEFT JOIN users u ON up.user_id = u.id 
       ORDER BY up.created_at DESC LIMIT ? OFFSET ?`,
      [parseInt(page_size), offset]
    )

    res.json({
      success: true,
      data: {
        list: points,
        total,
        page: parseInt(page),
        page_size: parseInt(page_size)
      }
    })
  } catch (error) {
    console.error('Get all points error:', error)
    res.status(500).json({
      success: false,
      message: '获取积分列表失败'
    })
  }
}

module.exports = {
  getUserPoints,
  getPointTransactions,
  addPoints,
  usePoints,
  returnPoints,
  calculatePointsToUse,
  getAllPoints
}
