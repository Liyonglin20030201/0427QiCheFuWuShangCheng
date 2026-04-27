const db = require('../config/database')

const getBanners = async (req, res) => {
  try {
    const [banners] = await db.execute(
      'SELECT * FROM banners WHERE status = 1 ORDER BY sort_order ASC'
    )

    res.json({
      success: true,
      data: banners
    })
  } catch (error) {
    console.error('Get banners error:', error)
    res.status(500).json({
      success: false,
      message: '获取轮播图失败'
    })
  }
}

const getCategories = async (req, res) => {
  try {
    const [categories] = await db.execute(
      'SELECT * FROM categories WHERE status = 1 ORDER BY sort_order ASC'
    )

    res.json({
      success: true,
      data: categories
    })
  } catch (error) {
    console.error('Get categories error:', error)
    res.status(500).json({
      success: false,
      message: '获取分类失败'
    })
  }
}

const getProducts = async (req, res) => {
  try {
    const { category_id, keyword, sort_by, page = 1, page_size = 12 } = req.query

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

    sql += ' AND p.status = 1'

    const orderMap = {
      price_asc: 'p.price ASC',
      price_desc: 'p.price DESC',
      sales_desc: 'p.sales_count DESC'
    }
    if (sort_by && orderMap[sort_by]) {
      sql += ` ORDER BY ${orderMap[sort_by]}`
    } else {
      sql += ' ORDER BY p.sort_order ASC, p.created_at DESC'
    }

    const [countResult] = await db.execute(
      sql.replace('SELECT p.*, c.name as category_name', 'SELECT COUNT(*) as total'),
      params
    )
    const total = countResult[0].total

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
    console.error('Get products error:', error)
    res.status(500).json({
      success: false,
      message: '获取商品列表失败'
    })
  }
}

const getProductById = async (req, res) => {
  try {
    const { id } = req.params

    const [products] = await db.execute(
      'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
      [id]
    )

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: '商品不存在'
      })
    }

    res.json({
      success: true,
      data: products[0]
    })
  } catch (error) {
    console.error('Get product by id error:', error)
    res.status(500).json({
      success: false,
      message: '获取商品详情失败'
    })
  }
}

const getRecommendProducts = async (req, res) => {
  try {
    const [products] = await db.execute(
      'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.status = 1 AND p.is_recommend = 1 ORDER BY p.sort_order ASC, p.created_at DESC LIMIT 8'
    )

    res.json({
      success: true,
      data: products
    })
  } catch (error) {
    console.error('Get recommend products error:', error)
    res.status(500).json({
      success: false,
      message: '获取推荐商品失败'
    })
  }
}

module.exports = {
  getBanners,
  getCategories,
  getProducts,
  getProductById,
  getRecommendProducts
}
