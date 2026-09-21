const bcrypt = require('bcryptjs');
const db = require('./db');

async function columnExists(table, column){
  const [rows]=await db.query(`SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=? LIMIT 1`,[table,column]);
  return rows.length>0;
}
async function ensureColumn(table,column,definition){
  if(!(await columnExists(table,column))) await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
}

async function initDb(){
  await db.query(`CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(190) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await db.query(`CREATE TABLE IF NOT EXISTS site_settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value LONGTEXT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await db.query(`CREATE TABLE IF NOT EXISTS services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(120) UNIQUE NOT NULL,
    title VARCHAR(150) NOT NULL,
    kicker VARCHAR(150) NULL,
    short_description TEXT NULL,
    body LONGTEXT NULL,
    starting_price DECIMAL(10,2) DEFAULT 0,
    price_label VARCHAR(120) DEFAULT 'From',
    price_unit VARCHAR(80) DEFAULT 'job',
    image LONGTEXT NULL,
    booking_enabled TINYINT(1) DEFAULT 1,
    quote_enabled TINYINT(1) DEFAULT 1,
    nav_visible TINYINT(1) DEFAULT 1,
    featured TINYINT(1) DEFAULT 0,
    duration_minutes INT DEFAULT 0,
    seo_title VARCHAR(255) NULL,
    seo_description TEXT NULL,
    sort_order INT DEFAULT 0,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await ensureColumn('services','starting_price','DECIMAL(10,2) DEFAULT 0');
  await ensureColumn('services','price_label',"VARCHAR(120) DEFAULT 'From'");
  await ensureColumn('services','price_unit',"VARCHAR(80) DEFAULT 'job'");
  await ensureColumn('services','image','LONGTEXT NULL');
  await ensureColumn('services','booking_enabled','TINYINT(1) DEFAULT 1');
  await ensureColumn('services','quote_enabled','TINYINT(1) DEFAULT 1');
  await ensureColumn('services','nav_visible','TINYINT(1) DEFAULT 1');
  await ensureColumn('services','featured','TINYINT(1) DEFAULT 0');
  await ensureColumn('services','duration_minutes','INT DEFAULT 0');
  await ensureColumn('services','seo_title','VARCHAR(255) NULL');
  await ensureColumn('services','seo_description','TEXT NULL');
  await ensureColumn('services','created_at','TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  await ensureColumn('services','updated_at','TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');

  await db.query(`CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(120) UNIQUE NOT NULL,
    name VARCHAR(180) NOT NULL,
    category VARCHAR(100) NULL,
    short_description TEXT NULL,
    description LONGTEXT NULL,
    price DECIMAL(10,2) DEFAULT 0,
    sale_price DECIMAL(10,2) DEFAULT 0,
    price_unit VARCHAR(80) DEFAULT 'each',
    deposit_amount DECIMAL(10,2) DEFAULT 0,
    image LONGTEXT NULL,
    active TINYINT(1) DEFAULT 1,
    featured TINYINT(1) DEFAULT 0,
    bookable TINYINT(1) DEFAULT 1,
    stock_tracking TINYINT(1) DEFAULT 0,
    stock_qty INT DEFAULT 0,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await db.query(`CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_number VARCHAR(50) UNIQUE NOT NULL,
    customer_name VARCHAR(150) NOT NULL,
    phone VARCHAR(80) NOT NULL,
    email VARCHAR(190) NULL,
    address VARCHAR(255) NULL,
    suburb VARCHAR(120) NULL,
    preferred_date DATE NULL,
    preferred_time VARCHAR(80) NULL,
    notes TEXT NULL,
    items_json LONGTEXT NOT NULL,
    subtotal DECIMAL(10,2) DEFAULT 0,
    gst_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) DEFAULT 0,
    deposit_due DECIMAL(10,2) DEFAULT 0,
    payment_method VARCHAR(50) DEFAULT 'pay_later',
    payment_status VARCHAR(30) DEFAULT 'unpaid',
    status VARCHAR(30) DEFAULT 'new',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await db.query(`CREATE TABLE IF NOT EXISTS management (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    role VARCHAR(150) NOT NULL,
    bio TEXT NULL,
    phone VARCHAR(80) NULL,
    email VARCHAR(190) NULL,
    photo LONGTEXT NULL,
    sort_order INT DEFAULT 0,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await db.query(`CREATE TABLE IF NOT EXISTS gallery (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    category VARCHAR(100) NULL,
    image LONGTEXT NOT NULL,
    sort_order INT DEFAULT 0,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await db.query(`CREATE TABLE IF NOT EXISTS projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    category VARCHAR(80) NULL,
    suburb VARCHAR(120) NULL,
    description TEXT NULL,
    cover_image LONGTEXT NULL,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await db.query(`CREATE TABLE IF NOT EXISTS testimonials (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    suburb VARCHAR(120) NULL,
    rating INT DEFAULT 5,
    quote TEXT NOT NULL,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await db.query(`CREATE TABLE IF NOT EXISTS enquiries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(80) NOT NULL,
    email VARCHAR(190) NULL,
    suburb VARCHAR(120) NULL,
    service VARCHAR(80) NULL,
    message TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'new',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  const settings={
    business_name:'ARTAU Painting & Renovation', phone:'', email:'', service_area:'Australia', abn:'', licence:'',
    facebook:'', instagram:'', logo_url:'/brand/artau-logo.jpg', currency:'AUD', currency_symbol:'$', gst_percent:'0',
    prices_include_gst:'1', booking_enabled:'1', ecommerce_enabled:'1', bank_transfer_enabled:'0', bank_transfer_instructions:'',
    pay_later_enabled:'1', quote_checkout_enabled:'1', stripe_enabled:'0', booking_notice:'Bookings are requests until confirmed by ARTAU.',
    minimum_booking_notice_hours:'24'
  };
  for(const [k,v] of Object.entries(settings)){
    await db.query('INSERT IGNORE INTO site_settings(setting_key,setting_value) VALUES (?,?)',[k,v]);
  }

  const services=[
    ['painting','Painting','Interior & exterior','Interior and exterior painting with careful preparation and a clean, professional finish.','From refreshes to full repaints, ARTAU focuses on surface preparation, tidy work areas and durable finishes. We can help with interior walls, ceilings, doors, trims, exterior surfaces and general repainting.',0,'From',1,0,1],
    ['renovation','Renovation','Property improvement','Practical renovation work to improve the way your property looks, feels and functions.','ARTAU supports renovation projects with a practical, detail-focused approach. Scope can include preparation, finishing work, repairs, upgrades and coordination across common property improvement tasks.',0,'From',1,0,2],
    ['handyman','Handyman','Repairs & maintenance','Reliable help with repairs, maintenance, installations and the smaller jobs that keep a property in shape.','For the jobs that do not need a full renovation, our handyman service covers everyday property maintenance, repairs, minor installations, patching, touch-ups and general improvement work.',0,'From',1,0,3]
  ];
  for(const s of services){
    await db.query(`INSERT IGNORE INTO services(slug,title,kicker,short_description,body,starting_price,price_label,booking_enabled,duration_minutes,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?)`,s);
  }

  const email=process.env.ADMIN_EMAIL;
  const password=process.env.ADMIN_PASSWORD;
  if(email && password){
    const hash=await bcrypt.hash(password,12);
    const [rows]=await db.query('SELECT id FROM admins WHERE email=?',[email]);
    if(!rows.length) console.log(`ARTAU admin created: ${email}`);
    await db.query('INSERT INTO admins(email,password_hash) VALUES (?,?) ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash)',[email,hash]);
  }
}
module.exports=initDb;
