USE car_service_mall;

-- ============================================
-- 1. 维修保养预约看板模块
-- ============================================

-- 技师表
CREATE TABLE IF NOT EXISTS technicians (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL COMMENT '技师姓名',
  phone VARCHAR(20) DEFAULT NULL COMMENT '联系电话',
  avatar VARCHAR(255) DEFAULT NULL COMMENT '头像URL',
  specialty VARCHAR(255) DEFAULT NULL COMMENT '专长（如：机油更换、轮胎定位等）',
  description TEXT DEFAULT NULL COMMENT '简介',
  rating DECIMAL(3,1) DEFAULT 5.0 COMMENT '评分（1-5）',
  order_count INT DEFAULT 0 COMMENT '服务次数',
  status TINYINT DEFAULT 1 COMMENT '状态：0-停用，1-正常',
  sort_order INT DEFAULT 0 COMMENT '排序',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='技师表';

-- 预约服务项目表（支持机油更换、轮胎定位等服务）
CREATE TABLE IF NOT EXISTS appointment_items (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '服务项目名称',
  category VARCHAR(50) DEFAULT NULL COMMENT '分类（如：保养、维修、轮胎等）',
  description VARCHAR(500) DEFAULT NULL COMMENT '服务描述',
  price DECIMAL(10,2) NOT NULL COMMENT '服务价格',
  original_price DECIMAL(10,2) DEFAULT NULL COMMENT '原价',
  duration INT DEFAULT 60 COMMENT '服务时长（分钟）',
  image_url VARCHAR(255) DEFAULT NULL COMMENT '图片URL',
  sort_order INT DEFAULT 0 COMMENT '排序',
  status TINYINT DEFAULT 1 COMMENT '状态：0-下架，1-上架',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='预约服务项目表';

-- 预约记录表
CREATE TABLE IF NOT EXISTS appointments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  appointment_no VARCHAR(50) NOT NULL UNIQUE COMMENT '预约编号',
  user_id BIGINT NOT NULL COMMENT '用户ID',
  technician_id BIGINT DEFAULT NULL COMMENT '技师ID（可选）',
  service_date DATE NOT NULL COMMENT '服务日期',
  service_time VARCHAR(50) NOT NULL COMMENT '服务时间段（如：09:00-10:00）',
  total_amount DECIMAL(10,2) NOT NULL COMMENT '总金额',
  discount_amount DECIMAL(10,2) DEFAULT 0 COMMENT '优惠金额',
  pay_amount DECIMAL(10,2) NOT NULL COMMENT '实付金额',
  status TINYINT DEFAULT 1 COMMENT '状态：1-待确认，2-已确认，3-服务中，4-已完成，5-已取消',
  remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
  paid_at TIMESTAMP NULL DEFAULT NULL COMMENT '支付时间',
  completed_at TIMESTAMP NULL DEFAULT NULL COMMENT '完成时间',
  cancelled_at TIMESTAMP NULL DEFAULT NULL COMMENT '取消时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_technician_id (technician_id),
  INDEX idx_appointment_no (appointment_no),
  INDEX idx_service_date (service_date),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='预约记录表';

-- 预约服务项目明细表
CREATE TABLE IF NOT EXISTS appointment_items_link (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  appointment_id BIGINT NOT NULL COMMENT '预约ID',
  item_id BIGINT NOT NULL COMMENT '服务项目ID',
  item_name VARCHAR(100) NOT NULL COMMENT '项目名称',
  price DECIMAL(10,2) NOT NULL COMMENT '单价',
  quantity INT DEFAULT 1 COMMENT '数量',
  total_price DECIMAL(10,2) NOT NULL COMMENT '小计金额',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_appointment_id (appointment_id),
  INDEX idx_item_id (item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='预约服务项目明细表';

-- 技师排班表（用于锁定技师资源）
CREATE TABLE IF NOT EXISTS technician_schedules (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  technician_id BIGINT NOT NULL COMMENT '技师ID',
  schedule_date DATE NOT NULL COMMENT '排班日期',
  time_slot VARCHAR(50) NOT NULL COMMENT '时间段（如：09:00-10:00）',
  is_available TINYINT DEFAULT 1 COMMENT '是否可用：0-不可用，1-可用',
  appointment_id BIGINT DEFAULT NULL COMMENT '关联预约ID（已被预约时）',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_tech_date_slot (technician_id, schedule_date, time_slot),
  INDEX idx_technician_id (technician_id),
  INDEX idx_schedule_date (schedule_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='技师排班表';

-- ============================================
-- 2. 订单实时状态追踪模块
-- ============================================

-- 订单状态变更日志表
CREATE TABLE IF NOT EXISTS order_status_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  order_id BIGINT NOT NULL COMMENT '订单ID',
  old_status TINYINT DEFAULT NULL COMMENT '原状态',
  new_status TINYINT NOT NULL COMMENT '新状态',
  operator_type TINYINT DEFAULT 1 COMMENT '操作人类型：1-用户，2-管理员/技师',
  operator_id BIGINT DEFAULT NULL COMMENT '操作人ID',
  remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order_id (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单状态变更日志表';

-- 订单服务照片表（服务完成后上传）
CREATE TABLE IF NOT EXISTS order_service_photos (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  order_id BIGINT NOT NULL COMMENT '订单ID',
  photo_url VARCHAR(255) NOT NULL COMMENT '照片URL',
  description VARCHAR(255) DEFAULT NULL COMMENT '照片描述',
  uploader_type TINYINT DEFAULT 2 COMMENT '上传者类型：1-用户，2-管理员/技师',
  uploader_id BIGINT DEFAULT NULL COMMENT '上传者ID',
  sort_order INT DEFAULT 0 COMMENT '排序',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order_id (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单服务照片表';

-- ============================================
-- 3. 积分与优惠券系统模块
-- ============================================

-- 用户积分表
CREATE TABLE IF NOT EXISTS user_points (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL COMMENT '用户ID',
  total_points INT DEFAULT 0 COMMENT '累计积分',
  usable_points INT DEFAULT 0 COMMENT '可用积分',
  frozen_points INT DEFAULT 0 COMMENT '冻结积分',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_id (user_id),
  INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户积分表';

-- 积分交易记录表
CREATE TABLE IF NOT EXISTS point_transactions (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL COMMENT '用户ID',
  transaction_type TINYINT NOT NULL COMMENT '交易类型：1-消费获取，2-消费抵扣，3-签到奖励，4-活动奖励，5-退款退回，6-过期扣除',
  points INT NOT NULL COMMENT '积分数量（正数为增加，负数为减少）',
  balance INT NOT NULL COMMENT '交易后余额',
  related_type VARCHAR(50) DEFAULT NULL COMMENT '关联类型：order, coupon, activity等',
  related_id BIGINT DEFAULT NULL COMMENT '关联ID',
  description VARCHAR(255) DEFAULT NULL COMMENT '描述',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_transaction_type (transaction_type),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='积分交易记录表';

-- 优惠券模板表
CREATE TABLE IF NOT EXISTS coupons (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  coupon_no VARCHAR(50) NOT NULL UNIQUE COMMENT '优惠券编号',
  name VARCHAR(100) NOT NULL COMMENT '优惠券名称',
  type TINYINT NOT NULL COMMENT '类型：1-满减券，2-折扣券，3-新用户券',
  discount_type TINYINT DEFAULT 1 COMMENT '折扣类型：1-金额减免，2-比例折扣',
  discount_amount DECIMAL(10,2) DEFAULT NULL COMMENT '减免金额',
  discount_rate DECIMAL(3,2) DEFAULT NULL COMMENT '折扣率（0-1，如0.8表示8折）',
  min_spend DECIMAL(10,2) DEFAULT 0 COMMENT '最低消费金额',
  max_discount DECIMAL(10,2) DEFAULT NULL COMMENT '最大减免金额（折扣券使用）',
  quantity INT DEFAULT 1000 COMMENT '发放数量',
  claimed_count INT DEFAULT 0 COMMENT '已领取数量',
  used_count INT DEFAULT 0 COMMENT '已使用数量',
  per_user_limit INT DEFAULT 1 COMMENT '每人限领数量',
  valid_start TIMESTAMP NOT NULL COMMENT '有效期开始时间',
  valid_end TIMESTAMP NOT NULL COMMENT '有效期结束时间',
  applicable_type TINYINT DEFAULT 0 COMMENT '适用范围：0-全场，1-指定分类，2-指定商品',
  applicable_ids JSON DEFAULT NULL COMMENT '适用的分类ID或商品ID列表',
  is_auto_receive TINYINT DEFAULT 0 COMMENT '是否自动领取：0-否，1-是（如新用户注册自动领取）',
  description VARCHAR(500) DEFAULT NULL COMMENT '优惠券描述',
  status TINYINT DEFAULT 1 COMMENT '状态：0-禁用，1-启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_type (type),
  INDEX idx_status (status),
  INDEX idx_valid_time (valid_start, valid_end)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='优惠券模板表';

-- 用户优惠券表
CREATE TABLE IF NOT EXISTS user_coupons (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL COMMENT '用户ID',
  coupon_id BIGINT NOT NULL COMMENT '优惠券模板ID',
  coupon_name VARCHAR(100) NOT NULL COMMENT '优惠券名称',
  type TINYINT NOT NULL COMMENT '类型：1-满减券，2-折扣券，3-新用户券',
  discount_type TINYINT DEFAULT 1 COMMENT '折扣类型：1-金额减免，2-比例折扣',
  discount_amount DECIMAL(10,2) DEFAULT NULL COMMENT '减免金额',
  discount_rate DECIMAL(3,2) DEFAULT NULL COMMENT '折扣率',
  min_spend DECIMAL(10,2) DEFAULT 0 COMMENT '最低消费金额',
  max_discount DECIMAL(10,2) DEFAULT NULL COMMENT '最大减免金额',
  valid_start TIMESTAMP NOT NULL COMMENT '有效期开始时间',
  valid_end TIMESTAMP NOT NULL COMMENT '有效期结束时间',
  status TINYINT DEFAULT 1 COMMENT '状态：1-未使用，2-已使用，3-已过期',
  used_order_id BIGINT DEFAULT NULL COMMENT '使用订单ID',
  used_at TIMESTAMP NULL DEFAULT NULL COMMENT '使用时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_coupon_id (coupon_id),
  INDEX idx_status (status),
  INDEX idx_valid_end (valid_end)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户优惠券表';

-- 订单使用优惠券记录表
CREATE TABLE IF NOT EXISTS order_coupon_usage (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  order_id BIGINT NOT NULL COMMENT '订单ID',
  user_coupon_id BIGINT NOT NULL COMMENT '用户优惠券ID',
  coupon_id BIGINT NOT NULL COMMENT '优惠券模板ID',
  coupon_name VARCHAR(100) NOT NULL COMMENT '优惠券名称',
  discount_amount DECIMAL(10,2) NOT NULL COMMENT '实际减免金额',
  original_amount DECIMAL(10,2) NOT NULL COMMENT '订单原金额',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_order_id (order_id),
  INDEX idx_user_coupon_id (user_coupon_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单使用优惠券记录表';

-- ============================================
-- 修改现有表结构
-- ============================================

-- 订单表添加积分和优惠券相关字段
ALTER TABLE orders ADD COLUMN IF NOT EXISTS points_earned INT DEFAULT 0 COMMENT '获得积分';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS points_used INT DEFAULT 0 COMMENT '使用积分';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS points_discount DECIMAL(10,2) DEFAULT 0 COMMENT '积分抵扣金额';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_id BIGINT DEFAULT NULL COMMENT '使用的优惠券ID';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_discount DECIMAL(10,2) DEFAULT 0 COMMENT '优惠券抵扣金额';

-- 用户表添加积分字段
ALTER TABLE users ADD COLUMN IF NOT EXISTS points INT DEFAULT 0 COMMENT '可用积分（用于兼容旧系统）';

-- ============================================
-- 插入初始数据
-- ============================================

-- 插入技师数据
INSERT INTO technicians (name, phone, avatar, specialty, description, rating, order_count, status, sort_order) VALUES
('张师傅', '13800138011', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=professional%20car%20mechanic%20man%20in%20uniform%20portrait&image_size=square_hd', '机油更换、常规保养、刹车片更换', '10年汽车维修经验，擅长各类常规保养服务，服务态度认真负责。', 4.8, 156, 1, 1),
('李师傅', '13800138012', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=professional%20car%20technician%20asian%20man%20portrait&image_size=square_hd', '轮胎更换、动平衡、四轮定位', '8年轮胎服务经验，专业轮胎诊断和更换服务，精准定位。', 4.9, 128, 1, 2),
('王师傅', '13800138013', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=professional%20auto%20service%20expert%20man%20portrait&image_size=square_hd', '内饰清洁、打蜡抛光、美容服务', '5年汽车美容经验，精于内饰清洁、打蜡抛光等美容项目。', 4.7, 95, 1, 3),
('赵师傅', '13800138014', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=professional%20car%20repair%20specialist%20man%20portrait&image_size=square_hd', '故障诊断、发动机维修、电路检测', '12年汽车维修经验，精通发动机维修和电路诊断。', 4.9, 203, 1, 4);

-- 插入预约服务项目数据
INSERT INTO appointment_items (name, category, description, price, original_price, duration, image_url, sort_order, status) VALUES
('小保养套餐（机油+机滤）', '保养', '更换品牌机油+机滤，含工时费，全车安全检测', 299.00, 399.00, 60, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20oil%20change%20maintenance%20service%20professional&image_size=square_hd', 1, 1),
('大保养套餐', '保养', '机油+三滤+全车检测，专业保养服务', 699.00, 899.00, 90, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20major%20service%20maintenance%20engine%20check&image_size=square_hd', 2, 1),
('刹车片更换服务', '维修', '品牌刹车片更换，含工时费，刹车系统检测', 399.00, 499.00, 45, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20brake%20pad%20replacement%20service%20repair&image_size=square_hd', 3, 1),
('轮胎更换（单条）', '轮胎', '品牌轮胎更换，含动平衡服务', 599.00, 799.00, 40, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20tire%20replacement%20service%20new%20tire&image_size=square_hd', 4, 1),
('轮胎修补服务', '轮胎', '专业轮胎修补，蘑菇钉修补技术', 80.00, 120.00, 30, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20tire%20repair%20patching%20service%20shop&image_size=square_hd', 5, 1),
('四轮定位服务', '轮胎', '专业四轮定位，恢复车辆最佳行驶状态', 150.00, 200.00, 45, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20wheel%20alignment%20service%20professional%20equipment&image_size=square_hd', 6, 1),
('标准洗车服务', '美容', '专业洗车服务，包含车身清洁、轮毂清洁、内饰吸尘', 39.90, 59.90, 30, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20wash%20service%20station%20clean%20shiny%20car&image_size=square_hd', 7, 1),
('精洗打蜡套餐', '美容', '精洗服务+高端打蜡，让爱车焕然一新', 128.00, 188.00, 90, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20waxing%20polishing%20shiny%20finish%20detailing&image_size=square_hd', 8, 1),
('内饰深度清洁', '美容', '内饰清洁、消毒、除味一站式服务', 198.00, 268.00, 120, 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=car%20interior%20cleaning%20detailing%20leather%20care&image_size=square_hd', 9, 1);

-- 插入优惠券数据
INSERT INTO coupons (coupon_no, name, type, discount_type, discount_amount, discount_rate, min_spend, max_discount, quantity, claimed_count, used_count, per_user_limit, valid_start, valid_end, applicable_type, is_auto_receive, description, status) VALUES
('NEWUSER001', '新用户专享券', 3, 1, 50.00, NULL, 200.00, NULL, 10000, 0, 0, 1, '2024-01-01 00:00:00', '2030-12-31 23:59:59', 0, 1, '新用户注册自动领取，满200减50', 1),
('MANJIAN50', '满200减50', 1, 1, 50.00, NULL, 200.00, NULL, 5000, 0, 0, 1, '2024-01-01 00:00:00', '2025-12-31 23:59:59', 0, 0, '全场满200减50，每人限领1张', 1),
('MANJIAN100', '满500减100', 1, 1, 100.00, NULL, 500.00, NULL, 3000, 0, 0, 1, '2024-01-01 00:00:00', '2025-12-31 23:59:59', 0, 0, '全场满500减100，每人限领1张', 1),
('ZHEKOU80', '8折折扣券', 2, 2, NULL, 0.80, 0.00, 100.00, 2000, 0, 0, 1, '2024-01-01 00:00:00', '2025-12-31 23:59:59', 0, 0, '全场8折，最高减免100元', 1);
