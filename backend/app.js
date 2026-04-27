const express = require('express')
const cors = require('cors')
require('dotenv').config()

const app = express()
const PORT = process.env.PORT || 3001

const userRoutes = require('./routes/userRoutes')
const productRoutes = require('./routes/productRoutes')
const cartRoutes = require('./routes/cartRoutes')
const orderRoutes = require('./routes/orderRoutes')
const adminRoutes = require('./routes/adminRoutes')
const appointmentRoutes = require('./routes/appointmentRoutes')
const pointRoutes = require('./routes/pointRoutes')
const couponRoutes = require('./routes/couponRoutes')

app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}))

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/api/user', userRoutes)
app.use('/api/products', productRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/appointments', appointmentRoutes)
app.use('/api/points', pointRoutes)
app.use('/api/coupons', couponRoutes)

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>汽车服务商城 - API 服务</title>
      <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; margin: 0; }
        .container { background: white; border-radius: 10px; padding: 40px; box-shadow: 0 10px 40px rgba(0,0,0,0.2); max-width: 600px; margin: 0 auto; }
        h1 { color: #409eff; margin-bottom: 20px; }
        p { color: #666; line-height: 1.8; }
        .api-list { text-align: left; background: #f5f5f5; padding: 20px; border-radius: 8px; margin-top: 20px; }
        .api-list h3 { color: #333; margin-top: 0; }
        .api-list ul { list-style: none; padding: 0; }
        .api-list li { padding: 8px 0; border-bottom: 1px solid #eee; color: #555; }
        .api-list li:last-child { border-bottom: none; }
        .status { display: inline-block; background: #67c23a; color: white; padding: 4px 12px; border-radius: 20px; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🚗 汽车服务商城</h1>
        <p><span class="status">● 运行中</span></p>
        <p>后端 API 服务已成功启动！</p>
        <div class="api-list">
          <h3>可用 API 模块：</h3>
          <ul>
            <li>/api/user - 用户模块（注册、登录、个人信息）</li>
            <li>/api/products - 服务商品模块</li>
            <li>/api/cart - 购物车模块</li>
            <li>/api/orders - 订单模块</li>
            <li>/api/appointments - 预约服务模块</li>
            <li>/api/points - 积分系统模块</li>
            <li>/api/coupons - 优惠券系统模块</li>
            <li>/api/admin - 后台管理模块</li>
            <li>/api/health - 健康检查接口</li>
          </ul>
        </div>
        <p style="margin-top: 20px; font-size: 14px;">前端访问地址：<a href="http://localhost:3000" target="_blank">http://localhost:3000</a></p>
      </div>
    </body>
    </html>
  `)
})

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString()
  })
})

app.use((err, req, res, next) => {
  console.error('Error:', err)
  res.status(err.status || 500).json({
    success: false,
    message: err.message || '服务器内部错误'
  })
})

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: '请求的资源不存在'
  })
})

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
  console.log(`API base URL: http://localhost:${PORT}/api`)
})
