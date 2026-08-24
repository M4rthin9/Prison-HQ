/** Static Thai fixture data. Realistic enough to review a screen against. */

export const PRISONS = [
  {
    key: 'kp',
    name_th: 'เรือนจำกลางคลองเปรม',
    name_en: 'Klong Prem Central Prison',
    address: 'เขตจตุจักร กรุงเทพมหานคร 10900',
    phone: '02-953-3999',
    zone_count: 10
  },
  {
    key: 'bk',
    name_th: 'เรือนจำกลางบางขวาง',
    name_en: 'Bang Kwang Central Prison',
    address: 'อำเภอเมืองนนทบุรี จังหวัดนนทบุรี 11000',
    phone: '02-525-0475',
    zone_count: 5
  }
] as const;

export const WORK_UNITS: Record<string, string[]> = {
  kp: ['กองงานตัดเย็บ', 'กองงานเบเกอรี่', 'กองงานเฟอร์นิเจอร์', 'กองงานเกษตร', 'กองงานหัตถกรรม'],
  bk: ['กองงานช่างไม้', 'กองงานศิลปะ']
};

export const CATEGORIES = [
  { name_th: 'ขนม', sort_order: 1 },
  { name_th: 'เครื่องดื่ม', sort_order: 2 },
  { name_th: 'อาหารแห้ง', sort_order: 3 },
  { name_th: 'ของใช้ส่วนตัว', sort_order: 4 },
  { name_th: 'งานหัตถกรรม', sort_order: 5 }
] as const;

export const SHOPS = [
  { key: 'kp_veg', prison: 'kp', zone: null, name_th: 'ร้านฝ่ายผักฯ', kind: 'vocational' },
  {
    key: 'kp_wreath',
    prison: 'kp',
    zone: 3,
    name_th: 'ร้านพวงหรีดแบ่งปัน',
    kind: 'prison_product'
  },
  {
    key: 'bk_product',
    prison: 'bk',
    zone: null,
    name_th: 'ร้านผลิตภัณฑ์เรือนจำบางขวาง',
    kind: 'prison_product'
  }
] as const;

interface ProductFixture {
  shop: string;
  category: string;
  sku: string;
  name_th: string;
  price_baht: number;
  unit_th: string;
  kind: 'handicraft' | 'food_beverage';
}

export const PRODUCTS: ProductFixture[] = [
  // ขนม
  {
    shop: 'kp_veg',
    category: 'ขนม',
    sku: '50072',
    name_th: 'ชิฟฟ่อนเค้ก',
    price_baht: 45,
    unit_th: 'ชิ้น',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'ขนม',
    sku: '50073',
    name_th: 'คุกกี้เนยสด',
    price_baht: 60,
    unit_th: 'กล่อง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'ขนม',
    sku: '50074',
    name_th: 'ขนมปังไส้สังขยา',
    price_baht: 25,
    unit_th: 'ชิ้น',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'ขนม',
    sku: '50075',
    name_th: 'ทองม้วนกรอบ',
    price_baht: 35,
    unit_th: 'ถุง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'ขนม',
    sku: '50076',
    name_th: 'ขนมเปี๊ยะไส้ถั่ว',
    price_baht: 50,
    unit_th: 'กล่อง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'ขนม',
    sku: '50077',
    name_th: 'บราวนี่',
    price_baht: 40,
    unit_th: 'ชิ้น',
    kind: 'food_beverage'
  },
  // เครื่องดื่ม
  {
    shop: 'kp_veg',
    category: 'เครื่องดื่ม',
    sku: '50101',
    name_th: 'น้ำดื่ม 600 มล.',
    price_baht: 7,
    unit_th: 'ขวด',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'เครื่องดื่ม',
    sku: '50102',
    name_th: 'นมถั่วเหลือง',
    price_baht: 12,
    unit_th: 'กล่อง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'เครื่องดื่ม',
    sku: '50103',
    name_th: 'กาแฟกระป๋อง',
    price_baht: 15,
    unit_th: 'กระป๋อง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'เครื่องดื่ม',
    sku: '50104',
    name_th: 'น้ำผลไม้รวม',
    price_baht: 20,
    unit_th: 'ขวด',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'เครื่องดื่ม',
    sku: '50105',
    name_th: 'โอวัลตินชง',
    price_baht: 18,
    unit_th: 'ซอง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'เครื่องดื่ม',
    sku: '50106',
    name_th: 'ชาเขียวพร้อมดื่ม',
    price_baht: 22,
    unit_th: 'ขวด',
    kind: 'food_beverage'
  },
  // อาหารแห้ง
  {
    shop: 'kp_veg',
    category: 'อาหารแห้ง',
    sku: '50201',
    name_th: 'บะหมี่กึ่งสำเร็จรูป',
    price_baht: 8,
    unit_th: 'ซอง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'อาหารแห้ง',
    sku: '50202',
    name_th: 'ปลากระป๋อง',
    price_baht: 18,
    unit_th: 'กระป๋อง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'อาหารแห้ง',
    sku: '50203',
    name_th: 'หมูหยอง',
    price_baht: 65,
    unit_th: 'ถุง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'อาหารแห้ง',
    sku: '50204',
    name_th: 'น้ำพริกเผา',
    price_baht: 45,
    unit_th: 'กระปุก',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'อาหารแห้ง',
    sku: '50205',
    name_th: 'ข้าวสารหอมมะลิ 1 กก.',
    price_baht: 55,
    unit_th: 'ถุง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'อาหารแห้ง',
    sku: '50206',
    name_th: 'ไข่เค็ม',
    price_baht: 12,
    unit_th: 'ฟอง',
    kind: 'food_beverage'
  },
  // ของใช้ส่วนตัว
  {
    shop: 'kp_veg',
    category: 'ของใช้ส่วนตัว',
    sku: '50301',
    name_th: 'สบู่ก้อน',
    price_baht: 20,
    unit_th: 'ก้อน',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'ของใช้ส่วนตัว',
    sku: '50302',
    name_th: 'ยาสีฟัน',
    price_baht: 35,
    unit_th: 'หลอด',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'ของใช้ส่วนตัว',
    sku: '50303',
    name_th: 'แปรงสีฟัน',
    price_baht: 18,
    unit_th: 'ด้าม',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'ของใช้ส่วนตัว',
    sku: '50304',
    name_th: 'ผงซักฟอก',
    price_baht: 30,
    unit_th: 'ถุง',
    kind: 'food_beverage'
  },
  {
    shop: 'kp_veg',
    category: 'ของใช้ส่วนตัว',
    sku: '50305',
    name_th: 'ผ้าขนหนู',
    price_baht: 85,
    unit_th: 'ผืน',
    kind: 'food_beverage'
  },
  // งานหัตถกรรม — ร้านพวงหรีดแบ่งปัน
  {
    shop: 'kp_wreath',
    category: 'งานหัตถกรรม',
    sku: '60001',
    name_th: 'พวงหรีดดอกไม้สด',
    price_baht: 1200,
    unit_th: 'พวง',
    kind: 'handicraft'
  },
  {
    shop: 'kp_wreath',
    category: 'งานหัตถกรรม',
    sku: '60002',
    name_th: 'พวงหรีดพัดลม',
    price_baht: 1500,
    unit_th: 'พวง',
    kind: 'handicraft'
  },
  {
    shop: 'kp_wreath',
    category: 'งานหัตถกรรม',
    sku: '60003',
    name_th: 'พวงหรีดผ้าห่ม',
    price_baht: 1350,
    unit_th: 'พวง',
    kind: 'handicraft'
  },
  {
    shop: 'kp_wreath',
    category: 'งานหัตถกรรม',
    sku: '60004',
    name_th: 'กระเช้าดอกไม้',
    price_baht: 850,
    unit_th: 'กระเช้า',
    kind: 'handicraft'
  },
  // บางขวาง
  {
    shop: 'bk_product',
    category: 'งานหัตถกรรม',
    sku: '70001',
    name_th: 'กระเป๋าสานพลาสติก',
    price_baht: 320,
    unit_th: 'ใบ',
    kind: 'handicraft'
  },
  {
    shop: 'bk_product',
    category: 'งานหัตถกรรม',
    sku: '70002',
    name_th: 'โคมไฟไม้สัก',
    price_baht: 780,
    unit_th: 'ชิ้น',
    kind: 'handicraft'
  },
  {
    shop: 'bk_product',
    category: 'งานหัตถกรรม',
    sku: '70003',
    name_th: 'ภาพวาดสีน้ำมัน',
    price_baht: 1500,
    unit_th: 'ภาพ',
    kind: 'handicraft'
  },
  {
    shop: 'bk_product',
    category: 'ขนม',
    sku: '70004',
    name_th: 'กล้วยตากอบน้ำผึ้ง',
    price_baht: 55,
    unit_th: 'ถุง',
    kind: 'food_beverage'
  }
];

export const THAI_MALE_FIRST = [
  'สมชาย',
  'ประเสริฐ',
  'วิรัช',
  'อนุชา',
  'ธนากร',
  'ณรงค์',
  'พิชัย',
  'สุรศักดิ์',
  'กิตติ',
  'ชัยวัฒน์',
  'ภาณุ',
  'ยุทธนา',
  'เอกชัย',
  'ปรีชา',
  'วีระ',
  'มานพ',
  'อดิศักดิ์',
  'จักรพงษ์',
  'ทวีศักดิ์',
  'สมพงษ์'
];

export const THAI_FEMALE_FIRST = [
  'สมหญิง',
  'วราภรณ์',
  'ปรียา',
  'นงลักษณ์',
  'จันทร์เพ็ญ',
  'สุดารัตน์',
  'พรทิพย์',
  'อรุณี',
  'กาญจนา',
  'ศิริพร',
  'มาลี',
  'รัตนา'
];

export const THAI_LAST = [
  'ใจดี',
  'ศรีสุข',
  'บุญมี',
  'ทองคำ',
  'แซ่ลิ้ม',
  'พงษ์ไพบูลย์',
  'รักไทย',
  'สายทอง',
  'วงศ์สุวรรณ',
  'เจริญสุข',
  'ชูเกียรติ',
  'พิทักษ์',
  'มั่นคง',
  'อินทร์จันทร์',
  'สุขสวัสดิ์',
  'ธรรมรักษ์',
  'ปัญญาดี',
  'เกษมสุข',
  'ชัยมงคล',
  'ไพศาล'
];

export const RELATIONSHIPS = [
  'ภรรยา',
  'สามี',
  'มารดา',
  'บิดา',
  'บุตร',
  'พี่สาว',
  'น้องชาย',
  'ญาติ'
];

export const NEWS = [
  {
    title_th: 'ประกาศวันหยุดเยี่ยมญาติ ช่วงเทศกาลสงกรานต์',
    body_html:
      '<p>เรือนจำกลางคลองเปรมงดการเยี่ยมญาติระหว่างวันที่ 13-15 เมษายน เนื่องในเทศกาลสงกรานต์ ' +
      'ญาติสามารถจองคิวเยี่ยมล่วงหน้าสำหรับวันที่ 16 เมษายน เป็นต้นไปได้ผ่านแอปพลิเคชัน</p>',
    published: true
  },
  {
    title_th: 'เปิดให้บริการจดหมายอิเล็กทรอนิกส์ (Domimail) แล้ววันนี้',
    body_html:
      '<p>ญาติสามารถส่งจดหมายถึงผู้ต้องขังผ่านระบบออนไลน์ โดยซื้อแพคเกจคูปอง 100 บาท ส่งได้ 10 ฉบับ ' +
      'จดหมายจะถูกพิมพ์และส่งถึงผู้ต้องขังภายใน 3 วันทำการ</p>',
    published: true
  },
  {
    title_th: 'แนะนำขั้นตอนการลงทะเบียนทำบัตรฝากเงิน',
    body_html:
      '<p>ผู้ประสงค์ฝากเงินให้ผู้ต้องขังต้องลงทะเบียนทำบัตรฝากเงินก่อน โดยกรอกข้อมูลผู้ฝากและผู้รับ ' +
      'เจ้าหน้าที่จะตรวจสอบและออกเลขบัตรให้ภายใน 1 วันทำการ</p>',
    published: true
  },
  {
    title_th: 'สินค้าใหม่จากกองงานเบเกอรี่ เรือนจำกลางคลองเปรม',
    body_html:
      '<p>ชิฟฟ่อนเค้กและคุกกี้เนยสด ฝีมือผู้ต้องขังจากกองงานเบเกอรี่ พร้อมจำหน่ายแล้ววันนี้</p>',
    published: true
  },
  {
    title_th: '(ร่าง) ปรับปรุงเวลาทำการร้านค้าออนไลน์',
    body_html: '<p>อยู่ระหว่างพิจารณาปรับเวลาปิดรับคำสั่งซื้อ รอประกาศอย่างเป็นทางการ</p>',
    published: false
  }
];

/**
 * The weekly zone matrix from the settings page, per §5.8. Seed only — the
 * matrix is edited per prison in Settings, never read from this constant at
 * runtime. Zone 9 intentionally has no visit slot, matching the source table.
 */
export const KP_VISIT_MATRIX: { day: number; am: number[]; pm: number[] }[] = [
  { day: 1, am: [6], pm: [3, 10] },
  { day: 2, am: [4, 8], pm: [1, 7] },
  { day: 3, am: [2, 5], pm: [6] },
  { day: 4, am: [3, 10], pm: [4, 8] },
  { day: 5, am: [1, 7], pm: [2, 5] }
];

export const BK_VISIT_MATRIX: { day: number; am: number[]; pm: number[] }[] = [
  { day: 1, am: [1], pm: [2] },
  { day: 2, am: [3], pm: [4] },
  { day: 3, am: [5], pm: [1] },
  { day: 4, am: [2], pm: [3] },
  { day: 5, am: [4], pm: [5] }
];

export const VISIT_TIME_SLOTS: Record<'am' | 'pm', string[]> = {
  am: ['09:00-09:30', '09:40-10:10', '10:20-10:50', '11:00-11:30'],
  pm: ['13:00-13:30', '13:40-14:10', '14:20-14:50', '15:00-15:30']
};

export const BLACKOUTS = [
  { offsetDays: -21, reason_th: 'วันหยุดนักขัตฤกษ์' },
  { offsetDays: 7, reason_th: 'ปิดปรับปรุงอาคารเยี่ยมญาติ' }
];

export const LETTER_BODIES = [
  'สบายดีไหม ทางบ้านทุกคนสบายดี อย่าเป็นห่วงนะ เดือนหน้าจะไปเยี่ยม',
  'แม่ฝากบอกว่าให้ดูแลสุขภาพ กินยาให้ตรงเวลา เดี๋ยวเดือนหน้าจะฝากเงินไปให้',
  'ลูกสอบได้ที่หนึ่งของห้อง อยากให้พ่อได้เห็นใบประกาศ เลยถ่ายรูปส่งมาให้ดู',
  'ที่บ้านเก็บเกี่ยวข้าวเสร็จแล้ว ปีนี้ได้ผลผลิตดี ไม่ต้องกังวลเรื่องเงินทางบ้าน',
  'ขอบคุณที่เขียนจดหมายมา อ่านแล้วมีกำลังใจมาก รักษาตัวด้วยนะ'
];
