/**
 * 业务应用生成器的领域知识库。
 *
 * 目标：用户描述的是「客户管理 / 库存 / 预约 / 报修……」时，不再回落成
 * 一张任务清单，而是按该行业的真实字段、状态流转和统计口径生成应用。
 * 每个领域只描述数据（字段 / 状态 / 统计），界面与交互由 appgen 统一生成。
 */

export type AppField = {
  key: string
  label: string
  type: 'text' | 'number' | 'date' | 'select' | 'textarea'
  options?: string[]
  required?: boolean
  suffix?: string
}

export type AppStat = {
  label: string
  kind: 'count' | 'status' | 'sum' | 'avg' | 'overdue'
  key?: string
  value?: string
  suffix?: string
}

export type AppDomain = {
  id: string
  label: string
  entity: string
  words: string[]
  accent: string
  soft: string
  fields: AppField[]
  statusOptions: string[]
  statusKey: string
  stats: AppStat[]
  view: 'list' | 'kanban'
  seed: Array<Record<string, string | number>>
}

const f = (
  key: string,
  label: string,
  type: AppField['type'] = 'text',
  options?: string[],
  required = false,
): AppField => ({ key, label, type, options, required })

const listField = (options: string[]): AppField =>
  f('status', '状态', 'select', options, true)

export const DOMAINS: AppDomain[] = [
  {
    id: 'task',
    label: '任务看板',
    entity: '任务',
    words: ['任务', '待办', 'todo', '看板', '敏捷', '迭代', '排期', '工作计划', '项目任务'],
    accent: '#6d4df5',
    soft: '#9d85ff',
    fields: [
      f('title', '任务名称', 'text', undefined, true),
      f('owner', '负责人'),
      f('priority', '优先级', 'select', ['紧急', '高', '中', '低']),
      f('due', '截止日期', 'date'),
      f('note', '备注', 'textarea'),
      listField(['待办', '进行中', '待验收', '已完成']),
    ],
    statusOptions: ['待办', '进行中', '待验收', '已完成'],
    statusKey: 'status',
    stats: [
      { label: '任务总数', kind: 'count' },
      { label: '进行中', kind: 'status', value: '进行中' },
      { label: '已逾期', kind: 'overdue', key: 'due' },
    ],
    view: 'kanban',
    seed: [
      { title: 'Q4 商家招募方案', owner: '李娜', priority: '高', due: '2026-12-12', note: '周五前产出初稿', status: '进行中' },
      { title: '会员积分改版评审', owner: '张伟', priority: '中', due: '2026-12-28', note: '需要产品与研发一起过', status: '待办' },
      { title: '首页加载性能优化', owner: '王磊', priority: '紧急', due: '2026-12-20', note: 'LCP 目标 1.8s', status: '待验收' },
    ],
  },
  {
    id: 'crm',
    label: '客户管理',
    entity: '客户',
    words: ['客户', 'crm', '销售', '线索', '商机', '跟进', '私域', '客情'],
    accent: '#2563eb',
    soft: '#93c5fd',
    fields: [
      f('name', '客户名称', 'text', undefined, true),
      f('contact', '联系人'),
      f('phone', '联系电话'),
      f('amount', '预计金额', 'number'),
      f('next', '下次跟进', 'date'),
      listField(['线索', '跟进中', '报价', '已成交', '已流失']),
    ],
    statusOptions: ['线索', '跟进中', '报价', '已成交', '已流失'],
    statusKey: 'status',
    stats: [
      { label: '客户总数', kind: 'count' },
      { label: '预计金额', kind: 'sum', key: 'amount', suffix: '元' },
      { label: '已成交', kind: 'status', value: '已成交' },
    ],
    view: 'kanban',
    seed: [
      { name: '星辰科技', contact: '陈晨', phone: '138 0013 2201', amount: 48000, next: '2026-12-26', status: '跟进中' },
      { name: '青禾餐饮集团', contact: '刘敏', phone: '139 2288 7710', amount: 125000, next: '2026-12-30', status: '报价' },
      { name: '远山物流', contact: '赵启', phone: '137 6655 1200', amount: 26000, next: '2026-12-24', status: '已成交' },
    ],
  },
  {
    id: 'inventory',
    label: '库存管理',
    entity: '商品',
    words: ['库存', '进销存', '仓储', '物料', 'sku', '商品', '仓库', '盘点'],
    accent: '#059669',
    soft: '#6ee7b7',
    fields: [
      f('name', '商品名称', 'text', undefined, true),
      f('sku', 'SKU 编码'),
      f('category', '分类', 'select', ['数码', '家居', '服饰', '食品', '其他']),
      f('qty', '库存数量', 'number'),
      f('price', '单价', 'number'),
      listField(['充足', '偏低', '缺货']),
    ],
    statusOptions: ['充足', '偏低', '缺货'],
    statusKey: 'status',
    stats: [
      { label: 'SKU 数', kind: 'count' },
      { label: '库存总量', kind: 'sum', key: 'qty' },
      { label: '缺货', kind: 'status', value: '缺货' },
    ],
    view: 'list',
    seed: [
      { name: '无线降噪耳机', sku: 'AUD-102', category: '数码', qty: 48, price: 499, status: '充足' },
      { name: '香薰蜡烛礼盒', sku: 'HOM-771', category: '家居', qty: 6, price: 129, status: '偏低' },
      { name: '纯棉基础款 T 恤', sku: 'APP-305', category: '服饰', qty: 0, price: 89, status: '缺货' },
    ],
  },
  {
    id: 'order',
    label: '订单管理',
    entity: '订单',
    words: ['订单', '电商', '发货', '售后单', '交易', '下单'],
    accent: '#7c3aed',
    soft: '#c4b5fd',
    fields: [
      f('no', '订单号', 'text', undefined, true),
      f('customer', '客户'),
      f('amount', '订单金额', 'number'),
      f('channel', '渠道', 'select', ['线上', '门店', '分销']),
      f('date', '下单日期', 'date'),
      listField(['待付款', '待发货', '已发货', '已完成', '已取消']),
    ],
    statusOptions: ['待付款', '待发货', '已发货', '已完成', '已取消'],
    statusKey: 'status',
    stats: [
      { label: '订单数', kind: 'count' },
      { label: '销售总额', kind: 'sum', key: 'amount', suffix: '元' },
      { label: '待发货', kind: 'status', value: '待发货' },
    ],
    view: 'list',
    seed: [
      { no: 'SO20261220001', customer: '陈晨', amount: 1280, channel: '线上', date: '2026-12-20', status: '待发货' },
      { no: 'SO20261221007', customer: '青禾餐饮', amount: 8600, channel: '分销', date: '2026-12-21', status: '已发货' },
      { no: 'SO20261222015', customer: '刘敏', amount: 320, channel: '门店', date: '2026-12-22', status: '已完成' },
    ],
  },
  {
    id: 'booking',
    label: '预约管理',
    entity: '预约',
    words: ['预约', '排班', '到店', '订座', '预约管理', '时段'],
    accent: '#0d9488',
    soft: '#5eead4',
    fields: [
      f('name', '客户姓名', 'text', undefined, true),
      f('phone', '联系电话'),
      f('service', '服务项目', 'select', ['剪发', '染发', '护理', '面诊', '咨询']),
      f('date', '预约日期', 'date'),
      f('time', '时间段', 'select', ['09:00-10:00', '10:00-11:00', '14:00-15:00', '15:00-16:00', '19:00-20:00']),
      listField(['待确认', '已确认', '已完成', '已取消']),
    ],
    statusOptions: ['待确认', '已确认', '已完成', '已取消'],
    statusKey: 'status',
    stats: [
      { label: '预约总数', kind: 'count' },
      { label: '待确认', kind: 'status', value: '待确认' },
      { label: '已完成', kind: 'status', value: '已完成' },
    ],
    view: 'list',
    seed: [
      { name: '林小满', phone: '135 8899 0012', service: '剪发', date: '2026-12-24', time: '10:00-11:00', status: '已确认' },
      { name: '周宁', phone: '137 2200 8899', service: '护理', date: '2026-12-24', time: '15:00-16:00', status: '待确认' },
    ],
  },
  {
    id: 'patient',
    label: '患者管理',
    entity: '患者',
    words: ['患者', '病人', '病历', '诊所', '医院', '就诊', '口腔', '门诊'],
    accent: '#0ea5e9',
    soft: '#7dd3fc',
    fields: [
      f('name', '姓名', 'text', undefined, true),
      f('gender', '性别', 'select', ['男', '女']),
      f('age', '年龄', 'number'),
      f('phone', '联系电话'),
      f('dept', '科室', 'select', ['内科', '外科', '口腔科', '儿科', '皮肤科']),
      f('date', '就诊日期', 'date'),
      listField(['待就诊', '已就诊', '已复诊', '爽约']),
    ],
    statusOptions: ['待就诊', '已就诊', '已复诊', '爽约'],
    statusKey: 'status',
    stats: [
      { label: '患者数', kind: 'count' },
      { label: '待就诊', kind: 'status', value: '待就诊' },
      { label: '已就诊', kind: 'status', value: '已就诊' },
    ],
    view: 'list',
    seed: [
      { name: '王建国', gender: '男', age: 52, phone: '138 1122 3344', dept: '内科', date: '2026-12-24', status: '待就诊' },
      { name: '许雯', gender: '女', age: 29, phone: '139 5566 7788', dept: '口腔科', date: '2026-12-23', status: '已就诊' },
    ],
  },
  {
    id: 'student',
    label: '学员管理',
    entity: '学员',
    words: ['学员', '学生', '班级', '成绩', '教务', '课程表', '培训学员'],
    accent: '#4f46e5',
    soft: '#a5b4fc',
    fields: [
      f('name', '姓名', 'text', undefined, true),
      f('klass', '班级'),
      f('sid', '学号'),
      f('score', '最近成绩', 'number'),
      f('phone', '联系电话'),
      listField(['在读', '请假', '结业']),
    ],
    statusOptions: ['在读', '请假', '结业'],
    statusKey: 'status',
    stats: [
      { label: '学员数', kind: 'count' },
      { label: '平均成绩', kind: 'avg', key: 'score' },
      { label: '在读', kind: 'status', value: '在读' },
    ],
    view: 'list',
    seed: [
      { name: '陈一诺', klass: '秋季 A 班', sid: 'A2026012', score: 92, phone: '136 7788 0011', status: '在读' },
      { name: '林可', klass: '秋季 B 班', sid: 'B2026007', score: 78, phone: '137 3344 5566', status: '在读' },
      { name: '赵子轩', klass: '暑期班', sid: 'S2025009', score: 88, phone: '135 9988 7766', status: '结业' },
    ],
  },
  {
    id: 'fitness',
    label: '健身房会员',
    entity: '会员',
    words: ['健身', '健身房', '会员卡', '私教', '瑜伽馆', '课程卡', '会员管理'],
    accent: '#dc2626',
    soft: '#fca5a5',
    fields: [
      f('name', '会员姓名', 'text', undefined, true),
      f('phone', '联系电话'),
      f('card', '卡类型', 'select', ['月卡', '季卡', '年卡', '次卡']),
      f('coach', '私教'),
      f('expire', '到期日', 'date'),
      listField(['有效', '即将到期', '已过期']),
    ],
    statusOptions: ['有效', '即将到期', '已过期'],
    statusKey: 'status',
    stats: [
      { label: '会员数', kind: 'count' },
      { label: '有效会员', kind: 'status', value: '有效' },
      { label: '即将到期', kind: 'status', value: '即将到期' },
    ],
    view: 'list',
    seed: [
      { name: '刘畅', phone: '138 6677 8899', card: '年卡', coach: '张教练', expire: '2027-06-30', status: '有效' },
      { name: '孙悦', phone: '139 8877 6655', card: '季卡', coach: '李教练', expire: '2026-12-31', status: '即将到期' },
    ],
  },
  {
    id: 'recipe',
    label: '菜谱管理',
    entity: '菜谱',
    words: ['菜谱', '食谱', '菜品', '美食', '厨房', '做饭', '菜单'],
    accent: '#ea580c',
    soft: '#fdba74',
    fields: [
      f('name', '菜名', 'text', undefined, true),
      f('category', '分类', 'select', ['家常', '汤品', '主食', '甜点', '凉菜']),
      f('level', '难度', 'select', ['简单', '中等', '较难']),
      f('minutes', '时长（分钟）', 'number'),
      f('ingredients', '主要食材', 'textarea'),
      listField(['已上架', '草稿', '已下架']),
    ],
    statusOptions: ['已上架', '草稿', '已下架'],
    statusKey: 'status',
    stats: [
      { label: '菜谱数', kind: 'count' },
      { label: '平均时长', kind: 'avg', key: 'minutes', suffix: '分钟' },
      { label: '已上架', kind: 'status', value: '已上架' },
    ],
    view: 'list',
    seed: [
      { name: '番茄牛腩', category: '家常', level: '中等', minutes: 60, ingredients: '牛腩 500g、番茄 3 个、洋葱半颗', status: '已上架' },
      { name: '蒜香黄油虾', category: '家常', level: '简单', minutes: 20, ingredients: '虾 300g、黄油 20g、蒜末', status: '草稿' },
    ],
  },
  {
    id: 'book',
    label: '图书借阅',
    entity: '图书',
    words: ['图书', '借阅', '图书馆', '书单', '藏书', '书籍'],
    accent: '#0891b2',
    soft: '#67e8f9',
    fields: [
      f('title', '书名', 'text', undefined, true),
      f('author', '作者'),
      f('isbn', 'ISBN'),
      f('borrower', '借阅人'),
      f('out', '借出日期', 'date'),
      listField(['在馆', '借出', '逾期']),
    ],
    statusOptions: ['在馆', '借出', '逾期'],
    statusKey: 'status',
    stats: [
      { label: '藏书数', kind: 'count' },
      { label: '借出', kind: 'status', value: '借出' },
      { label: '逾期', kind: 'status', value: '逾期' },
    ],
    view: 'list',
    seed: [
      { title: '深度工作', author: '卡尔·纽波特', isbn: '9787510893773', borrower: '陈一诺', out: '2026-12-10', status: '借出' },
      { title: '设计心理学', author: '唐纳德·诺曼', isbn: '9787508648330', borrower: '', out: '', status: '在馆' },
      { title: '人类简史', author: '尤瓦尔·赫拉利', isbn: '9787508647357', borrower: '林可', out: '2026-11-02', status: '逾期' },
    ],
  },
  {
    id: 'ticket',
    label: '工单管理',
    entity: '工单',
    words: ['工单', '报修', '客服', '售后', '故障', '运维', 'it 支持', '问题反馈'],
    accent: '#b45309',
    soft: '#fbbf24',
    fields: [
      f('title', '工单标题', 'text', undefined, true),
      f('reporter', '提交人'),
      f('category', '分类', 'select', ['硬件', '网络', '账号', '其他']),
      f('priority', '优先级', 'select', ['紧急', '高', '中', '低']),
      f('created', '提交日期', 'date'),
      listField(['待处理', '处理中', '已解决', '已关闭']),
    ],
    statusOptions: ['待处理', '处理中', '已解决', '已关闭'],
    statusKey: 'status',
    stats: [
      { label: '工单数', kind: 'count' },
      { label: '待处理', kind: 'status', value: '待处理' },
      { label: '已解决', kind: 'status', value: '已解决' },
    ],
    view: 'kanban',
    seed: [
      { title: '会议室投屏无信号', reporter: '李娜', category: '硬件', priority: '高', created: '2026-12-22', status: '处理中' },
      { title: 'VPN 登录频繁掉线', reporter: '王磊', category: '网络', priority: '紧急', created: '2026-12-22', status: '待处理' },
      { title: '新同事账号权限申请', reporter: '张伟', category: '账号', priority: '中', created: '2026-12-21', status: '已解决' },
    ],
  },
  {
    id: 'asset',
    label: '固定资产',
    entity: '资产',
    words: ['资产', '固定资产', '设备', '器材', '盘点', '办公设备'],
    accent: '#475569',
    soft: '#cbd5e1',
    fields: [
      f('name', '资产名称', 'text', undefined, true),
      f('code', '资产编号'),
      f('owner', '使用人'),
      f('dept', '所属部门'),
      f('date', '购置日期', 'date'),
      listField(['在用', '闲置', '维修', '报废']),
    ],
    statusOptions: ['在用', '闲置', '维修', '报废'],
    statusKey: 'status',
    stats: [
      { label: '资产数', kind: 'count' },
      { label: '在用', kind: 'status', value: '在用' },
      { label: '维修中', kind: 'status', value: '维修' },
    ],
    view: 'list',
    seed: [
      { name: 'MacBook Pro 14', code: 'IT-2026-018', owner: '王磊', dept: '研发', date: '2026-03-11', status: '在用' },
      { name: '投影仪 EPSON', code: 'IT-2025-006', owner: '行政部', dept: '行政', date: '2025-08-02', status: '维修' },
    ],
  },
  {
    id: 'recruit',
    label: '招聘管理',
    entity: '候选人',
    words: ['招聘', '候选人', '简历', '面试', 'hr', '人才', '入职'],
    accent: '#0f766e',
    soft: '#5eead4',
    fields: [
      f('name', '候选人', 'text', undefined, true),
      f('role', '应聘岗位'),
      f('exp', '经验（年）', 'number'),
      f('salary', '期望薪资', 'number'),
      f('date', '投递日期', 'date'),
      listField(['简历筛选', '初试', '复试', 'Offer', '已入职']),
    ],
    statusOptions: ['简历筛选', '初试', '复试', 'Offer', '已入职'],
    statusKey: 'status',
    stats: [
      { label: '候选人数', kind: 'count' },
      { label: '复试', kind: 'status', value: '复试' },
      { label: 'Offer', kind: 'status', value: 'Offer' },
    ],
    view: 'kanban',
    seed: [
      { name: '周牧', role: '前端工程师', exp: 4, salary: 28000, date: '2026-12-18', status: '复试' },
      { name: '苏晴', role: '产品经理', exp: 6, salary: 32000, date: '2026-12-20', status: 'Offer' },
      { name: '何宇', role: '数据分析师', exp: 2, salary: 18000, date: '2026-12-21', status: '简历筛选' },
    ],
  },
  {
    id: 'finance',
    label: '报销管理',
    entity: '报销单',
    words: ['报销', '发票', '费用', '财务', '审批', '差旅'],
    accent: '#15803d',
    soft: '#86efac',
    fields: [
      f('name', '报销人', 'text', undefined, true),
      f('dept', '部门'),
      f('amount', '金额', 'number'),
      f('category', '类别', 'select', ['差旅', '办公', '招待', '交通', '其他']),
      f('date', '发生日期', 'date'),
      listField(['待审批', '已通过', '已驳回', '已打款']),
    ],
    statusOptions: ['待审批', '已通过', '已驳回', '已打款'],
    statusKey: 'status',
    stats: [
      { label: '单据数', kind: 'count' },
      { label: '报销总额', kind: 'sum', key: 'amount', suffix: '元' },
      { label: '待审批', kind: 'status', value: '待审批' },
    ],
    view: 'list',
    seed: [
      { name: '李娜', dept: '市场', amount: 1280, category: '差旅', date: '2026-12-15', status: '已通过' },
      { name: '王磊', dept: '研发', amount: 268, category: '办公', date: '2026-12-21', status: '待审批' },
      { name: '陈晨', dept: '销售', amount: 860, category: '招待', date: '2026-12-19', status: '已打款' },
    ],
  },
  {
    id: 'event',
    label: '活动报名',
    entity: '报名',
    words: ['活动', '报名', '沙龙', '讲座', '发布会', '签到', '会议报名'],
    accent: '#9333ea',
    soft: '#d8b4fe',
    fields: [
      f('name', '报名人', 'text', undefined, true),
      f('phone', '联系电话'),
      f('event', '活动名称'),
      f('date', '活动日期', 'date'),
      f('seats', '报名人数', 'number'),
      listField(['报名中', '已确认', '已签到', '已取消']),
    ],
    statusOptions: ['报名中', '已确认', '已签到', '已取消'],
    statusKey: 'status',
    stats: [
      { label: '报名记录', kind: 'count' },
      { label: '报名总人数', kind: 'sum', key: 'seats' },
      { label: '已签到', kind: 'status', value: '已签到' },
    ],
    view: 'list',
    seed: [
      { name: '林小满', phone: '135 8899 0012', event: '年度产品发布会', date: '2026-12-27', seats: 2, status: '已确认' },
      { name: '赵启', phone: '137 6655 1200', event: '设计分享沙龙', date: '2027-01-05', seats: 1, status: '报名中' },
    ],
  },
  {
    id: 'vehicle',
    label: '车辆管理',
    entity: '车辆',
    words: ['车辆', '车队', '用车', '车辆管理', '司机', '保养'],
    accent: '#1d4ed8',
    soft: '#93c5fd',
    fields: [
      f('plate', '车牌号', 'text', undefined, true),
      f('model', '车型'),
      f('driver', '司机'),
      f('mileage', '里程（km）', 'number'),
      f('service', '下次保养', 'date'),
      listField(['运营中', '保养中', '停用']),
    ],
    statusOptions: ['运营中', '保养中', '停用'],
    statusKey: 'status',
    stats: [
      { label: '车辆数', kind: 'count' },
      { label: '运营中', kind: 'status', value: '运营中' },
      { label: '保养中', kind: 'status', value: '保养中' },
    ],
    view: 'list',
    seed: [
      { plate: '沪 A·8H2K9', model: '比亚迪 汉', driver: '老赵', mileage: 42310, service: '2027-01-10', status: '运营中' },
      { plate: '沪 B·3F7M1', model: '别克 GL8', driver: '小陈', mileage: 88650, service: '2026-12-28', status: '保养中' },
    ],
  },
  {
    id: 'house',
    label: '房源管理',
    entity: '房源',
    words: ['房源', '租房', '出租', '房子', '公寓', '中介', '房产'],
    accent: '#0284c7',
    soft: '#7dd3fc',
    fields: [
      f('name', '小区 / 楼盘', 'text', undefined, true),
      f('layout', '户型', 'select', ['一居', '两居', '三居', '四居']),
      f('area', '面积（㎡）', 'number'),
      f('rent', '月租', 'number'),
      f('agent', '经纪人'),
      listField(['在租', '已租', '下架']),
    ],
    statusOptions: ['在租', '已租', '下架'],
    statusKey: 'status',
    stats: [
      { label: '房源数', kind: 'count' },
      { label: '在租房源', kind: 'status', value: '在租' },
      { label: '平均月租', kind: 'avg', key: 'rent', suffix: '元' },
    ],
    view: 'list',
    seed: [
      { name: '阳光里小区', layout: '两居', area: 78, rent: 5800, agent: '吴迪', status: '在租' },
      { name: '滨江花园', layout: '三居', area: 112, rent: 9200, agent: '吴迪', status: '已租' },
    ],
  },
  {
    id: 'pet',
    label: '宠物档案',
    entity: '宠物',
    words: ['宠物', '狗狗', '猫咪', '宠物店', '领养', '宠物医院'],
    accent: '#d97706',
    soft: '#fcd34d',
    fields: [
      f('name', '宠物名', 'text', undefined, true),
      f('breed', '品种'),
      f('owner', '主人'),
      f('phone', '联系电话'),
      f('vaccine', '下次疫苗', 'date'),
      listField(['健康', '需复诊', '观察中']),
    ],
    statusOptions: ['健康', '需复诊', '观察中'],
    statusKey: 'status',
    stats: [
      { label: '宠物数', kind: 'count' },
      { label: '需复诊', kind: 'status', value: '需复诊' },
      { label: '健康', kind: 'status', value: '健康' },
    ],
    view: 'list',
    seed: [
      { name: '豆豆', breed: '柯基', owner: '林小满', phone: '135 8899 0012', vaccine: '2027-03-12', status: '健康' },
      { name: '团团', breed: '英短', owner: '周宁', phone: '137 2200 8899', vaccine: '2026-12-30', status: '需复诊' },
    ],
  },
  {
    id: 'course',
    label: '课程管理',
    entity: '课程',
    words: ['课程', '培训班', '课时', '讲师', '教学', '网课'],
    accent: '#7e22ce',
    soft: '#d8b4fe',
    fields: [
      f('name', '课程名称', 'text', undefined, true),
      f('teacher', '讲师'),
      f('hours', '课时数', 'number'),
      f('students', '报名人数', 'number'),
      f('start', '开班日期', 'date'),
      listField(['招生中', '进行中', '已结课']),
    ],
    statusOptions: ['招生中', '进行中', '已结课'],
    statusKey: 'status',
    stats: [
      { label: '课程数', kind: 'count' },
      { label: '报名总人数', kind: 'sum', key: 'students' },
      { label: '进行中', kind: 'status', value: '进行中' },
    ],
    view: 'list',
    seed: [
      { name: '产品设计进阶', teacher: '苏晴', hours: 24, students: 36, start: '2026-11-02', status: '进行中' },
      { name: '前端工程化实战', teacher: '周牧', hours: 32, students: 18, start: '2027-01-08', status: '招生中' },
    ],
  },
  {
    id: 'records',
    label: '通用记录管理',
    entity: '记录',
    words: ['记录', '台账', '档案', '管理系统', '信息管理', '录入', '登记', '清单管理'],
    accent: '#6d4df5',
    soft: '#9d85ff',
    fields: [
      f('name', '名称', 'text', undefined, true),
      f('owner', '负责人'),
      f('category', '分类'),
      f('date', '日期', 'date'),
      f('amount', '金额', 'number'),
      f('note', '备注', 'textarea'),
      listField(['待处理', '进行中', '已完成']),
    ],
    statusOptions: ['待处理', '进行中', '已完成'],
    statusKey: 'status',
    stats: [
      { label: '记录总数', kind: 'count' },
      { label: '进行中', kind: 'status', value: '进行中' },
      { label: '已完成', kind: 'status', value: '已完成' },
    ],
    view: 'list',
    seed: [],
  },
]

const DOMAIN_BY_ID: Record<string, AppDomain> = DOMAINS.reduce(
  (acc, d) => {
    acc[d.id] = d
    return acc
  },
  {} as Record<string, AppDomain>,
)

export function domainById(id: string): AppDomain | null {
  return DOMAIN_BY_ID[id] ?? null
}

/** 按关键词打分选出最贴近的业务领域；没有命中则返回 null */
export function matchDomain(prompt: string): AppDomain | null {
  const lower = prompt.toLowerCase()
  const scored: Array<{ domain: AppDomain; score: number }> = []
  for (const domain of DOMAINS) {
    let score = 0
    for (const w of domain.words) {
      if (lower.includes(w)) score += w.length >= 3 ? w.length : w.length + 1
    }
    if (score > 0) scored.push({ domain, score })
  }
  if (!scored.length) return null
  // 通用「记录 / 管理系统」只在没有命中具体行业时才生效，
  // 避免「客户管理系统」被「管理系统」抢走
  const specific = scored
    .filter((s) => s.domain.id !== 'records')
    .sort((a, b) => b.score - a.score)
  if (specific.length) return specific[0].domain
  return scored.sort((a, b) => b.score - a.score)[0].domain
}

/** 从产物中识别应用领域，保证迭代时沿用同一套字段 */
export function detectAppFromHtml(html: string): string | null {
  const m = html.match(/atoms-engine:\s*app:([a-z0-9-]+)/)
  return m?.[1] ?? null
}

/** 用户显式写出的字段，例如「字段：姓名、电话、地址」 */
export function extractFields(prompt: string): AppField[] {
  const m = prompt.match(/(?:字段|列名|表单)\s*[:：]?\s*([^。；;\n]{2,80})/)
  if (!m?.[1]) return []
  const parts = m[1]
    .split(/[、,，/|;；\s]+/)
    .map((s) => s.replace(/[。.]$/, '').trim())
    .filter((s) => s.length >= 1 && s.length <= 8)
  if (parts.length < 2) return []
  const uniq = Array.from(new Set(parts)).slice(0, 8)
  return uniq.map((label, i) => f(`c${i + 1}`, label, 'text', undefined, i === 0))
}
