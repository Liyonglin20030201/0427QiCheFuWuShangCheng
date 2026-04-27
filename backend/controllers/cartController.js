const db = require('../config/database')

const getCartList = async (req, res) => {
  try {
    const userId = req.user.id

    const [cartItems] = await db.execute(
      `SELECT c.*, p.name, p.description, p.price, p.original_price, p.image_url, p.status as product_status 
       FROM cart c 
       LEFT JOIN products p ON c.product_id = p.id 
       WHERE c.user_id = ?`,
      [userId]
    )

    res.json({
      success: true,
      data: cartItems
    })
  } catch (error) {
    console.error('Get cart list error:', error)
    res.status(500).json({
      success: false,
      message: '获取购物车失败'
    })
  }
}

const addToCart = async (req, res) => {
  try {
    const { product_id, quantity = 1 } = req.body
    const userId = req.user.id

    if (!product_id) {
      return res.status(400).json({
        success: false,
        message: '请选择商品'
      })
    }

    const [products] = await db.execute(
      'SELECT * FROM products WHERE id = ? AND status = 1',
      [product_id]
    )

    if (products.length === 0) {
      return res.status(400).json({
        success: false,
        message: '商品不存在或已下架'
      })
    }

    const [existingItems] = await db.execute(
      'SELECT * FROM cart WHERE user_id = ? AND product_id = ?',
      [userId, product_id]
    )

    if (existingItems.length > 0) {
      const newQuantity = existingItems[0].quantity + quantity
      await db.execute(
        'UPDATE cart SET quantity = ? WHERE id = ?',
        [newQuantity, existingItems[0].id]
      )

      res.json({
        success: true,
        data: {
          id: existingItems[0].id,
          product_id,
          quantity: newQuantity
        }
      })
    } else {
      const [result] = await db.execute(
        'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [userId, product_id, quantity]
      )

      res.status(201).json({
        success: true,
        data: {
          id: result.insertId,
          product_id,
          quantity
        }
      })
    }
  } catch (error) {
    console.error('Add to cart error:', error)
    res.status(500).json({
      success: false,
      message: '添加购物车失败'
    })
  }
}

const updateCartItem = async (req, res) => {
  try {
    const { id } = req.params
    const { quantity } = req.body
    const userId = req.user.id

    if (!quantity || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: '数量无效'
      })
    }

    const [result] = await db.execute(
      'UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?',
      [quantity, id, userId]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '购物车项不存在'
      })
    }

    res.json({
      success: true,
      message: '更新成功'
    })
  } catch (error) {
    console.error('Update cart item error:', error)
    res.status(500).json({
      success: false,
      message: '更新购物车失败'
    })
  }
}

const deleteCartItem = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const [result] = await db.execute(
      'DELETE FROM cart WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '购物车项不存在'
      })
    }

    res.json({
      success: true,
      message: '删除成功'
    })
  } catch (error) {
    console.error('Delete cart item error:', error)
    res.status(500).json({
      success: false,
      message: '删除购物车项失败'
    })
  }
}

const clearCart = async (req, res) => {
  try {
    const userId = req.user.id

    await db.execute('DELETE FROM cart WHERE user_id = ?', [userId])

    res.json({
      success: true,
      message: '购物车已清空'
    })
  } catch (error) {
    console.error('Clear cart error:', error)
    res.status(500).json({
      success: false,
      message: '清空购物车失败'
    })
  }
}

module.exports = {
  getCartList,
  addToCart,
  updateCartItem,
  deleteCartItem,
  clearCart
}
