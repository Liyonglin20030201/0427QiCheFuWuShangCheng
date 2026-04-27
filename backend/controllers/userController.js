const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const db = require('../config/database')
const { handleNewUserRegistration } = require('./couponController')

const register = async (req, res) => {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const { username, phone, email, password } = req.body

    if (!username || !phone || !email || !password) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '请填写完整信息'
      })
    }

    const [existingUsers] = await connection.execute(
      'SELECT id FROM users WHERE username = ? OR phone = ? OR email = ?',
      [username, phone, email]
    )

    if (existingUsers.length > 0) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: '用户名、手机号或邮箱已存在'
      })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const [result] = await connection.execute(
      'INSERT INTO users (username, phone, email, password, nickname) VALUES (?, ?, ?, ?, ?)',
      [username, phone, email, hashedPassword, username]
    )

    const userId = result.insertId

    await connection.execute(
      `INSERT INTO user_points (user_id, total_points, usable_points, frozen_points) 
       VALUES (?, 0, 0, 0)`,
      [userId]
    )

    await handleNewUserRegistration(userId, connection)

    await connection.commit()

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: {
        userId
      }
    })
  } catch (error) {
    await connection.rollback()
    console.error('Register error:', error)
    res.status(500).json({
      success: false,
      message: '注册失败，请稍后重试'
    })
  } finally {
    connection.release()
  }
}

const login = async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: '请输入用户名和密码'
      })
    }

    const [users] = await db.execute(
      'SELECT * FROM users WHERE username = ? OR phone = ?',
      [username, username]
    )

    if (users.length === 0) {
      return res.status(400).json({
        success: false,
        message: '用户名或密码错误'
      })
    }

    const user = users[0]

    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: '用户名或密码错误'
      })
    }

    if (user.status !== 1) {
      return res.status(403).json({
        success: false,
        message: '账号已被禁用'
      })
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    )

    const userInfo = {
      id: user.id,
      username: user.username,
      phone: user.phone,
      email: user.email,
      nickname: user.nickname,
      is_admin: user.is_admin,
      avatar: user.avatar
    }

    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        userInfo
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({
      success: false,
      message: '登录失败，请稍后重试'
    })
  }
}

const getUserInfo = async (req, res) => {
  try {
    res.json({
      success: true,
      data: req.user
    })
  } catch (error) {
    console.error('Get user info error:', error)
    res.status(500).json({
      success: false,
      message: '获取用户信息失败'
    })
  }
}

const updateUserInfo = async (req, res) => {
  try {
    const { phone, email, nickname, avatar } = req.body
    const userId = req.user.id

    const updateFields = []
    const updateValues = []

    if (phone !== undefined) {
      const [existingUsers] = await db.execute(
        'SELECT id FROM users WHERE phone = ? AND id != ?',
        [phone, userId]
      )
      if (existingUsers.length > 0) {
        return res.status(400).json({
          success: false,
          message: '手机号已被使用'
        })
      }
      updateFields.push('phone = ?')
      updateValues.push(phone)
    }

    if (email !== undefined) {
      const [existingUsers] = await db.execute(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [email, userId]
      )
      if (existingUsers.length > 0) {
        return res.status(400).json({
          success: false,
          message: '邮箱已被使用'
        })
      }
      updateFields.push('email = ?')
      updateValues.push(email)
    }

    if (nickname !== undefined) {
      updateFields.push('nickname = ?')
      updateValues.push(nickname)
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

    updateValues.push(userId)

    await db.execute(
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update user info error:', error)
    res.status(500).json({
      success: false,
      message: '更新失败'
    })
  }
}

const changePassword = async (req, res) => {
  try {
    const { old_password, new_password } = req.body
    const userId = req.user.id

    if (!old_password || !new_password) {
      return res.status(400).json({
        success: false,
        message: '请填写完整信息'
      })
    }

    const [users] = await db.execute('SELECT password FROM users WHERE id = ?', [userId])
    const user = users[0]

    const isPasswordValid = await bcrypt.compare(old_password, user.password)
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: '原密码错误'
      })
    }

    const hashedPassword = await bcrypt.hash(new_password, 10)

    await db.execute('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId])

    res.json({
      success: true,
      message: '密码修改成功'
    })
  } catch (error) {
    console.error('Change password error:', error)
    res.status(500).json({
      success: false,
      message: '修改密码失败'
    })
  }
}

const getAddressList = async (req, res) => {
  try {
    const userId = req.user.id

    const [addresses] = await db.execute(
      'SELECT * FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC',
      [userId]
    )

    res.json({
      success: true,
      data: addresses
    })
  } catch (error) {
    console.error('Get address list error:', error)
    res.status(500).json({
      success: false,
      message: '获取地址列表失败'
    })
  }
}

const addAddress = async (req, res) => {
  try {
    const { real_name, phone, province, city, district, detail, is_default } = req.body
    const userId = req.user.id

    if (!real_name || !phone || !province || !city || !district || !detail) {
      return res.status(400).json({
        success: false,
        message: '请填写完整地址信息'
      })
    }

    if (is_default) {
      await db.execute(
        'UPDATE user_addresses SET is_default = 0 WHERE user_id = ?',
        [userId]
      )
    }

    const [result] = await db.execute(
      'INSERT INTO user_addresses (user_id, real_name, phone, province, city, district, detail, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, real_name, phone, province, city, district, detail, is_default ? 1 : 0]
    )

    res.status(201).json({
      success: true,
      message: '添加成功',
      data: {
        id: result.insertId
      }
    })
  } catch (error) {
    console.error('Add address error:', error)
    res.status(500).json({
      success: false,
      message: '添加地址失败'
    })
  }
}

const updateAddress = async (req, res) => {
  try {
    const { id } = req.params
    const { real_name, phone, province, city, district, detail, is_default } = req.body
    const userId = req.user.id

    const [addresses] = await db.execute(
      'SELECT id FROM user_addresses WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (addresses.length === 0) {
      return res.status(404).json({
        success: false,
        message: '地址不存在'
      })
    }

    if (is_default) {
      await db.execute(
        'UPDATE user_addresses SET is_default = 0 WHERE user_id = ?',
        [userId]
      )
    }

    const updateFields = []
    const updateValues = []

    if (real_name !== undefined) {
      updateFields.push('real_name = ?')
      updateValues.push(real_name)
    }
    if (phone !== undefined) {
      updateFields.push('phone = ?')
      updateValues.push(phone)
    }
    if (province !== undefined) {
      updateFields.push('province = ?')
      updateValues.push(province)
    }
    if (city !== undefined) {
      updateFields.push('city = ?')
      updateValues.push(city)
    }
    if (district !== undefined) {
      updateFields.push('district = ?')
      updateValues.push(district)
    }
    if (detail !== undefined) {
      updateFields.push('detail = ?')
      updateValues.push(detail)
    }
    if (is_default !== undefined) {
      updateFields.push('is_default = ?')
      updateValues.push(is_default ? 1 : 0)
    }

    if (updateFields.length === 0) {
      return res.json({
        success: true,
        message: '没有需要更新的内容'
      })
    }

    updateValues.push(id)

    await db.execute(
      `UPDATE user_addresses SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update address error:', error)
    res.status(500).json({
      success: false,
      message: '更新地址失败'
    })
  }
}

const deleteAddress = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const [result] = await db.execute(
      'DELETE FROM user_addresses WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '地址不存在'
      })
    }

    res.json({
      success: true,
      message: '删除成功'
    })
  } catch (error) {
    console.error('Delete address error:', error)
    res.status(500).json({
      success: false,
      message: '删除地址失败'
    })
  }
}

module.exports = {
  register,
  login,
  getUserInfo,
  updateUserInfo,
  changePassword,
  getAddressList,
  addAddress,
  updateAddress,
  deleteAddress
}
