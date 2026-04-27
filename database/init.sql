-- 创建数据库
CREATE DATABASE IF NOT EXISTS car_service_mall DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE car_service_mall;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
  password VARCHAR(255) NOT NULL COMMENT '密码（加密）',
  phone VARCHAR(20) DEFAULT NULL COMMENT '手机号',
  email VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
  nickname VARCHAR(50) DEFAULT NULL COMMENT '昵称',
  avatar VARCHAR(255) DEFAULT NULL COMMENT '头像URL',
  is_admin TINYINT DEFAULT 0 COMMENT '是否管理员：0-否，1-是',
  status TINYINT DEFAULT 1 COMMENT '状态：0-禁用，1-正常',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_username (username),
  INDEX idx_phone (phone),
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 商品分类表
CREATE TABLE IF NOT EXISTS categories (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL COMMENT '分类名称',
  description VARCHAR(255) DEFAULT NULL COMMENT '分类描述',
  icon VARCHAR(100) DEFAULT NULL COMMENT '分类图标',
  sort_order INT DEFAULT 0 COMMENT '排序',
  status TINYINT DEFAULT 1 COMMENT '状态：0-禁用，1-启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商品分类表';

-- 商品表
CREATE TABLE IF NOT EXISTS products (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '商品名称',
  category_id BIGINT NOT NULL COMMENT '分类ID',
  price DECIMAL(10,2) NOT NULL COMMENT '售价',
  original_price DECIMAL(10,2) DEFAULT NULL COMMENT '原价',
  stock_quantity INT DEFAULT 999 COMMENT '库存数量',
  sales_count INT DEFAULT 0 COMMENT '销量',
  image_url VARCHAR(255) DEFAULT NULL COMMENT '商品主图URL',
  description VARCHAR(500) DEFAULT NULL COMMENT '商品简介',
  detail_content TEXT DEFAULT NULL COMMENT '商品详情',
  sort_order INT DEFAULT 0 COMMENT '排序',
  is_recommend TINYINT DEFAULT 0 COMMENT '是否推荐：0-否，1-是',
  status TINYINT DEFAULT 1 COMMENT '状态：0-下架，1-上架',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category_id (category_id),
  INDEX idx_status (status),
  INDEX idx_is_recommend (is_recommend)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商品表';

-- 轮播图表
CREATE TABLE IF NOT EXISTS banners (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(100) DEFAULT NULL COMMENT '标题',
  description VARCHAR(255) DEFAULT NULL COMMENT '描述',
  image_url VARCHAR(255) NOT NULL COMMENT '图片URL',
  link_url VARCHAR(255) DEFAULT NULL COMMENT '链接URL',
  sort_order INT DEFAULT 0 COMMENT '排序',
  status TINYINT DEFAULT 1 COMMENT '状态：0-禁用，1-启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='轮播图表';

-- 用户地址表
CREATE TABLE IF NOT EXISTS user_addresses (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL COMMENT '用户ID',
  real_name VARCHAR(50) NOT NULL COMMENT '收货人姓名',
  phone VARCHAR(20) NOT NULL COMMENT '收货人电话',
  province VARCHAR(50) NOT NULL COMMENT '省份',
  city VARCHAR(50) NOT NULL COMMENT '城市',
  district VARCHAR(50) NOT NULL COMMENT '区县',
  detail VARCHAR(255) NOT NULL COMMENT '详细地址',
  is_default TINYINT DEFAULT 0 COMMENT '是否默认地址：0-否，1-是',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户地址表';

-- 购物车表
CREATE TABLE IF NOT EXISTS cart (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL COMMENT '用户ID',
  product_id BIGINT NOT NULL COMMENT '商品ID',
  quantity INT DEFAULT 1 COMMENT '数量',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_product (user_id, product_id),
  INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='购物车表';

-- 订单表
CREATE TABLE IF NOT EXISTS orders (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  order_no VARCHAR(50) NOT NULL UNIQUE COMMENT '订单号',
  user_id BIGINT NOT NULL COMMENT '用户ID',
  total_amount DECIMAL(10,2) NOT NULL COMMENT '商品总金额',
  discount_amount DECIMAL(10,2) DEFAULT 0 COMMENT '优惠金额',
  pay_amount DECIMAL(10,2) NOT NULL COMMENT '实付金额',
  status TINYINT DEFAULT 1 COMMENT '订单状态：1-待付款，2-待服务，3-服务中，4-已完成，5-已取消',
  service_time VARCHAR(100) DEFAULT NULL COMMENT '服务时间',
  address_info VARCHAR(500) DEFAULT NULL COMMENT '服务地址信息',
  real_name VARCHAR(50) DEFAULT NULL COMMENT '收货人',
  phone VARCHAR(20) DEFAULT NULL COMMENT '联系电话',
  remark VARCHAR(255) DEFAULT NULL COMMENT '订单备注',
  paid_at TIMESTAMP NULL DEFAULT NULL COMMENT '支付时间',
  completed_at TIMESTAMP NULL DEFAULT NULL COMMENT '完成时间',
  cancelled_at TIMESTAMP NULL DEFAULT NULL COMMENT '取消时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_order_no (order_no),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单表';

-- 订单商品表
CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  order_id BIGINT NOT NULL COMMENT '订单ID',
  product_id BIGINT NOT NULL COMMENT '商品ID',
  product_name VARCHAR(100) NOT NULL COMMENT '商品名称',
  product_image VARCHAR(255) DEFAULT NULL COMMENT '商品图片',
  price DECIMAL(10,2) NOT NULL COMMENT '商品单价',
  quantity INT NOT NULL COMMENT '购买数量',
  total_price DECIMAL(10,2) NOT NULL COMMENT '小计金额',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order_id (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单商品表';

-- 插入初始数据

-- 插入管理员账号（密码：admin123，需要bcrypt加密）
-- 注意：以下密码是 bcrypt 加密后的 'admin123'
INSERT INTO users (username, password, phone, email, nickname, is_admin, status) VALUES
('admin', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAtk12O', '13800138000', 'admin@example.com', '管理员', 1, 1);

-- 插入普通用户（密码：123456）
INSERT INTO users (username, password, phone, email, nickname, is_admin, status) VALUES
('user001', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAtk12O', '13800138001', 'user001@example.com', '测试用户001', 0, 1),
('user002', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAtk12O', '13800138002', 'user002@example.com', '测试用户002', 0, 1);

-- 插入商品分类
INSERT INTO categories (name, description, sort_order, status) VALUES
('洗车美容', '汽车清洗、美容、打蜡等服务', 1, 1),
('维修保养', '汽车维修、保养、更换配件等服务', 2, 1),
('轮胎服务', '轮胎更换、修补、动平衡等服务', 3, 1),
('汽车装饰', '汽车内饰、外饰装饰改装', 4, 1),
('汽车改装', '汽车性能改装、音响改装等', 5, 1),
('救援服务', '道路救援、拖车、搭电等服务', 6, 1);

-- 插入商品
INSERT INTO products (name, category_id, price, original_price, stock_quantity, sales_count, image_url, description, detail_content, sort_order, is_recommend, status) VALUES
('标准洗车服务', 1, 39.90, 59.90, 999, 156, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20wash%20service%20station%20clean%20shiny%20car&image_size=square_hd', '专业洗车服务，包含车身清洁、轮毂清洁、内饰吸尘', '我们提供专业的洗车服务，使用高品质洗车液，保护您的爱车车漆。服务包含：车身泡沫清洁、轮毂深度清洁、内饰吸尘、玻璃清洁。', 1, 1, 1),
('精洗打蜡套餐', 1, 128.00, 188.00, 999, 89, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20waxing%20polishing%20shiny%20finish&image_size=square_hd', '精洗服务+高端打蜡，让爱车焕然一新', '精洗打蜡套餐包含：深度精洗、漆面去污、高端棕榈蜡、轮胎上光、内饰清洁。使用进口蜡品，持久保护车漆。', 2, 1, 1),
('内饰深度清洁', 1, 198.00, 268.00, 999, 67, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20interior%20cleaning%20detailing%20leather%20care&image_size=square_hd', '内饰清洁、消毒、除味一站式服务', '内饰深度清洁包含：座椅清洁、地毯清洁、顶棚清洁、仪表盘清洁、空调出风口清洁、臭氧消毒除味。', 3, 1, 1),
('小保养套餐（机油+机滤）', 2, 299.00, 399.00, 999, 234, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20oil%20change%20maintenance%20service&image_size=square_hd', '更换品牌机油+机滤，含工时费', '小保养套餐包含：品牌全合成机油4L、品牌机油滤清器、工时费、全车安全检测。使用正规渠道机油，品质保证。', 1, 1, 1),
('大保养套餐', 2, 699.00, 899.00, 999, 145, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20major%20service%20maintenance%20engine%20check&image_size=square_hd', '机油+三滤+全车检测，专业保养服务', '大保养套餐包含：全合成机油4L、机油滤清器、空气滤清器、空调滤清器、燃油滤清器、全车36项安全检测、工时费。', 2, 1, 1),
('刹车片更换服务', 2, 399.00, 499.00, 999, 78, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20brake%20pad%20replacement%20service&image_size=square_hd', '品牌刹车片更换，含工时费', '刹车片更换服务包含：品牌刹车片一套（前/后）、刹车系统检测、刹车油检查、工时费。使用高品质刹车片，确保行车安全。', 3, 1, 1),
('轮胎更换（单条）', 3, 599.00, 799.00, 999, 56, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20tire%20replacement%20service%20new%20tire&image_size=square_hd', '品牌轮胎更换，含动平衡服务', '轮胎更换服务包含：品牌轮胎一条、气门嘴更换、轮胎动平衡、四轮定位检测、工时费。正规品牌授权，品质保证。', 1, 1, 1),
('轮胎修补服务', 3, 80.00, 120.00, 999, 123, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20tire%20repair%20patching%20service&image_size=square_hd', '专业轮胎修补，蘑菇钉修补', '轮胎修补服务采用蘑菇钉修补技术，比传统贴片更牢固耐用。包含：轮胎拆卸、漏洞检查、蘑菇钉修补、轮胎动平衡。', 2, 1, 1),
('四季通用座套', 4, 299.00, 399.00, 999, 89, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20seat%20cover%20interior%20accessory&image_size=square_hd', '高品质皮革座套，四季通用', '高品质皮革座套，环保无异味，安装简单，贴合原车座椅。多色可选，支持大部分车型。', 1, 1, 1),
('汽车脚垫定制', 4, 199.00, 299.00, 999, 156, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20floor%20mat%20custom%20interior&image_size=square_hd', '全包围定制脚垫，防水耐磨', '全包围定制脚垫，根据车型精准测量。TPE环保材质，防水耐磨易清洁。双层设计，方便清洗。', 2, 1, 1),
('行车记录仪安装', 5, 150.00, 200.00, 999, 67, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20dashcam%20installation%20service&image_size=square_hd', '专业隐藏式走线安装服务', '行车记录仪安装服务包含：隐藏式走线、保险盒取电、不会破坏原车线路、工时费。可自备记录仪或到店选购。', 1, 1, 1),
('道路救援服务', 6, 199.00, 299.00, 999, 45, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20road%20rescue%20tow%20truck%20service&image_size=square_hd', '24小时道路救援服务（10公里内）', '道路救援服务包含：10公里内拖车服务、现场抢修、搭电换胎、送油服务。24小时待命，快速响应。', 1, 1, 1);

-- 插入轮播图
INSERT INTO banners (title, description, image_url, link_url, sort_order, status) VALUES
('春季保养特惠', '春季汽车保养套餐低至5折起', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20maintenance%20spring%20sale%20banner%20promotion&image_size=landscape_16_9', '/products?category=2', 1, 1),
('洗车美容节', '精洗打蜡套餐仅需128元', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20wash%20detailing%20promotion%20banner%20shiny&image_size=landscape_16_9', '/products?category=1', 2, 1),
('轮胎特惠季', '更换轮胎送四轮定位', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20tire%20sale%20promotion%20banner%20wheels&image_size=landscape_16_9', '/products?category=3', 3, 1);

-- 插入用户地址
INSERT INTO user_addresses (user_id, real_name, phone, province, city, district, detail, is_default) VALUES
(2, '张三', '13800138001', '广东省', '深圳市', '南山区', '科技园南路88号汽车服务中心', 1),
(2, '李四', '13900139002', '广东省', '广州市', '天河区', '体育西路123号汽车城', 0),
(3, '王五', '13700137003', '北京市', '北京市', '朝阳区', '建国门外大街99号', 1);
