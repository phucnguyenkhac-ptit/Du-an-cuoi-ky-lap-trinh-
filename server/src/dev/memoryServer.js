import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'

// DATABASE TẠM TRONG BỘ NHỚ: chỉ dùng khi phát triển, dữ liệu mất khi tắt server.
const mongod = await MongoMemoryServer.create()
const uri = mongod.getUri('vique_tv2')
process.env.MONGODB_URI = uri          // đặt trước khi seed và server đọc biến này
console.log('[dev] MongoDB tạm đang chạy')

// 1) Nạp món mẫu
await import('../seed/seedMenuItems.js')

// 2) Tạo sẵn 1 đơn hàng giả chứa món "Nem rán" để test DELETE trả 409
await mongoose.connect(uri)
const pho = await mongoose.connection.collection('menuItems').findOne({ name: 'Nem rán' })
if (pho) {
  await mongoose.connection.collection('orders').deleteMany({})
  await mongoose.connection.collection('orders').insertOne({
    items: [{ menuItemId: pho._id, name: pho.name, price: pho.price, quantity: 1 }],
    status: 'pending',
    createdAt: new Date()
  })
  console.log(`[dev] Đã tạo đơn giả chứa món "${pho.name}" để test xóa trả 409`)
}
await mongoose.disconnect()

// 3) Chạy server thật
await import('../server.js')

const stop = async () => { await mongod.stop(); process.exit(0) }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)