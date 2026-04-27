const express = require('express')
const router = express.Router()
const productController = require('../controllers/productController')

router.get('/banners', productController.getBanners)
router.get('/categories', productController.getCategories)
router.get('/recommend', productController.getRecommendProducts)
router.get('/:id', productController.getProductById)
router.get('/', productController.getProducts)

module.exports = router
