const jwt = require('jsonwebtoken')
const db = require('../config/database')

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: '未登录或登录已过期'
      })
    }

    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    const [users] = await db.execute(
      'SELECT id, username, phone, email, nickname, is_admin, status FROM users WHERE id = ?',
      [decoded.userId]
    )

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: '用户不存在'
      })
    }

    if (users[0].status !== 1) {
      return res.status(403).json({
        success: false,
        message: '账号已被禁用'
      })
    }

    req.user = users[0]
    next()
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: '登录已过期，请重新登录'
      })
    }
    console.error('Auth middleware error:', error)
    return res.status(500).json({
      success: false,
      message: '服务器错误'
    })
  }
}

const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.is_admin !== 1) {
    return res.status(403).json({
      success: false,
      message: '没有权限访问'
    })
  }
  next()
}

module.exports = {
  authMiddleware,
  adminMiddleware
}
